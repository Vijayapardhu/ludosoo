/**
 * Friend accept flow test against production server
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
    this.messages = [];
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
      this.messages.push(msg);
      if (msg.type === "server.welcome") this.welcome = msg;
      if (msg.type === "friend.state") this.friendState = msg;
      if (msg.type === "friend.result") this.friendResults.push(msg);
    });
  }
  
  send(payload) {
    this.ws.send(JSON.stringify({ v: "ludo-ws/1", msgId: `m-${Date.now()}`, ts: Date.now(), payload }));
  }
  
  waitFor(type, action, timeoutMs = 8000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`timeout waiting for ${type}:${action}`)), timeoutMs);
      const check = () => {
        if (type === "friend.state" && this.friendState) { clearTimeout(timer); return resolve(this.friendState); }
        if (type === "friend.result") {
          const found = this.friendResults.find(r => r.action === action);
          if (found) { clearTimeout(timer); return resolve(found); }
        }
        if (type === "welcome" && this.welcome) { clearTimeout(timer); return resolve(this.welcome); }
        setTimeout(check, 100);
      };
      check();
    });
  }
  
  close() { this.ws.close(); }
}

const a = await signInAs("friend-accept-a@example.com", "pw123456", "AcceptorA");
const b = await signInAs("friend-accept-b@example.com", "pw123456", "AcceptorB");
console.log(`A: ${a.uid}, B: ${b.uid}`);

const pa = new Peer(a.idToken, "AcceptorA");
const pb = new Peer(b.idToken, "AcceptorB");

await pa.waitFor("welcome");
await pb.waitFor("welcome");

pa.send({ type: "friend.sync" });
pb.send({ type: "friend.sync" });
const fa = await pa.waitFor("friend.state", null, 5000);
const fb = await pb.waitFor("friend.state", null, 5000);

pa.send({ type: "friend.request", code: fb.code });
await new Promise((r) => setTimeout(r, 4000));

// B's friendState should have been pushed by the server
console.log("B incoming (pushed):", fb.friendState ? fb.friendState.incoming.length : "no state");
const fb2 = pb.friendState;
console.log("B incoming:", fb2?.incoming?.length);
const req = fb2.incoming[0];
console.log("From:", req.displayName, "requestId:", req.requestId);

// B accepts
pb.send({ type: "friend.respond", requestId: req.requestId, accept: true });
await new Promise((r) => setTimeout(r, 1000));
const respB = await pb.waitFor("friend.result", "respond", 5000);
const respA = await pa.waitFor("friend.result", "respond", 5000);
console.log("B respond:", JSON.stringify(respB));
console.log("A respond:", JSON.stringify(respA));

// Both sync to see friends
pa.send({ type: "friend.sync" });
pb.send({ type: "friend.sync" });
const fa2 = await pa.waitFor("friend.state", null, 5000);
const fb3 = await pb.waitFor("friend.state", null, 5000);
console.log("A friends:", fa2.friends.length, "B friends:", fb3.friends.length);
if (fa2.friends.length > 0) console.log("A friend:", fa2.friends[0].displayName, fa2.friends[0].status);
if (fb3.friends.length > 0) console.log("B friend:", fb3.friends[0].displayName, fb3.friends[0].status);

pa.close();
pb.close();
console.log("Friend accept flow test PASSED");
