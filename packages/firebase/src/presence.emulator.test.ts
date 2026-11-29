/**
 * RTDB presence emulator tests (Sprint 2.3) — real Auth + RTDB emulator via firebase JS SDK.
 * Verifies:
 *   - unauthenticated write to /presence/{uid} is DENIED
 *   - signed-in user can WRITE + READ its own /presence/{uid}
 *   - signed-in user can NOT read another user's /presence/{uid}
 * Run via `npm run test:emulators` (emulators:auth,firestore,database).
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { initializeApp, deleteApp } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  signInAnonymously,
  signOut,
  type Auth,
} from "firebase/auth";
import {
  getDatabase,
  connectDatabaseEmulator,
  ref,
  set,
  get,
} from "firebase/database";

const AUTH_EMULATOR_HOST = "http://localhost:9099";
const RTDB_EMULATOR_HOST = "localhost";
const RTDB_EMULATOR_PORT = 9000;
const PROJECT_ID = "ludo-game-dev-9f3k";
const APP_CONFIG = {
  apiKey: "dummy",
  authDomain: `${PROJECT_ID}.firebaseapp.com`,
  projectId: PROJECT_ID,
};

// Force the auth client to mint an ID token so RTDB can authenticate the request.
async function ensureIdToken(auth: Auth): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error("no current user");
  await user.getIdToken();
}

describe("RTDB presence rules (emulator)", () => {
  let app: ReturnType<typeof initializeApp>;
  let auth: Auth;
  let db: ReturnType<typeof getDatabase>;

  beforeAll(async () => {
    app = initializeApp(APP_CONFIG);
    auth = getAuth(app);
    connectAuthEmulator(auth, AUTH_EMULATOR_HOST, { disableWarnings: true });
    db = getDatabase(app);
    connectDatabaseEmulator(db, RTDB_EMULATOR_HOST, RTDB_EMULATOR_PORT);
  });

  afterAll(async () => {
    await signOut(auth);
    await deleteApp(app);
  });

  it("unauthenticated write to /presence/{uid} is denied", async () => {
    const db2 = getDatabase(initializeApp(APP_CONFIG));
    const r = ref(db2, "presence/unauth-uid-1");
    await expect(
      set(r, { connectionState: "online", lastSeenAt: Date.now() }),
    ).rejects.toThrow();
  });

  it("signed-in user can write + read its own /presence/{uid}", async () => {
    await signInAnonymously(auth);
    await ensureIdToken(auth);
    const uid = auth.currentUser!.uid;
    const r = ref(db, `presence/${uid}`);
    await set(r, { connectionState: "online", lastSeenAt: Date.now() });
    const snap = await get(r);
    expect(snap.exists()).toBe(true);
    expect(snap.val()).toEqual({
      connectionState: "online",
      lastSeenAt: expect.any(Number),
    });
  });

  it("signed-in user cannot read ANOTHER user's /presence/{uid}", async () => {
    // sign out A, sign in as B to get a distinct uid.
    await signOut(auth);
    await signInAnonymously(auth);
    await ensureIdToken(auth);
    const uidA = auth.currentUser!.uid;
    const rA = ref(db, `presence/${uidA}`);
    await set(rA, { connectionState: "online", lastSeenAt: Date.now() });

    // B signs in; A's presence must not be readable by B.
    await signOut(auth);
    await signInAnonymously(auth);
    await ensureIdToken(auth);
    const uidB = auth.currentUser!.uid;
    const rB = ref(db, `presence/${uidB}`);
    await set(rB, { connectionState: "online", lastSeenAt: Date.now() });

    // B cannot read A's presence.
    await expect(get(ref(db, `presence/${uidA}`))).rejects.toThrow();

    // B cannot write to A's presence.
    await expect(
      set(rA, { connectionState: "offline", lastSeenAt: Date.now() }),
    ).rejects.toThrow();
  });
});
