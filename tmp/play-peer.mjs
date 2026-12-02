/**
 * Peer that joins quick match and actually plays its turns, to check the
 * device's board animation / names for a remote opponent.
 *
 *   node tmp/play-peer.mjs 2
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { WebSocket } from "ws";

const require = createRequire(import.meta.url);
const admin = require("firebase-admin/app");
const auth = require("firebase-admin/auth");
const engine = await import(
  "../packages/game-engine/dist/index.js"
);

process.env.GOOGLE_APPLICATION_CREDENTIALS ||=
  "C:\\Users\\PARDHU\\Downloads\\ludo-game-dev-9f3k-firebase-adminsdk-fbsvc-ac88169a1a.json";
process.env.FIREBASE_PROJECT_ID ||= "ludo-game-dev-9f3k";

const API_KEY = "AIzaSyBRUWuw3T37MTFN0DUJBg8oSqIW45Oez04";
const SERVER = "ws://127.0.0.1:3000/ws";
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
if (!body.idToken) throw new Error("sign-in failed");

const ws = new WebSocket(SERVER);
await new Promise((resolve, reject) => {
  ws.on("open", resolve);
  ws.on("error", reject);
});

let seq = 0;
let mySeat = null;
let roomId = null;
const send = (payload) =>
  ws.send(
    JSON.stringify({ v: "ludo-ws/1", msgId: `cp-${++seq}`, ts: Date.now(), payload }),
  );

const log = (...args) => console.log(new Date().toISOString(), ...args);

function act(state) {
  if (!state || state.status !== "IN_PROGRESS") return;
  if (state.turn.seat !== mySeat) return;
  if (state.turn.roll === null || state.turn.roll === undefined) {
    const s = state.matchSequence;
    log("roll at seq", s);
    send({
      type: "player.action",
      roomId,
      action: { type: "ROLL", seat: mySeat, seq: s },
    });
    return;
  }
  const moves = engine.legalMoves(state, mySeat, state.turn.roll);
  log("roll", state.turn.roll, "legal", JSON.stringify(moves));
  if (moves.length === 0) {
    send({
      type: "player.action",
      roomId,
      action: { type: "SKIP", seat: mySeat, reason: "NO_LEGAL_MOVE", seq: state.matchSequence },
    });
    return;
  }
  send({
    type: "player.action",
    roomId,
    action: {
      type: "MOVE",
      seat: mySeat,
      tokenId: moves[0],
      roll: state.turn.roll,
      seq: state.matchSequence,
    },
  });
}

ws.on("message", (raw) => {
  const env = JSON.parse(raw.toString());
  const msg = env.payload ?? env;
  if (msg.type === "server.welcome") return log("welcome");
  if (msg.type === "matchmaking.found") {
    mySeat = msg.seat;
    roomId = msg.roomId;
    log("found room", roomId, "seat", mySeat);
    setTimeout(() => act(msg.state), 400);
    return;
  }
  if (msg.type === "room.state") {
    log("room.state seq", msg.state?.matchSequence, "turn", msg.state?.turn);
    setTimeout(() => act(msg.state), 400);
    return;
  }
  if (msg.type === "action.result") {
    log("action.result ok", msg.ok, msg.error?.code ?? "", "seq", msg.state?.matchSequence);
    if (msg.ok && msg.state) setTimeout(() => act(msg.state), 400);
    return;
  }
  if (msg.type === "match.event") {
    log("event", JSON.stringify(msg.event));
    return;
  }
  log("other", JSON.stringify(msg).slice(0, 300));
});

send({ type: "client.hello", idToken: body.idToken, displayName: "Charlie" });
setTimeout(() => send({ type: "matchmaking.join", playerCount }), 1200);
log(`Charlie queued for ${playerCount} players`);
setTimeout(() => {
  log("peer exiting");
  ws.close();
  process.exit(0);
}, 240000);