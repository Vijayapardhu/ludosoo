/**
 * Live end-to-end check of the friends system against the local game server
 * (real Firebase project via .env service account).
 *
 *   node tmp/friends-e2e.mjs
 *
 * Creates two throwaway accounts, opens two WebSocket clients, exchanges a
 * friend request, accepts it, and sends a match invite. Prints the observed
 * messages. Leaves the throwaway accounts in the dev project ("e2e-" names).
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

const app = admin.initializeApp({
  credential: admin.cert(
    JSON.parse(readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, "utf8")),
  ),
  projectId: process.env.FIREBASE_PROJECT_ID,
});

const tag = Date.now().toString(36);

async function makeAccount(name) {
  const user = await auth.getAuth(app).createUser({
    displayName: name,
    email: `e2e-${name}-${tag}@example.com`,
    password: "e2e-password-123",
  });
  const custom = await auth.getAuth(app).createCustomToken(user.uid);
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${API_KEY}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: custom, returnSecureToken: true }),
    },
  );
  const body = await res.json();
  if (!body.idToken) throw new Error(`sign-in failed: ${JSON.stringify(body)}`);
  return { uid: user.uid, idToken: body.idToken, name };
}

function client(account) {
  const ws = new WebSocket(SERVER);
  const inbox = [];
  const waiters = [];
  ws.on("message", (raw) => {
    let env;
    try {
      env = JSON.parse(raw.toString());
    } catch {
      return;
    }
    const msg = env.payload ?? env;
    msg.msgId = env.msgId;
    inbox.push(msg);
    for (let i = waiters.length - 1; i >= 0; i -= 1) {
      if (waiters[i].match(msg)) {
        const w = waiters.splice(i, 1)[0];
        clearTimeout(w.timer);
        w.resolve(msg);
      }
    }
  });
  const opened = new Promise((resolve, reject) => {
    ws.on("open", resolve);
    ws.on("error", reject);
  });
  let seq = 0;
  const send = (payload) =>
    ws.send(
      JSON.stringify({
        v: "ludo-ws/1",
        msgId: `${account.name}-${++seq}`,
        ts: Date.now(),
        payload,
      }),
    );
  const waitFor = (match, label, ms = 10000) =>
    new Promise((resolve, reject) => {
      const hit = inbox.find(match);
      if (hit) return resolve(hit);
      const timer = setTimeout(
        () =>
          reject(
            new Error(
              `timeout waiting for ${label}; inbox=${JSON.stringify(inbox)}`,
            ),
          ),
        ms,
      );
      waiters.push({ match, resolve, timer });
    });
  return { ws, inbox, opened, send, waitFor };
}

function log(step, value) {
  console.log(`\n== ${step} ==`);
  console.log(JSON.stringify(value, null, 2));
  console.log("");
}

const a = await makeAccount("e2e-alpha");
const b = await makeAccount("e2e-bravo");
log("accounts", { a: a.uid, b: b.uid });

const ca = client(a);
const cb = client(b);
await Promise.all([ca.opened, cb.opened]);

ca.send({ type: "client.hello", idToken: a.idToken, displayName: "Alpha" });
cb.send({ type: "client.hello", idToken: b.idToken, displayName: "Bravo" });
log("welcome", {
  a: await ca.waitFor((m) => m.type === "server.welcome", "welcome a"),
  b: await cb.waitFor((m) => m.type === "server.welcome", "welcome b"),
});

ca.send({ type: "friend.sync" });
cb.send({ type: "friend.sync" });
const stateA = await ca.waitFor((m) => m.type === "friend.state", "code a");
const stateB = await cb.waitFor((m) => m.type === "friend.state", "code b");
log("codes issued", { a: stateA.code, b: stateB.code });

ca.send({ type: "friend.request", code: stateB.code });
log("alpha sent request", {
  result: await ca.waitFor(
    (m) => m.type === "friend.result" && m.action === "request",
    "request result",
  ),
  bravoState: await cb.waitFor(
    (m) => m.type === "friend.state" && m.incoming.length > 0,
    "bravo incoming",
  ),
});

const latestB = cb.inbox.filter((m) => m.type === "friend.state").at(-1);
const requestId = latestB.incoming[0].requestId;

cb.send({ type: "friend.respond", requestId, accept: true });
log("bravo accepted", {
  result: await cb.waitFor(
    (m) => m.type === "friend.result" && m.action === "respond",
    "respond result",
  ),
  alphaState: await ca.waitFor(
    (m) =>
      m.type === "friend.state" && m.friends.some((f) => f.uid === b.uid),
    "alpha friendship",
  ),
  bravoState: await cb.waitFor(
    (m) =>
      m.type === "friend.state" && m.friends.some((f) => f.uid === a.uid),
    "bravo friendship",
  ),
});

ca.send({ type: "room.create", rulesetId: "classic-v1", playerCount: 4 });
const room = await ca.waitFor(
  (m) => typeof m.roomId === "string" || m.room?.roomId,
  "room create",
);
const roomId = room.roomId ?? room.room.roomId;
log("room created", { type: room.type, roomId });

ca.send({ type: "friend.invite", uid: b.uid, roomId });
log("invite", {
  result: await ca.waitFor(
    (m) => m.type === "friend.result" && m.action === "invite",
    "invite result",
  ),
  delivered: await cb.waitFor(
    (m) => m.type === "friend.invited",
    "invited push",
  ),
});

ca.ws.close();
cb.ws.close();
console.log("\nE2E friends flow complete");
process.exit(0);