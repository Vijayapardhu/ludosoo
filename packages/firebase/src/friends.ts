/**
 * Friends + friend codes (durable data). Server-trusted writes only.
 *
 * Firebase Spark has no Cloud Functions, so all trusted workflows run on
 * `@ludo/game-server` with the Admin SDK (ADR-0011). Firestore is the durable
 * store; live delivery of friend state happens over the gameplay WebSocket.
 *
 * Collections (all client writes denied by rules — Admin only):
 *   users/{uid}                       – displayName, avatarId, friendCode
 *   friendCodes/{CODE}                – { uid } lookup table for share codes
 *   friendships/{a}_{b}               – { members: [uidA, uidB], createdAt }
 *   friendRequests/{from}_{to}        – { fromUid, toUid, status, createdAt }
 *   users/{uid}/incoming/{fromUid}    – pending incoming mirror (index-free)
 *   users/{uid}/outgoing/{toUid}      – pending outgoing mirror (index-free)
 */
import {
  getFirestore,
  FieldValue,
  type Firestore,
} from "firebase-admin/firestore";
import type { App } from "firebase-admin/app";
import { getAdminApp } from "./admin.js";
import { ensureUserProfile } from "./profile.js";

/** Unambiguous alphabet: no I/O/0/1 so codes are safe to read aloud. */
export const FRIEND_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const FRIEND_CODE_LENGTH = 6;

export type FriendErrorCode =
  | "invalid_code"
  | "unknown_code"
  | "self_request"
  | "already_friends"
  | "request_exists"
  | "request_not_found"
  | "profile_missing"
  | "friend_code_unavailable";

export class FriendError extends Error {
  constructor(readonly code: FriendErrorCode) {
    super(code);
    this.name = "FriendError";
  }
}

export interface FriendProfile {
  readonly uid: string;
  readonly displayName: string;
  readonly avatarId: string | null;
}

export interface FriendRequestSummary {
  readonly requestId: string;
  readonly uid: string;
  readonly displayName: string;
  readonly avatarId: string | null;
}

export interface FriendState {
  readonly code: string;
  readonly friends: readonly FriendProfile[];
  readonly incoming: readonly FriendRequestSummary[];
  readonly outgoing: readonly FriendRequestSummary[];
}

/** Uppercase, strip spacing/dashes, reject anything outside the alphabet. */
export function normalizeFriendCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (cleaned.length !== FRIEND_CODE_LENGTH) return null;
  for (const char of cleaned) {
    if (!FRIEND_CODE_ALPHABET.includes(char)) return null;
  }
  return cleaned;
}

/** Random code draw. `random` is injectable so tests stay deterministic. */
export function generateFriendCode(random: () => number = Math.random): string {
  let out = "";
  for (let i = 0; i < FRIEND_CODE_LENGTH; i += 1) {
    const index = Math.floor(random() * FRIEND_CODE_ALPHABET.length);
    out +=
      FRIEND_CODE_ALPHABET[Math.min(index, FRIEND_CODE_ALPHABET.length - 1)];
  }
  return out;
}

const db = (app: App): Firestore => getFirestore(app);
const userDoc = (app: App, uid: string) => db(app).collection("users").doc(uid);
const codeDoc = (app: App, code: string) =>
  db(app).collection("friendCodes").doc(code);
const friendshipDoc = (app: App, a: string, b: string) =>
  db(app).collection("friendships").doc([a, b].sort().join("_"));
const requestDoc = (app: App, from: string, to: string) =>
  db(app).collection("friendRequests").doc(`${from}_${to}`);
const incomingDoc = (app: App, uid: string, from: string) =>
  userDoc(app, uid).collection("incoming").doc(from);
const outgoingDoc = (app: App, uid: string, to: string) =>
  userDoc(app, uid).collection("outgoing").doc(to);

function readProfile(
  uid: string,
  data: Record<string, unknown>,
): FriendProfile {
  return {
    uid,
    displayName:
      typeof data["displayName"] === "string" && data["displayName"]
        ? (data["displayName"] as string)
        : "Player",
    avatarId: (data["avatarId"] as string | null) ?? null,
  };
}

/** Existing stable share code for this user, or null when the profile has none. */
export async function readFriendCode(
  uid: string,
  app: App = getAdminApp(),
): Promise<string | null> {
  const snap = await userDoc(app, uid).get();
  if (!snap.exists) return null;
  const code = snap.get("friendCode");
  return typeof code === "string" ? code : null;
}

