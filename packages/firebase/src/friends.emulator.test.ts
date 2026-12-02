/**
 * Friend graph emulator integration test. NOT run by default `npm test`.
 * Run: `npm run test:emulators` (firebase emulators:exec). Requires firestore.
 */
import { describe, expect, it } from "vitest";
import {
  areFriends,
  ensureFriendCode,
  FriendError,
  getFriendState,
  listFriendUids,
  removeFriend,
  respondFriendRequest,
  sendFriendRequest,
} from "./friends.js";
import { ensureUserProfile, getUserProfile } from "./profile.js";

process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8080";
process.env.FIREBASE_PROJECT_ID ||= "ludo-game-dev-9f3k";

async function makeUser(tag: string): Promise<{ uid: string; code: string }> {
  const uid = `emu_${tag}_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
  await ensureUserProfile(uid, { displayName: `Emu ${tag}` });
  const code = await ensureFriendCode(uid);
  return { uid, code };
}

describe("friend graph (server-trusted)", () => {
  it("issues one stable 6-char code per user", async () => {
    const a = await makeUser("code");
    expect(a.code).toMatch(/^[2-9A-HJ-NP-Z]{6}$/);
    expect(await ensureFriendCode(a.uid)).toBe(a.code);
  });

  it("rejects unknown, self and malformed codes", async () => {
    const a = await makeUser("guard");
    await expect(sendFriendRequest(a.uid, "ZZZZZZ")).rejects.toThrow(
      FriendError,
    );
    await expect(sendFriendRequest(a.uid, a.code)).rejects.toThrow(FriendError);
    await expect(sendFriendRequest(a.uid, "!!")).rejects.toThrow(FriendError);
  });

  it("request → incoming/outgoing → accept → friends both ways", async () => {
    const a = await makeUser("alice");
    const b = await makeUser("bob");

    const sent = await sendFriendRequest(a.uid, b.code);
    expect(sent.targetUid).toBe(b.uid);
    expect(sent.autoAccepted).toBe(false);

    const aState = await getFriendState(a.uid);
    const bState = await getFriendState(b.uid);
    expect(aState.outgoing.map((r) => r.uid)).toContain(b.uid);
    expect(bState.incoming.map((r) => r.uid)).toContain(a.uid);
    expect(aState.friends).toHaveLength(0);

    const requestId = bState.incoming[0].requestId;
    const accepted = await respondFriendRequest(b.uid, requestId, true);
    expect(accepted.accepted).toBe(true);
    expect(accepted.otherUid).toBe(a.uid);

    expect(await areFriends(a.uid, b.uid)).toBe(true);
    expect(await areFriends(b.uid, a.uid)).toBe(true);
    expect((await listFriendUids(a.uid)).sort()).toEqual([b.uid]);

    const after = await getFriendState(b.uid);
    expect(after.incoming).toHaveLength(0);
    expect(after.friends.map((f) => f.uid)).toEqual([a.uid]);
    expect(after.friends[0].displayName).toBe("Emu alice");
  });

  it("mutual pending requests auto-accept into a friendship", async () => {
    const a = await makeUser("mia");
    const b = await makeUser("max");
    await sendFriendRequest(a.uid, b.code);
    const second = await sendFriendRequest(b.uid, a.code);
    expect(second.autoAccepted).toBe(true);
    expect(await areFriends(a.uid, b.uid)).toBe(true);
    expect((await getFriendState(a.uid)).outgoing).toHaveLength(0);
  });

  it("decline removes the request without a friendship", async () => {
    const a = await makeUser("dan");
    const b = await makeUser("dot");
    await sendFriendRequest(a.uid, b.code);
    const requestId = (await getFriendState(b.uid)).incoming[0].requestId;
    const declined = await respondFriendRequest(b.uid, requestId, false);
    expect(declined.accepted).toBe(false);
    expect(await areFriends(a.uid, b.uid)).toBe(false);
    await expect(respondFriendRequest(b.uid, requestId, true)).rejects.toThrow(
      FriendError,
    );
  });

  it("duplicate requests are rejected, removal is symmetric", async () => {
    const a = await makeUser("kim");
    const b = await makeUser("kai");
    await sendFriendRequest(a.uid, b.code);
    await expect(sendFriendRequest(a.uid, b.code)).rejects.toThrow(FriendError);
    const requestId = (await getFriendState(b.uid)).incoming[0].requestId;
    await respondFriendRequest(b.uid, requestId, true);

    await removeFriend(a.uid, b.uid);
    expect(await areFriends(a.uid, b.uid)).toBe(false);
    expect(await areFriends(b.uid, a.uid)).toBe(false);
    expect((await listFriendUids(b.uid)).length).toBe(0);
  });

  it("bootstraps a missing profile when the friend surface is asked for first", async () => {
    // A friend sync can race the connect-time profile write; the code must
    // still be issued and the profile row created instead of failing.
    const uid = `emu_noprofile_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
    const state = await getFriendState(uid);
    expect(state.code).toMatch(/^[2-9A-HJ-NP-Z]{6}$/);
    expect((await getUserProfile(uid))?.displayName).toBe("Player");
  });
});
