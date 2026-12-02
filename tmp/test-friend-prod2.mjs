/**
 * Friend flow test against production server - properly sequenced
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

class Peer {
  constructor(idToken, name) {
    this.idToken = idToken;
    this.name = name;
    this.ws = new WebSocket(SERVER);
    this.events = [];
    this.welcome = null;
    this.friendState = null;
    this.friendResults = [];
    
    this.ws.on("open", () => {
      this.ws.send(JSON.stringify({ v: "ludo-ws/1", msgId: "hello", ts: Date.now(),
        payload: { type: "client.hello", idToken: this.idToken, displayName: this.name } }));
    });
    
    this.ws.on("message", (raw) => {
      const env = JSON.parse(raw.toString());
      const msg = env.payload ?? env;
      this.events.push(msg);
      if (msg.type === "server.welcome") this.welcome = msg;
      if (msg.type === "friend.state") this.friendState = msg;
      if (msg.type === "friend.result") this.friendResults.push(msg);
    });
  }
  
  send(payload) {
    this.ws.send(JSON.stringify({ v: "ludo-ws/1", msgId: `m-${Date.now()}`, ts: Date.now(), payload }));
  }
  
  wait(ms) { return new Promise(r => setTimeout(r, ms)); }
}

const a = await signInAs("friend-dev-a@example.com", "pw123456", "TesterA");
const b = await signInAs("friend-dev-b@example.com", "pw123456", "TesterB");
console.log(`A: ${a.uid}, B: ${b.uid}`);

const pa = new Peer(a.idToken, "TesterA");
const pb = new Peer(b.idToken, "TesterB");

await pa.wait(3000); // wait for hellos + welcome
console.log("A welcome:", !!pa.welcome);
console.log("B welcome:", !!pb.welcome);

pa.send({ type: "friend.sync" });
pb.send({ type: "friend.sync" });
await pa.wait(2000);

console.log("A friendState:", pa.friendState ? `code=${pa.friendState.code} friends=${pa.friendState.friends.length}` : "none");
console.log("B friendState:", pb.friendState ? `code=${pb.friendState.code} friends=${pb.friendState.friends.length}` : "none");

if (pb.friendState?.code) {
  console.log(`A sending friend request to B's code ${pb.friendState.code}`);
  pa.send({ type: "friend.request", code: pb.friendState.code });
  await pa.wait(2000);
  console.log("A friend results:", pa.friendResults.map(r => `${r.action}:${r.ok}:${r.failure ?? ''}`).join(", "));
  console.log("B friend results:", pb.friendResults.map(r => `${r.action}:${r.ok}:${r.failure ?? ''}`).join(", "));
}

pa.ws.close();
pb.ws.close();
console.log("Done");