/** Claim a unique code and attach it to the profile (idempotent). */
export async function ensureFriendCode(
  uid: string,
  app: App = getAdminApp(),
): Promise<string> {
  const ref = userDoc(app, uid);
  const snap = await ref.get();
  // The profile row is bootstrapped on connect; a friend sync can race ahead
  // of that write, so create it here instead of failing the whole surface.
  if (!snap.exists)
    await ensureUserProfile(uid, { displayName: "Player" }, app);
  const existing = (await ref.get()).get("friendCode");
  if (typeof existing === "string" && normalizeFriendCode(existing)) {
    return normalizeFriendCode(existing) as string;
  }

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = generateFriendCode();
    const claimed = await db(app).runTransaction(async (tx) => {
      const target = codeDoc(app, code);
      const codeSnap = await tx.get(target);
      if (codeSnap.exists) return false;
      tx.set(target, { uid, createdAt: FieldValue.serverTimestamp() });
      tx.set(
        ref,
        { friendCode: code, updatedAt: FieldValue.serverTimestamp() },
        { merge: true },
      );
      return true;
    });
    if (claimed) return code;
  }
  throw new FriendError("friend_code_unavailable");
}

export async function resolveFriendCode(
  rawCode: unknown,
  app: App = getAdminApp(),
): Promise<string | null> {
  const code = normalizeFriendCode(rawCode);
  if (!code) return null;
  const snap = await codeDoc(app, code).get();
  if (!snap.exists) return null;
  const uid = snap.get("uid");
  return typeof uid === "string" ? uid : null;
}

export async function areFriends(
  a: string,
  b: string,
  app: App = getAdminApp(),
): Promise<boolean> {
  if (a === b) return false;
  const snap = await friendshipDoc(app, a, b).get();
  return snap.exists;
}

async function profilesFor(
  uids: readonly string[],
  app: App,
): Promise<Map<string, FriendProfile>> {
  const map = new Map<string, FriendProfile>();
  if (uids.length === 0) return map;
  const snaps = await db(app).getAll(...uids.map((uid) => userDoc(app, uid)));
  for (const snap of snaps) {
    if (snap.exists) map.set(snap.id, readProfile(snap.id, snap.data() ?? {}));
  }
  return map;
}

/** Full friend surface for one user (code, friends, incoming, outgoing). */
export async function getFriendState(
  uid: string,
  app: App = getAdminApp(),
): Promise<FriendState> {
  const [code, friendSnaps, incomingSnaps, outgoingSnaps] = await Promise.all([
    ensureFriendCode(uid, app),
    db(app)
      .collection("friendships")
      .where("members", "array-contains", uid)
      .get(),
    userDoc(app, uid).collection("incoming").get(),
    userDoc(app, uid).collection("outgoing").get(),
  ]);

  const friendUids: string[] = [];
  for (const snap of friendSnaps.docs) {
    const members = (snap.get("members") ?? []) as unknown[];
    for (const member of members) {
      if (typeof member === "string" && member !== uid) friendUids.push(member);
    }
  }

  const otherUids = new Set<string>(friendUids);
  for (const snap of incomingSnaps.docs) otherUids.add(snap.id);
  for (const snap of outgoingSnaps.docs) otherUids.add(snap.id);
  const profiles = await profilesFor(Array.from(otherUids), app);

  const fallback = (otherUid: string): FriendProfile =>
    profiles.get(otherUid) ?? {
      uid: otherUid,
      displayName: "Player",
      avatarId: null,
    };

  return {
    code,
    friends: friendUids.map((otherUid) => fallback(otherUid)),
    incoming: incomingSnaps.docs.map((snap) => ({
      requestId: `${snap.id}_${uid}`,
      ...fallback(snap.id),
    })),
    outgoing: outgoingSnaps.docs.map((snap) => ({
      requestId: `${uid}_${snap.id}`,
      ...fallback(snap.id),
    })),
  };
}

