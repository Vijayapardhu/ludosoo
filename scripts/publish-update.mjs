#!/usr/bin/env node
/**
 * Publish an Android build for the in-app update.
 *
 * Usage (from the repo root, with GOOGLE_APPLICATION_CREDENTIALS pointing at a
 * service-account JSON):
 *
 *   node scripts/publish-update.mjs 1.0.1 2 \
 *     --url https://github.com/.../ludosoo-1.0.1.apk \
 *     --mirror https://api.ludo.vijayapardhu.tech/downloads/ludosoo-1.0.1.apk \
 *     --notes "Faster dice, fixed home lane."
 *
 * Writes Firestore `appConfig/latest` (trusted Admin SDK write) and broadcasts
 * an FCM data message on the `updates` topic. The game server serves the same
 * document over the WebSocket (`app.update.state`), so devices that were offline
 * still see the dialog on their next launch.
 */
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import admin from "firebase-admin";

function arg(name) {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

const [version, versionCodeRaw, ...rest] = process.argv.slice(2);
const versionCode = Number(versionCodeRaw);
const url = arg("url") ?? rest.find((value) => value.startsWith("http"));
const mirrorUrl = arg("mirror");
const notes = arg("notes");
const sha256 = arg("sha256");
const apkPath = arg("apk");

if (!version || !Number.isInteger(versionCode) || versionCode <= 0 || !url) {
  console.error(
    "usage: node scripts/publish-update.mjs <version> <versionCode> --url <apk url> [--mirror <url>] [--notes <text>] [--apk <path>]",
  );
  process.exit(1);
}

const projectId = process.env.FIREBASE_PROJECT_ID || "ludo-game-dev-9f3k";
const credential = process.env.GOOGLE_APPLICATION_CREDENTIALS;
if (!credential) {
  console.error("GOOGLE_APPLICATION_CREDENTIALS is not set");
  process.exit(1);
}

const serviceAccount = JSON.parse(readFileSync(credential, "utf8"));
admin.initializeApp({ credential: admin.credential.cert(serviceAccount), projectId });

const info = {
  version,
  versionCode,
  url,
  publishedAt: Date.now(),
  ...(mirrorUrl ? { mirrorUrl } : {}),
  ...(notes ? { notes } : {}),
  ...(sha256 ? { sha256 } : {}),
  ...(apkPath
    ? { sha256: sha256 ?? createHash("sha256").update(readFileSync(apkPath)).digest("hex") }
    : {}),
};

const db = admin.firestore();
await db.doc("appConfig/latest").set(info);
console.log(JSON.stringify({ msg: "app_update_published", ...info }));

try {
  const message = await admin.messaging().send({
    topic: "updates",
    notification: {
      title: `LudoSoo ${version} is out`,
      body: (notes ?? "Download the latest build and install it.").slice(0, 120),
    },
    data: {
      kind: "app_update",
      version,
      versionCode: String(versionCode),
      url,
      ...(mirrorUrl ? { mirrorUrl } : {}),
    },
  });
  console.log(JSON.stringify({ msg: "app_update_broadcast", message }));
} catch (error) {
  // Isolate: the Firestore document is published, devices still pick it up.
  console.warn(JSON.stringify({ msg: "app_update_broadcast_failed", err: String(error) }));
}

process.exit(0);