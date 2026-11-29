/**
 * Firebase Admin (server-side, trusted). NO secrets hard-coded; credentials via env/managed secrets.
 * `FIREBASE_AUTH_EMULATOR_HOST` + `FIRESTORE_EMULATOR_HOST` for local emulators (no credentials needed).
 * Identity = verified UID from `verifyIdToken`; never trust client-supplied uid/role. (SRS §8.4; Sprint 2.1/3.1.)
 */
import { getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type DecodedIdToken } from "firebase-admin/auth";

export interface AdminAppConfig {
  readonly projectId?: string;
  /** Path to service-account JSON via managed secret; NEVER committed. Or use GOOGLE_APPLICATION_CREDENTIALS. */
  readonly serviceAccountPath?: string;
}

let cached: App | undefined;

export function getAdminApp(config: AdminAppConfig = {}): App {
  if (cached) return cached;
  const existing = getApps()[0];
  if (existing) {
    cached = existing;
    return cached;
  }
  const projectId = config.projectId ?? process.env.FIREBASE_PROJECT_ID;
  // No credentials for emulators; production uses ADC / GOOGLE_APPLICATION_CREDENTIALS / managed secret.
  cached = initializeApp(projectId ? { projectId } : {});
  return cached;
}

export interface VerifiedIdentity {
  readonly uid: string;
  readonly email?: string;
  readonly emailVerified: boolean;
  readonly provider: string;
  readonly decoded: DecodedIdToken;
}

/** Verify a Firebase ID token. Throws on invalid/expired. `uid` comes ONLY from verified token. */
export async function verifyIdToken(
  idToken: string,
  app: App = getAdminApp(),
): Promise<VerifiedIdentity> {
  if (typeof idToken !== "string" || idToken.length === 0)
    throw new Error("idToken required");
  const decoded = await getAuth(app).verifyIdToken(idToken);
  const identity: VerifiedIdentity = {
    uid: decoded.uid,
    emailVerified: decoded.email_verified ?? false,
    provider: decoded.firebase.sign_in_provider,
    decoded,
  };
  return decoded.email ? { ...identity, email: decoded.email } : identity;
}

/** Admin Auth handle (trusted server operations; not exposed to clients). */
export function adminAuth(app: App = getAdminApp()) {
  return getAuth(app);
}