async function createFriendship(a: string, b: string, app: App): Promise<void> {
  await friendshipDoc(app, a, b).set({
    members: [a, b],
    createdAt: FieldValue.serverTimestamp(),
  });
  await Promise.all([
    requestDoc(app, a, b).set(
      {
        fromUid: a,
        toUid: b,
        status: "ACCEPTED",
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    ),
    requestDoc(app, b, a).set(
      {
        fromUid: b,
        toUid: a,
        status: "ACCEPTED",
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    ),
    incomingDoc(app, a, b).delete(),
    outgoingDoc(app, a, b).delete(),
    incomingDoc(app, b, a).delete(),
    outgoingDoc(app, b, a).delete(),
  ]);
}

export interface SendRequestResult {
  readonly targetUid: string;
  readonly targetName: string;
  /** True when the target had already requested this user (mutual = friends). */
  readonly autoAccepted: boolean;
}

/** Send a friend request by share code. Mutual requests resolve immediately. */
export async function sendFriendRequest(
  fromUid: string,
  rawCode: unknown,
  app: App = getAdminApp(),
): Promise<SendRequestResult> {
  const code = normalizeFriendCode(rawCode);
  if (!code) throw new FriendError("invalid_code");
  const targetUid = await resolveFriendCode(code, app);
  if (!targetUid) throw new FriendError("unknown_code");
  if (targetUid === fromUid) throw new FriendError("self_request");
  if (await areFriends(fromUid, targetUid, app))
    throw new FriendError("already_friends");

  const targetSnap = await userDoc(app, targetUid).get();
  const targetName = targetSnap.exists
    ? readProfile(targetUid, targetSnap.data() ?? {}).displayName
    : "Player";

  // Mutual request: both sides want it, so link them straight away.
  const reciprocal = await incomingDoc(app, fromUid, targetUid).get();
  if (reciprocal.exists) {
    await createFriendship(fromUid, targetUid, app);
    return { targetUid, targetName, autoAccepted: true };
  }

  const existing = await outgoingDoc(app, fromUid, targetUid).get();
  if (existing.exists) throw new FriendError("request_exists");

  await Promise.all([
    requestDoc(app, fromUid, targetUid).set({
      fromUid,
      toUid: targetUid,
      status: "PENDING",
      createdAt: FieldValue.serverTimestamp(),
    }),
    outgoingDoc(app, fromUid, targetUid).set({
      toUid: targetUid,
      createdAt: FieldValue.serverTimestamp(),
    }),
    incomingDoc(app, targetUid, fromUid).set({
      fromUid,
      createdAt: FieldValue.serverTimestamp(),
    }),
  ]);
  return { targetUid, targetName, autoAccepted: false };
}

export interface RespondResult {
  readonly otherUid: string;
  readonly accepted: boolean;
}

/** Accept/decline an incoming request. `requestId` is `${fromUid}_${uid}`. */
export async function respondFriendRequest(
  uid: string,
  requestId: string,
  accept: boolean,
  app: App = getAdminApp(),
): Promise<RespondResult> {
  if (typeof requestId !== "string" || !requestId.endsWith(`_${uid}`)) {
    throw new FriendError("request_not_found");
  }
  const fromUid = requestId.slice(0, -(uid.length + 1));
  if (!fromUid) throw new FriendError("request_not_found");
  const incoming = await incomingDoc(app, uid, fromUid).get();
  if (!incoming.exists) throw new FriendError("request_not_found");

  if (accept) {
    if (await areFriends(uid, fromUid, app))
      throw new FriendError("already_friends");
    await createFriendship(fromUid, uid, app);
    return { otherUid: fromUid, accepted: true };
  }

  await Promise.all([
    requestDoc(app, fromUid, uid).set(
      { status: "DECLINED", updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    ),
    incoming.ref.delete(),
    outgoingDoc(app, fromUid, uid).delete(),
  ]);
  return { otherUid: fromUid, accepted: false };
}

/** Remove a friendship (both directions use the same document). */
export async function removeFriend(
  uid: string,
  otherUid: string,
  app: App = getAdminApp(),
): Promise<void> {
  if (typeof otherUid !== "string" || !otherUid || otherUid === uid)
    throw new FriendError("request_not_found");
  await friendshipDoc(app, uid, otherUid).delete();
}

/** Friend UIDs for a user — used by the server to fan out live updates. */
export async function listFriendUids(
  uid: string,
  app: App = getAdminApp(),
): Promise<string[]> {
  const snap = await db(app)
    .collection("friendships")
    .where("members", "array-contains", uid)
    .get();
  const uids: string[] = [];
  for (const doc of snap.docs) {
    const members = (doc.get("members") ?? []) as unknown[];
    for (const member of members) {
      if (typeof member === "string" && member !== uid) uids.push(member);
    }
  }
  return uids;
}
