/**
 * Firestore user profiles `users/{uid}` (SRS §9.1; FR-AUTH-04/05/06). Server-trusted writes.
 * Public profile fields only; no private account info exposed. UID = verified identity. No secrets.
 */
import {
  getFirestore,
  FieldValue,
  type Firestore,
} from "firebase-admin/firestore";
import type { App } from "firebase-admin/app";
import { getAdminApp } from "./admin.js";

export const PROFILE_SCHEMA_VERSION = 1;
export type AccountStatus = "ACTIVE" | "DISABLED" | "DELETED";

export interface UserProfile {
  readonly uid: string;
  readonly displayName: string;
  readonly avatarId: string | null;
  readonly createdAt: string | null; // ISO from Firestore timestamp
  readonly lastSeenAt: string | null;
  readonly accountStatus: AccountStatus;
  readonly friendCode: string | null;
  readonly schemaVersion: number;
}

const NAME_MIN = 1;
const NAME_MAX = 24;
// letters/numbers/space + safe punctuation; reject control chars, @ (no impersonation by email-like names), excessive punctuation
const NAME_RE = /^[\p{L}\p{N}][\p{L}\p{N} _.'-]*$/u;
const BLOCKLIST = [
  "admin",
  "system",
  "moderator",
  "firebase",
  "google",
  "ludo",
];

export interface NameValidation {
  readonly ok: boolean;
  readonly reason?: string;
}

/** FR-AUTH-05 validate + anti-impersonation. */
export function validateDisplayName(raw: string): NameValidation {
  if (typeof raw !== "string")
    return { ok: false, reason: "name must be a string" };
  const name = raw.trim().replace(/\s+/g, " ");
  if (name.length < NAME_MIN || name.length > NAME_MAX)
    return { ok: false, reason: `length ${NAME_MIN}..${NAME_MAX}` };
  if (!NAME_RE.test(name))
    return { ok: false, reason: "unsupported characters" };
  if (name.startsWith(".") || name.includes(".."))
    return { ok: false, reason: "unsupported punctuation" };
  const lower = name.toLowerCase();
  if (BLOCKLIST.some((w) => lower === w || lower.startsWith(w + " ")))
    return { ok: false, reason: "reserved/impersonation" };
  return { ok: true };
}

function db(app: App): Firestore {
  return getFirestore(app);
}

const users = (app: App, uid: string) => db(app).collection("users").doc(uid);

/** Create profile on first sign-in; don't overwrite existing. Server-trusted (Admin bypasses rules; app validates). */
export async function ensureUserProfile(
  uid: string,
  init: { displayName: string; avatarId?: string | null },
  app: App = getAdminApp(),
): Promise<UserProfile> {
  if (!uid) throw new Error("uid required");
  const name = init.displayName.trim().replace(/\s+/g, " ");
  const check = validateDisplayName(name);
  if (!check.ok) throw new Error(`invalid displayName: ${check.reason}`);

  const ref = users(app, uid);
  const snap = await ref.get();
  if (snap.exists) return readProfile(uid, snap.data() ?? {});

  const now = FieldValue.serverTimestamp();
  await ref.set({
    uid,
    displayName: name,
    avatarId: init.avatarId ?? null,
    createdAt: now,
    lastSeenAt: now,
    accountStatus: "ACTIVE",
    schemaVersion: PROFILE_SCHEMA_VERSION,
  });
  const created = await ref.get();
  return readProfile(uid, created.data() ?? {});
}

/** Update allowed public fields only. */
export async function updateUserProfile(
  uid: string,
  patch: { displayName?: string; avatarId?: string | null },
  app: App = getAdminApp(),
): Promise<void> {
  const update: Record<string, unknown> = {
    lastSeenAt: FieldValue.serverTimestamp(),
  };
  if (patch.displayName !== undefined) {
    const check = validateDisplayName(patch.displayName);
    if (!check.ok) throw new Error(`invalid displayName: ${check.reason}`);
    update["displayName"] = patch.displayName.trim().replace(/\s+/g, " ");
  }
  if (patch.avatarId !== undefined) update["avatarId"] = patch.avatarId;
  await users(app, uid).update(update);
}

export async function getUserProfile(
  uid: string,
  app: App = getAdminApp(),
): Promise<UserProfile | null> {
  const snap = await users(app, uid).get();
  return snap.exists ? readProfile(uid, snap.data() ?? {}) : null;
}

export async function touchLastSeen(
  uid: string,
  app: App = getAdminApp(),
): Promise<void> {
  await users(app, uid)
    .update({ lastSeenAt: FieldValue.serverTimestamp() })
    .catch(() => undefined);
}

function readProfile(uid: string, data: Record<string, unknown>): UserProfile {
  const ts = (v: unknown): string | null => {
    const t = v as { toDate?: () => Date } | null;
    return t && typeof t.toDate === "function"
      ? t.toDate().toISOString()
      : null;
  };
  return {
    uid,
    displayName:
      typeof data["displayName"] === "string"
        ? (data["displayName"] as string)
        : "",
    avatarId: (data["avatarId"] as string | null) ?? null,
    createdAt: ts(data["createdAt"]),
    lastSeenAt: ts(data["lastSeenAt"]),
    accountStatus: (data["accountStatus"] as AccountStatus) ?? "ACTIVE",
    friendCode:
      typeof data["friendCode"] === "string"
        ? (data["friendCode"] as string)
        : null,
    schemaVersion:
      typeof data["schemaVersion"] === "number"
        ? (data["schemaVersion"] as number)
        : PROFILE_SCHEMA_VERSION,
  };
}
