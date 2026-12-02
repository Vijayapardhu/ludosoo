/**
 * Local E2E harness: a second real player for the public quick-match queue.
 * Signs in anonymously (same Firebase project as the device), then joins the
 * queue as a distinct seat so a 2-player table can start.
 *
 * Usage: node tmp-online-peer.mjs [playerCount] [--roll]
 */
import { readFileSync } from "node:fs";
import WebSocket from "ws";

const project = JSON.parse(readFileSync("apps/mobile/google-services.json", "utf8"));
const apiKey = project.client[0].api_key[0].current_key;
const playerCount = Number(process.argv[2] ?? 2);
const shouldRoll = process.argv.includes("--roll");
const url = process.env.WS_URL ?? "ws://127.0.0.1:3000/ws";

const signUp = await fetch(
  `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`,
  {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ returnSecureToken: true }),
  },
);
if (!signUp.ok) {
  console.error("anon sign-up failed", signUp.status, await signUp.text());
  process.exit(1);
}
const { idToken, localId } = await signUp.json();
console.log("peer uid", localId);

const ws = new WebSocket(url);
const send = (payload) =>
  ws.send(JSON.stringify({ v: "ludo-ws/1", msgId: `m_${Date.now()}`, ts: Date.now(), payload }));

let seat = null;
let roomId = null;
let rolled = false;

ws.on("open", () => {
  console.log("open");
  send({ type: "client.hello", idToken });
});

ws.on("message", (raw) => {
  const envelope = JSON.parse(String(raw));
  const p = envelope.payload ?? envelope;
  switch (p.type) {
    case "server.welcome":
      console.log("welcome uid", p.uid);
      send({ type: "matchmaking.join", playerCount });
      break;
    case "matchmaking.waiting":
      console.log("waiting", p.queuedPlayers, "of", p.playerCount);
      break;
    case "matchmaking.found": {
      seat = p.seat;
      roomId = p.roomId;
      const players = p.state.players.map((pl) => `${pl.seat}:${String(pl.id).slice(0, 6)}`);
      console.log("FOUND room", roomId, "seat", seat, "turn", p.state.turn.seat, p.state.turn.phase);
      console.log("players", players.join(" "), "status", p.state.status, "seq", p.state.matchSequence);
      if (shouldRoll && p.state.turn.seat === seat && p.state.turn.phase === "ROLL" && !rolled) {
        rolled = true;
        send({
          type: "player.action",
          roomId,
          action: { type: "ROLL", seat, seq: p.state.matchSequence },
        });
      }
      break;
    }
    case "room.state":
      console.log(
        "state",
        "seq",
        p.state.matchSequence,
        "turn",
        p.state.turn.seat,
        p.state.turn.phase,
        "roll",
        p.state.turn.roll,
      );
      break;
    case "action.result":
      console.log("action.result ok", p.ok, p.error?.code ?? "", p.state ? `seq ${p.state.matchSequence}` : "");
      break;
    case "match.event":
      console.log("event", JSON.stringify(p.event));
      break;
    case "server.error":
      console.log("server.error", p.code, p.message);
      break;
    default:
      console.log("msg", p.type);
  }
});

ws.on("close", () => console.log("closed"));

setTimeout(() => {
  console.log("done");
  process.exit(0);
}, Number(process.env.PEER_TIMEOUT_MS ?? 120000));