/**
 * Firebase Emulator integration test. NOT run by default `npm test`.
 * Run: `npm run test:emulators` (firebase emulators:exec). Requires auth+firestore emulators.
 */
import { describe, expect, it } from "vitest";
import { getAdminApp, verifyIdToken, adminAuth } from "./admin.js";
import {
  ensureUserProfile,
  updateUserProfile,
  getUserProfile,
  validateDisplayName,
} from "./profile.js";

describe("profile + auth emulator (Sprint 2.1)", () => {
  it("verify real emulator ID token; profile create/update; idempotent", async () => {
    process.env.FIREBASE_AUTH_EMULATOR_HOST ||= "127.0.0.1:9099";
    process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8080";
    process.env.FIREBASE_PROJECT_ID ||= "ludo-game-dev-9f3k";
    const app = getAdminApp();
    const email = `emu-${Date.now()}@example.com`;
    const password = "password123";
    await adminAuth(app).createUser({ email, password });

    const res = await fetch(
      "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-api-key",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
      },
    );
    const { idToken } = (await res.json()) as { idToken: string };
    const id = await verifyIdToken(idToken, app);
    expect(id.uid).toBeTruthy();
    expect(id.provider).toBe("password");
    await expect(verifyIdToken("forged.invalid", app)).rejects.toThrow();

    const prof = await ensureUserProfile(
      id.uid,
      { displayName: "Emu User" },
      app,
    );
    expect(prof.uid).toBe(id.uid);
    expect(prof.accountStatus).toBe("ACTIVE");
    await updateUserProfile(id.uid, { displayName: "Emu U." }, app);
    expect((await getUserProfile(id.uid, app))?.displayName).toBe("Emu U.");
    // idempotent
    expect(
      (await ensureUserProfile(id.uid, { displayName: "X" }, app)).displayName,
    ).toBe("Emu U.");
  });

  it("display name validation", () => {
    expect(validateDisplayName("Vijay Pardhu").ok).toBe(true);
    expect(validateDisplayName("a@b.com").ok).toBe(false);
    expect(validateDisplayName("admin").ok).toBe(false);
    expect(validateDisplayName("  ").ok).toBe(false);
  });
});
