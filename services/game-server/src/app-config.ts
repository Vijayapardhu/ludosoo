/**
 * Published Android build registry (in-app update).
 *
 * The release script writes `appConfig/latest` with the Admin SDK (trusted
 * server write; clients cannot write it) and the server broadcasts an FCM
 * message on the `updates` topic. Devices also ask for the current build over
 * the live WebSocket (`app.update.check`), so a device that was offline during
 * the release still sees the dialog on next launch.
 *
 * Firestore is the source of truth; the in-memory cache only avoids a read per
 * connection and is refreshed on publish.
 */
import { getAdminFirestore } from "@ludo/firebase";
import { getMessaging } from "firebase-admin/messaging";
import { getAdminApp } from "@ludo/firebase";
import type { AppUpdateInfo } from "./protocol.js";

const DOC_PATH = ["appConfig", "latest"] as const;
const TOPIC = "updates";

export type { AppUpdateInfo };

let cache: AppUpdateInfo | null | undefined;

function toInfo(
  data: Record<string, unknown> | undefined,
): AppUpdateInfo | null {
  if (!data) return null;
  const version = typeof data.version === "string" ? data.version : "";
  const versionCode =
    typeof data.versionCode === "number" ? data.versionCode : 0;
  const url = typeof data.url === "string" ? data.url : "";
  if (!version || !url || versionCode <= 0) return null;
  const info: AppUpdateInfo = {
    version,
    versionCode,
    url,
    publishedAt: typeof data.publishedAt === "number" ? data.publishedAt : 0,
  };
  const mirrorUrl = typeof data.mirrorUrl === "string" ? data.mirrorUrl : "";
  const notes = typeof data.notes === "string" ? data.notes : "";
  const sha256 = typeof data.sha256 === "string" ? data.sha256 : "";
  return {
    ...info,
    ...(mirrorUrl ? { mirrorUrl } : {}),
    ...(notes ? { notes } : {}),
    ...(sha256 ? { sha256 } : {}),
  };
}

/** Current published build, or null when nothing has been published. */
export async function getLatestUpdate(): Promise<AppUpdateInfo | null> {
  if (cache !== undefined) return cache;
  try {
    const snap = await getAdminFirestore().doc(DOC_PATH.join("/")).get();
    cache = toInfo(snap.data() as Record<string, unknown> | undefined);
  } catch (err) {
    console.warn(
      JSON.stringify({
        msg: "app_update_read_failed",
        err: (err as Error).message,
      }),
    );
    cache = null;
  }
  return cache;
}

/** Publish a build (trusted callers only: the release script with Admin SDK). */
export async function publishUpdate(info: AppUpdateInfo): Promise<void> {
  await getAdminFirestore()
    .doc(DOC_PATH.join("/"))
    .set({
      ...info,
      publishedAt: info.publishedAt || Date.now(),
    });
  cache = info;
}

/** Best-effort FCM broadcast to every device subscribed to `updates`. */
export async function broadcastUpdate(info: AppUpdateInfo): Promise<boolean> {
  try {
    await getMessaging(getAdminApp()).send({
      topic: TOPIC,
      notification: {
        title: `LudoSoo ${info.version} is out`,
        body:
          info.notes?.slice(0, 120) ||
          "Download the latest build and install it.",
      },
      data: {
        kind: "app_update",
        version: info.version,
        versionCode: String(info.versionCode),
        url: info.url,
        ...(info.mirrorUrl ? { mirrorUrl: info.mirrorUrl } : {}),
      },
    });
    return true;
  } catch (err) {
    console.warn(
      JSON.stringify({
        msg: "app_update_broadcast_failed",
        err: (err as Error).message,
      }),
    );
    return false;
  }
}
