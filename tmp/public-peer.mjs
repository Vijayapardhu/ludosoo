/**
 * Public-server peer: signs in (or creates) a player and joins the quick-match queue.
 *
 *   node tmp/public-peer.mjs <email> <name> <playerCount> [autoplay]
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
const SERVER = process.env.LUDO_WS ?? "wss://129-225-71-179.sslip.io/ws";
const EMAIL = process.argv[2] ?? "e2e-charlie@example.com";
const NAME = process.argv[3] ?? "Charlie";
const playerCount = Number(process.argv[4]) || 2;
const autoplay = (process.argv[5] ?? "auto") === "auto";

const app = admin.initializeApp(
  { credential: admin.cert(JSON.parse(readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, "utf8"))) },
  `peer-${NAME}`,
);

let body = await (
  await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: EMAIL, password: "e2e-password-123", returnSecureToken: true }),
  })
).json();

if (!body.idToken) {
  const user = await auth.getAuth(app).createUser({
    email: EMAIL,
    password: "e2e-password-123",
    displayName: NAME,
  });
  const custom = await auth.getAuth(app).createCustomToken(user.uid);
  body = await (
    await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${API_KEY}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: custom, returnSecureToken: true }),
    })
  ).json();
}
if (!body.idToken) throw new Error("sign-in failed");

const ws = new WebSocket(SERVER);
await new Promise((resolve, reject) => {
  ws.on("open", resolve);
  ws.on("error", reject);
});

let seq = 0;
const send = (payload) =>
  ws.send(JSON.stringify({ v: "ludo-ws/1", msgId: `${NAME}-${++seq}`, ts: Date.now(), payload }));

ws.on("message", (raw) => {
  const env = JSON.parse(raw.toString());
  const msg = env.payload ?? env;
  const brief = { ...msg };
  if (brief.state) brief.state = `<MatchState seat=${brief.seat} turn=${brief.state.turn} seq=${brief.state.matchSequence}>`;
  console.log(`[${NAME}] <=`, JSON.stringify(brief));
  if (autoplay && brief.type === "room.state" && brief.state?.turn === brief.seat) {
    const moves = brief.state.moves ?? [];
    const my = moves.find((m) => m.seat === brief.seat);
    setTimeout(() => {
      if (!brief.state.rolled) send({ type: "game.roll", matchSequence: brief.state.matchSequence, seat: brief.seat });
      else if (my) send({ type: "game.move", tokenIndex: my.tokenIndex, matchSequence: brief.state.matchSequence, seat: brief.seat });
    }, 600);
  }
});

send({ type: "client.hello", idToken: body.idToken, displayName: NAME });
setTimeout(() => send({ type: "matchmaking.join", playerCount }), 1200);
console.log(`[${NAME}] uid=${body.localId} queued for ${playerCount} on ${SERVER}`);
setTimeout(() => {
  console.log(`[${NAME}] exit`);
  ws.close();
  process.exit(0);
}, 120000);