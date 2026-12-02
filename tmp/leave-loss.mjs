/**
 * E2E: a player leaves a live quick match.
 *  - the leaver is treated as a loser (matchHistory row, forfeited, last place)
 *  - the 1v1 match completes for the remaining player and persists cleanly
 *
 *   node tmp/leave-loss.mjs 2
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { WebSocket } from "ws";

const require = createRequire(import.meta.url);
const admin = require("firebase-admin/app");
const adminAuth = require("firebase-admin/auth");
admin.initializeApp({
  credential: admin.cert(
    JSON.parse(
      readFileSync(
        "C:\\Users\\PARDHU\\Downloads\\ludo-game-dev-9f3k-firebase-adminsdk-fbsvc-ac88169a1a.json",
        "utf8",
      ),
    ),
  ),
  projectId: "ludo-game-dev-9f3k",
});
const db = require("firebase-admin/firestore").getFirestore();

const API_KEY = "AIzaSyBRUWuw3T37MTFN0DUJBg8oSqIW45Oez04";
const SERVER = "ws://127.0.0.1:3000/ws";
const playerCount = Number(process.argv[2]) || 2;

async function signIn(email, password, displayName) {
  let body = await (
    await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
      },
    )
  ).json();
  if (!body.idToken) {
    const user = await adminAuth
      .getAuth()
      .createUser({ email, password, displayName });
    const custom = await adminAuth.getAuth().createCustomToken(user.uid);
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
  if (!body.idToken) throw new Error(`sign-in failed for ${email}`);
  const claims = JSON.parse(
    Buffer.from(body.idToken.split(".")[1], "base64url").toString("utf8"),
  );
  const uid = claims.user_id ?? claims.sub;
  await adminAuth
    .getAuth()
    .updateUser(uid, { displayName })
    .catch(() => {});
  return { uid, idToken: body.idToken };
}

function connect(who, account) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(SERVER);
    const peer = { who, account, ws, seq: 0, seat: null, roomId: null };
    peer.send = (payload) =>
      ws.send(
        JSON.stringify({
          v: "ludo-ws/1",
          msgId: `${who}-${++peer.seq}`,
          ts: Date.now(),
          payload,
        }),
      );
    ws.on("open", () => {
      peer.send({
        type: "client.hello",
        idToken: account.idToken,
        displayName: who,
      });
      resolve(peer);
    });
    ws.on("error", reject);
    ws.on("message", (raw) => {
      const env = JSON.parse(raw.toString());
      const msg = env.payload ?? env;
      if (msg.type === "matchmaking.found") {
        peer.seat = msg.seat;
        peer.roomId = msg.roomId;
      }
      if (
        msg.type === "room.left" ||
        msg.type === "match.event" ||
        msg.type === "matchmaking.found" ||
        msg.type === "action.result"
      ) {
        console.log(
          `[${who}] ${msg.type}`,
          msg.event
            ? JSON.stringify(msg.event)
            : msg.ok === false
              ? JSON.stringify(msg.error)
              : "",
        );
      }
    });
  });
}

const leaver = await signIn(
  `e2e-leaver-${Date.now()}@example.com`,
  "e2e-password-123",
  "Leaver",
);
const winner = await signIn(
  `e2e-winner-${Date.now()}@example.com`,
  "e2e-password-123",
  "Winner",
);
console.log("leaver uid", leaver.uid, "winner uid", winner.uid);

const a = await connect("Leaver", leaver);
const b = await connect("Winner", winner);
const bots = [];
for (let i = 2; i < playerCount; i += 1) {
  const account = await signIn(
    `e2e-bot${i}-${Date.now()}@example.com`,
    "e2e-password-123",
    `Bot${i}`,
  );
  bots.push(await connect(`Bot${i}`, account));
}
a.send({ type: "client.hello", idToken: leaver.idToken, displayName: "Leaver" });
b.send({ type: "client.hello", idToken: winner.idToken, displayName: "Winner" });
await new Promise((r) => setTimeout(r, 1200));
a.send({ type: "matchmaking.join", playerCount });
b.send({ type: "matchmaking.join", playerCount });
for (const bot of bots) bot.send({ type: "matchmaking.join", playerCount });

for (let i = 0; i < 40 && !(a.roomId && b.roomId); i++) {
  await new Promise((r) => setTimeout(r, 250));
}
if (!a.roomId) throw new Error("no match found");
console.log("matched room", a.roomId, "leaver seat", a.seat);
// The leaver quits mid-match: they must be a loser.
a.send({ type: "room.leave", roomId: a.roomId });
await new Promise((r) => setTimeout(r, 3500));

const historyDoc = await db
  .collection("users")
  .doc(leaver.uid)
  .collection("matchHistory")
  .doc(a.roomId)
  .get();
console.log(
  "leaver matchHistory:",
  historyDoc.exists ? JSON.stringify(historyDoc.data()) : "MISSING",
);

const winnerDoc = await db
  .collection("users")
  .doc(winner.uid)
  .collection("matchHistory")
  .doc(a.roomId)
  .get();
console.log(
  "winner matchHistory:",
  winnerDoc.exists ? JSON.stringify(winnerDoc.data()) : "MISSING",
);

const result = await db.collection("matchResults").doc(a.roomId).get();
console.log(
  "matchResult:",
  result.exists ? JSON.stringify(result.data()) : "MISSING",
);

for (const [label, account] of [
  ["leaver", leaver],
  ["winner", winner],
]) {
  const snap = await db
    .collection("users")
    .doc(account.uid)
    .collection("matchHistory")
    .get();
  const docs = snap.docs.map((d) => d.data());
  console.log(
    `${label} stats: played=${docs.length} wins=${docs.filter((d) => d.placement === 1).length} losses=${docs.filter((d) => d.placement > 1).length} rows=${JSON.stringify(docs)}`,
  );
}

a.ws.close();
b.ws.close();
process.exit(0);
