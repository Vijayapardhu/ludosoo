/**
 * Friend flow test - log all messages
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
      console.log(`[${this.name}] <= ${msg.type}`, JSON.stringify(msg).slice(0, 200));
      if (msg.type === "server.welcome") this.welcome = msg;
      if (msg.type === "friend.state") this.friendState = msg;
      if (msg.type === "friend.result") this.friendResults.push(msg);
    });
    
    this.ws.on("error", (e) => console.log(`[${this.name}] ERROR:`, e.message));
  }
  
  send(payload) {
    console.log(`[${this.name}] => ${payload.type}`, JSON.stringify(payload).slice(0, 200));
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

const a = await signInAs("friend-log-a@example.com", "pw123456", "LogA");
const b = await signInAs("friend-log-b@example.com", "pw123456", "LogB");
console.log(`A: ${a.uid}, B: ${b.uid}`);

const pa = new Peer(a.idToken, "LogA");
const pb = new Peer(b.idToken, "LogB");

await pa.waitFor("welcome");
await pb.waitFor("welcome");
console.log("Both connected");

pa.send({ type: "friend.sync" });
pb.send({ type: "friend.sync" });

const fa = await pa.waitFor("friend.state", null, 5000);
const fb = await pb.waitFor("friend.state", null, 5000);
console.log("A code:", fa.code, "B code:", fb.code);

// A sends friend request to B's code
pa.send({ type: "friend.request", code: fb.code });

await new Promise((r) => setTimeout(r, 3000));

pa.close();
pb.close();
console.log("Done");
