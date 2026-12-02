/**
 * Test friend flow against the production server (wss://api.ludo.vijayapardhu.tech/ws)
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
const EMAIL = "friend-test-a@example.com";
const PASSWORD = "friend-test-pass-123";

const app = admin.initializeApp({
  credential: admin.cert(JSON.parse(readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, "utf8"))),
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

  const user = await auth.getAuth(app).createUser({ email: EMAIL, password: PASSWORD, displayName: "TesterA" });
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
console.log(`Signed in as ${uid}`);

const ws = new WebSocket(SERVER);
await new Promise((resolve, reject) => {
  ws.on("open", resolve);
  ws.on("error", reject);
});

let seq = 0;
const send = (payload) =>
  ws.send(JSON.stringify({ v: "ludo-ws/1", msgId: `test-${++seq}`, ts: Date.now(), payload }));

let friendStateReceived = false;

ws.on("message", (raw) => {
  const env = JSON.parse(raw.toString());
  const msg = env.payload ?? env;
  console.log(`<= ${msg.type}`, JSON.stringify(msg).slice(0, 300));
  if (msg.type === "friend.state") friendStateReceived = true;
  if (msg.type === "friend.result" && msg.action === "request") {
    console.log("FRIEND REQUEST RESULT:", JSON.stringify(msg));
  }
});

send({ type: "client.hello", idToken, displayName: "TesterA" });

await new Promise((r) => setTimeout(r, 2000));

if (!friendStateReceived) {
  send({ type: "friend.sync" });
  await new Promise((r) => setTimeout(r, 2000));
}

// Try adding a friend with a fake code to test error handling
send({ type: "friend.request", code: "ABCDEF" });
await new Promise((r) => setTimeout(r, 2000));

ws.close();
console.log("Test complete");
process.exit(0);
