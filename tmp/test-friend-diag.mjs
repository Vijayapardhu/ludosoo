/**
 * Friend flow test - log ALL messages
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
const SERVER = "wss://api.ludo.vijayapardhu.tech/ws";

async function signInAs(email, password, displayName) {
  const app = admin.initializeApp({
    credential: admin.cert(JSON.parse(readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, "utf8"))),
    projectId: process.env.FIREBASE_PROJECT_ID,
  }, `app-${email}`);

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
      { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password, returnSecureToken: true }) },
    );
    const body = await res.json();
    if (body.idToken) return { idToken: body.idToken, uid: body.localId };
  } catch {}

  const user = await auth.getAuth(app).createUser({ email, password, displayName });
  const custom = await auth.getAuth(app).createCustomToken(user.uid);
  const res2 = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${API_KEY}`,
    { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: custom, returnSecureToken: true }) },
  );
  const body2 = await res2.json();
  return { idToken: body2.idToken, uid: user.uid };
}

const a = await signInAs("friend-diag-a@example.com", "pw123456", "DiagA");
console.log(`A: ${a.uid}`);

const ws = new WebSocket(SERVER);
let welcomeReceived = false;
let allMsgs = [];

ws.on("open", () => {
  ws.send(JSON.stringify({ v: "ludo-ws/1", msgId: "h1", ts: Date.now(),
    payload: { type: "client.hello", idToken: a.idToken, displayName: "DiagA" } }));
});

ws.on("message", (raw) => {
  const env = JSON.parse(raw.toString());
  const msg = env.payload ?? env;
  allMsgs.push(msg);
  console.log(`<= ${msg.type}`, JSON.stringify(msg).slice(0, 200));
  if (msg.type === "server.welcome") welcomeReceived = true;
});

ws.on("error", (e) => console.log("WS ERROR:", e.message));
ws.on("close", () => console.log("WS CLOSED"));

await new Promise((r) => setTimeout(r, 3000));

if (welcomeReceived) {
  console.log("Sending friend.sync...");
  ws.send(JSON.stringify({ v: "ludo-ws/1", msgId: "sync1", ts: Date.now(), payload: { type: "friend.sync" } }));
}

await new Promise((r) => setTimeout(r, 3000));

console.log("\n=== ALL MESSAGES ===");
allMsgs.forEach((m, i) => console.log(`${i}: ${m.type}`));

ws.close();
process.exit(0);
