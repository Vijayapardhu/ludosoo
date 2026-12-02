/**
 * Full friend flow test against production server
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

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }) },
  );
  const body = await res.json();
  if (body.idToken) return { idToken: body.idToken, uid: body.localId };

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

// Two users: A and B
const a = await signInAs("friend-prod-a@example.com", "pw123456", "TesterA");
const b = await signInAs("friend-prod-b@example.com", "pw123456", "TesterB");
console.log(`A: ${a.uid}, B: ${b.uid}`);

function connect(idToken, name) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(SERVER);
    let resolved = false;
    const events = [];
    ws.on("open", () => { resolved = true; resolve({ ws, events }); });
    ws.on("error", reject);
    ws.on("message", (raw) => {
      const env = JSON.parse(raw.toString());
      const msg = env.payload ?? env;
      events.push(msg);
    });
    return { ws, name, events, resolved };
  });
}

function send(ws, payload) {
  let seq = 0;
  return () => {
    seq++;
    ws.send(JSON.stringify({ v: "ludo-ws/1", msgId: `f-${seq}`, ts: Date.now(), payload }));
  };
}

const ca = connect(a.idToken, "TesterA");
const cb = connect(b.idToken, "TesterB");
const { ws: wsa } = await ca;
const { ws: wsb } = await cb;

const sendA = send(wsa, {});
const sendB = send(wsb, {});

// Send hellos
sendA({ type: "client.hello", idToken: a.idToken, displayName: "TesterA" });
sendB({ type: "client.hello", idToken: b.idToken, displayName: "TesterB" });
await new Promise((r) => setTimeout(r, 2000));

// A syncs friends
sendA({ type: "friend.sync" });
await new Promise((r) => setTimeout(r, 1500));

// B syncs friends  
sendB({ type: "friend.sync" });
await new Promise((r) => setTimeout(r, 1500));

// A sends friend request to B's code - but we need B's code first
// B's friend.state should contain code
const bEvents = (await cb).events;
const bState = bEvents.find(e => e.type === "friend.state");
console.log("B's friend state code:", bState?.code ?? "none");

if (bState?.code) {
  console.log(`A requesting friend with code ${bState.code}`);
  sendA({ type: "friend.request", code: bState.code });
  await new Promise((r) => setTimeout(r, 2000));
}

// A syncs again to see outgoing
sendA({ type: "friend.sync" });
await new Promise((r) => setTimeout(r, 1000));

wsa.close();
wsb.close();
console.log("Done");
