/**
 * Quick-match peer that leaves the found match, to verify the leaver-win path.
 *
 *   node tmp/leave-peer.mjs 2
 *
 * Joins the public queue, then leaves the room a few seconds after the match
 * is found; the remaining player should win and receive the final standings.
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
const playerCount = Number(process.argv[2]) || 2;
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
  throw new Error(`sign-in failed: ${JSON.stringify(body)}`);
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
    JSON.stringify({ v: "ludo-ws/1", msgId: `charlie-${++seq}`, ts: Date.now(), payload }),
  );

let currentRoom = "";
let left = false;
ws.on("message", (raw) => {
  const env = JSON.parse(raw.toString());
  const msg = env.payload ?? env;
  console.log(`[${new Date().toISOString()}] <=`, JSON.stringify(msg));
  if (msg.type === "matchmaking.found" && msg.roomId) {
    currentRoom = msg.roomId;
    setTimeout(() => {
      if (left) return;
      left = true;
      console.log(`[${new Date().toISOString()}] => leaving ${currentRoom}`);
      send({ type: "room.leave", roomId: currentRoom });
    }, 4000);
  }
});

send({ type: "client.hello", idToken, displayName: "Charlie" });
setTimeout(() => send({ type: "matchmaking.join", playerCount }), 1500);
console.log(`Charlie (uid ${uid}) queued for ${playerCount} players, will leave after match found`);
setTimeout(() => {
  console.log("peer exiting");
  ws.close();
  process.exit(0);
}, 45000);
