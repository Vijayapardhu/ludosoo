/**
 * Charlie peer that opens a room, invites Pardhu, then stays connected so the
 * invite can be joined from the device while the room is still live.
 *
 *   node tmp/invite-live.mjs <friendUid> [seconds]
 */
const API_KEY = "AIzaSyBRUWuw3T37MTFN0DUJBg8oSqIW45Oez04";
const SERVER = "ws://127.0.0.1:3000/ws";
const friendUid = process.argv[2];
const seconds = Number(process.argv[3] ?? 150);
if (!friendUid) throw new Error("usage: node tmp/invite-live.mjs <friendUid>");

import WebSocket from "ws";

async function signIn() {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "e2e-charlie@example.com",
        password: "e2e-password-123",
        returnSecureToken: true,
      }),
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
    JSON.stringify({
      v: "ludo-ws/1",
      msgId: `charlie-live-${++seq}`,
      ts: Date.now(),
      payload,
    }),
  );

let roomId = "";
let invited = false;
ws.on("message", (raw) => {
  const env = JSON.parse(raw.toString());
  const msg = env.payload ?? env;
  if (msg.type === "room.created" || msg.type === "room.joined") {
    roomId = msg.roomId ?? msg.code ?? roomId;
  }
  if (msg.type === "server.welcome" && !invited) {
    invited = true;
    setTimeout(
      () => send({ type: "room.create", rulesetId: "classic-v1", playerCount: 2 }),
      300,
    );
    setTimeout(() => {
      console.log(`ROOM ${roomId}`);
      send({
        type: "friend.invite",
        uid: friendUid,
        roomId,
        rulesetId: "classic-v1",
        playerCount: 2,
      });
    }, 3500);
  }
  if (msg.type === "room.state") {
    console.log(
      `ROOM ${msg.roomId} seats=${msg.state.players.length} status=${msg.state.status}`,
    );
  }
  if (msg.type === "friend.result" && msg.action === "invite") {
    console.log("INVITE", JSON.stringify(msg));
  }
});

send({ type: "client.hello", idToken, displayName: "Charlie" });
console.log(`Charlie online (uid ${uid}), inviting ${friendUid}`);
setTimeout(() => {
  console.log("peer exiting");
  ws.close();
  process.exit(0);
}, seconds * 1000);
