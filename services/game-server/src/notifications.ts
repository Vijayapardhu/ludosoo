/**
 * FCM notifications for the authoritative game server (Sprint 2.3).
 * Firebase Spark (free): Cloud Functions unavailable. Notifications sent from
 * the authoritative @ludo/game-server (Node + Firebase Admin SDK). FCM is free
 * on Spark; failure is isolated and NEVER blocks gameplay.
 *
 * Requires Firebase Admin SDK credentials (env GOOGLE_APPLICATION_CREDENTIALS
 * or managed secret; NEVER committed). Locally: FIREBASE_PROJECT_ID only works
 * with emulators — real FCM delivery needs production credentials.
 */
import { getMessaging, type Message } from "firebase-admin/messaging";
import { getAdminApp } from "@ludo/firebase";

/**
 * Send a data-only FCM message to a single token. Wrapped so a single failed
 * send never throws up the stack — caller (gameplay path) treats it as best-effort.
 * Returns true when the message was delivered; false on any failure (logged).
 */
export async function sendNotification(
  token: string,
  title: string,
  body: string,
  data: Record<string, string> = {},
): Promise<boolean> {
  try {
    const app = getAdminApp();
    await getMessaging(app).send({
      token,
      notification: { title, body },
      data,
    } satisfies Message);
    return true;
  } catch (err) {
    // Isolate: log structured, never propagate.
    console.warn(
      JSON.stringify({
        msg: "fcm_send_failed",
        token: token.slice(0, 8) + "...",
        err: (err as Error).message,
      }),
    );
    return false;
  }
}
