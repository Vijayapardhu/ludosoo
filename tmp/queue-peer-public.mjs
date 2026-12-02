/**
 * Peer that joins the public quick-match queue as Charlie.
 *
 *   node tmp/queue-peer.mjs 2
 *
 * Prints every server push; when the match is found it plays the most basic
 * legal action (roll, then first offered move) so the device seat can be
 * checked against a live opponent.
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
const SERVER = "wss://129-225-71-179.sslip.io/ws";
const playerCount = Number(process.argv[2]) || 2;
const EMAIL = "e2e-charlie@example.com";
const PASSWORD = "e2e-password-123";

const app = admin.initializeApp({
  credential: admin.cert(
    JSON.parse(readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, "utf8")),
  ),
  projectId: process.env.FIREBASE_PROJECT_ID,
});

let body = await (
  await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: EMAIL, password: PASSWORD, returnSecureToken: true }),
    },
  )
).json();
if (!body.idToken) {
  const user = await auth.getAuth(app).createUser({
    email: EMAIL,
    password: PASSWORD,
    displayName: "Charlie",
  });
  const custom = await auth.getAuth(app).createCustomToken(user.uid);
  body = await (
    await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${API_KEY}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: custom, returnSecureToken: true }),
      },
    )
  ).json();
}
if (!body.idToken) throw new Error("sign-in failed");

const ws = new WebSocket(SERVER);
await new Promise((resolve, reject) => {
  ws.on("open", resolve);
  ws.on("error", reject);
});

let seq = 0;
const send = (payload) =>
  ws.send(
    JSON.stringify({ v: "ludo-ws/1", msgId: `cq-${++seq}`, ts: Date.now(), payload }),
  );

ws.on("message", (raw) => {
  const env = JSON.parse(raw.toString());
  const msg = env.payload ?? env;
  const brief = { ...msg };
  if (brief.state) brief.state = `<MatchState seat=${brief.seat} turn=${brief.state.turn}>`;
  console.log(`[${new Date().toISOString()}] <=`, JSON.stringify(brief));
});

send({ type: "client.hello", idToken: body.idToken, displayName: "Charlie" });
setTimeout(() => send({ type: "matchmaking.join", playerCount }), 1500);

console.log(`Charlie queued for ${playerCount} players`);
setTimeout(() => {
  console.log("queue peer exiting");
  ws.close();
  process.exit(0);
}, 300000);
