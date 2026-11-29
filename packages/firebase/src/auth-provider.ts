/**
 * Sprint 2.1 auth provider helpers. FR-AUTH-01 guest + permanent; FR-AUTH-02 guest->permanent linking; stable UID.
 * Server-trusted (Admin). Client sign-in itself uses Firebase client SDK (Sprint: not implemented/verified here).
 * Owner enabled Email/Password + Google providers. Anonymous(guest) requires enabling Anonymous provider; see notes.
 */
import type { App } from "firebase-admin/app";
import { getAdminApp, adminAuth, type VerifiedIdentity } from "./admin.js";
import { verifyIdToken } from "./admin.js";

/** Auth providers in use. */
export type AuthProviderKind = "anonymous" | "password" | "google.com";

/** Verify a guest (anonymous) ID token. `provider==='anonymous'`. UID stable. */
export async function verifyGuest(
  idToken: string,
  app: App = getAdminApp(),
): Promise<VerifiedIdentity> {
  const id = await verifyIdToken(idToken, app);
  if (id.provider !== "anonymous")
    throw new Error(`not a guest token (provider=${id.provider})`);
  return id;
}

/**
 * Link a guest UID to a permanent provider WITHOUT changing UID (FR-AUTH-02).
 * Trusted server op; client normally calls Firebase `linkWithCredential`. UID preserved => profile/friends/stats retained.
 * `provider==='password'` sets email+password; Google linking performed client-side with `linkWithCredential` then re-verify.
 */
export async function linkGuestToPassword(
  uid: string,
  email: string,
  password: string,
  app: App = getAdminApp(),
): Promise<void> {
  if (!uid) throw new Error("uid required");
  // does not create a new account; converts anonymous user to permanent on SAME uid
  await adminAuth(app).updateUser(uid, {
    email,
    password,
    emailVerified: false,
  });
}

/** Ensure not impersonating an existing permanent account on link. */
export async function assertEmailAvailableForLink(
  email: string,
  uid: string,
  app: App = getAdminApp(),
): Promise<void> {
  try {
    const existing = await adminAuth(app).getUserByEmail(email);
    if (existing.uid !== uid)
      throw new Error("email already used by another account");
  } catch (e) {
    if ((e as { code?: string }).code === "auth/user-not-found") return;
    throw e;
  }
}
