/**
 * Headless "friend" peer for device verification (fixed account, reusable).
 *
 *   node tmp/friend-peer.mjs            -> stay online as Charlie
 *   node tmp/friend-peer.mjs KDA7DU     -> also send a friend request to a code
 *
 * Prints every payload the game server pushes while connected, so invite
 * delivery and presence fan-out can be checked from the device side.
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { WebSocket } from "ws";

const require = createRequire(import.meta.url);
const admin = require("firebase-admin/app");
const auth = require("firebase-admin/auth");

process.env.GOOGLE_APPLICATION_CREDENTIALS ||=
  "C:\\Users\\PARDHU\\Downloads\\ludo-game-dev-9f3k-firebase-adminsdk-fbsvc-ac88169a1a.json";
process.env.FIREBASE_PROJECT_ID ||= "ludo-game-dev-9f3k";

const API_KEY = "AIzaSyBRUWuw3T37MTFN0DUJBg8oSqIW45Oez04";
const SERVER = "ws://127.0.0.1:3000/ws";
const target = (process.argv[2] ?? "").toUpperCase();
const EMAIL = "e2e-charlie@example.com";
const PASSWORD = "e2e-password-123";

const app = admin.initializeApp({
  credential: admin.cert(
    JSON.parse(readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, "utf8")),
  ),
  projectId: process.env.FIREBASE_PROJECT_ID,
});

async function signIn() {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: EMAIL, password: PASSWORD, returnSecureToken: true }),
    },
  );
  const body = await res.json();
  if (body.idToken) return { idToken: body.idToken, uid: body.localId };

  const user = await auth.getAuth(app).createUser({
    email: EMAIL,
    password: PASSWORD,
    displayName: "Charlie",
  });
  const custom = await auth.getAuth(app).createCustomToken(user.uid);
  const res2 = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${API_KEY}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: custom, returnSecureToken: true }),
    },
  );
  const body2 = await res2.json();
  if (!body2.idToken) throw new Error("sign-in failed");
  return { idToken: body2.idToken, uid: user.uid };
}

const { idToken, uid } = await signIn();

const ws = new WebSocket(SERVER);
await new Promise((resolve, reject) => {
  ws.on("open", resolve);
  ws.on("error", reject);
});

let seq = 0;
const send = (payload) =>
  ws.send(
    JSON.stringify({
      v: "ludo-ws/1",
      msgId: `charlie-${++seq}`,
      ts: Date.now(),
      payload,
    }),
  );

ws.on("message", (raw) => {
  const env = JSON.parse(raw.toString());
  const msg = env.payload ?? env;
  console.log(`[${new Date().toISOString()}] <=`, JSON.stringify(msg));
});

send({ type: "client.hello", idToken, displayName: "Charlie" });
setTimeout(() => {
  send({ type: "friend.sync" });
  if (target) setTimeout(() => send({ type: "friend.request", code: target }), 1500);
}, 1200);

console.log(`Charlie online (uid ${uid})${target ? `, request -> ${target}` : ""}`);
setTimeout(() => {
  console.log("peer exiting");
  ws.close();
  process.exit(0);
}, 420000);