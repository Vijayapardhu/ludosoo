/**
 * Sprint 3 — authoritative WebSocket game server.
 * - Secure WebSocket transport (ws over node:http).
 * - Firebase ID token verification server-side → uid only (never trust client uid).
 * - Private rooms only (matchmaking deferred Phase 7).
 * - Engine integration: validate + order actions; sequence + msgId dedup.
 * - Turn timers + auto-play/skip; reconnect grace.
 * - Match events → FCM (failure-isolated).
 * - NOT production; explicit owner approval required for deploy.
 */
import { createServer, type Server } from "node:http";
import { randomUUID } from "node:crypto";
import { WebSocket, WebSocketServer } from "ws";
import { parseServerEnv, type ServerEnv } from "@ludo/config";
import { verifyIdToken, type VerifiedIdentity } from "@ludo/firebase";
import { type MatchState } from "@ludo/game-engine";
import { RoomManager } from "./room.js";
import { recoverRoom } from "./recovery.js";
import { persistResult as persistMatchResult } from "./result.js";
import type {
  ClientHello,
  ClientReconnect,
  CreateRoom,
  Heartbeat,
  JoinRoom,
  LeaveRoom,
  PlayerAction,
  RoomCreated,
  RoomJoined,
  WireEnvelope,
  WireMessage,
} from "./protocol.js";

/** Module-level singletons (single process; durable → Sprint 3.2). */
const roomManager = new RoomManager();
const conns = new Map<WebSocket, AuthedConn>();

/** Message size measurements for network optimization (Sprint 5.3). */
const msgSizeStats = new Map<string, { count: number; totalBytes: number }>();
function recordMsgSize(type: string, bytes: number): void {
  const s = msgSizeStats.get(type) ?? { count: 0, totalBytes: 0 };
  s.count += 1;
  s.totalBytes += bytes;
  msgSizeStats.set(type, s);
}

/** Authenticated client connection. */
interface AuthedConn {
  readonly ws: WebSocket;
  readonly uid: string;
  readonly rooms: Set<string>;
}

/** Envelope parse result. */
type EnvelopeResult =
  | { ok: true; envelope: WireEnvelope<WireMessage> }
  | { ok: false; code: string; message: string };

export function buildServer(env: ServerEnv = parseServerEnv()): Server {
  const http = createServer((req, res) => {
    const url = req.url ?? "/";
    if (req.method === "GET" && (url === "/health" || url === "/healthz")) {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(
        JSON.stringify({
          status: "ok",
          service: "ludo-game-server",
          nodeEnv: env.nodeEnv,
          msgSizeStats: Array.from(msgSizeStats.entries()).map(([k, v]) => ({
            type: k,
            count: v.count,
            avgBytes: Math.round(v.totalBytes / v.count),
            totalBytes: v.totalBytes,
          })),
        }),
      );
      return;
    }
    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "not_found" }));
  });

  const wss = new WebSocketServer({ server: http, path: "/ws" });

  wss.on("connection", (ws) => {
    let conn: AuthedConn | null = null;

    ws.on("message", async (raw: Buffer) => {
      const text = raw.toString("utf8");
      recordMsgSize("client_message", text.length);
      let envelope: EnvelopeResult;
      try {
        const parsed = JSON.parse(text);
        envelope = parseEnvelope(parsed);
      } catch {
        sendError(ws, "invalid_json", "message is not valid JSON");
        return;
      }
      if (!envelope.ok) {
        sendError(ws, envelope.code, envelope.message);
        return;
      }
      const { msgId, payload } = envelope.envelope;

      switch (payload.type) {
        case "client.hello":
          handleHello(payload as ClientHello).then((identity) => {
            if (!identity) {
              sendError(ws, "auth_failed", "invalid Firebase ID token");
              ws.close();
              return;
            }
            conn = { ws, uid: identity.uid, rooms: new Set() };
            conns.set(ws, conn);
            sendWelcome(ws, identity.uid);
          });
          break;

        case "client.reconnect":
          conn = await handleReconnect(
            conn,
            ws,
            payload as ClientReconnect,
            msgId,
          );
          break;

        case "room.create":
          if (!conn) {
            sendError(ws, "not_authenticated", "authenticate first");
            return;
          }
          handleCreateRoom(conn, payload as CreateRoom, msgId);
          break;

        case "room.join":
          if (!conn) {
            sendError(ws, "not_authenticated", "authenticate first");
            return;
          }
          handleJoinRoom(conn, payload as JoinRoom, msgId);
          break;

        case "room.leave":
          if (!conn) {
            sendError(ws, "not_authenticated", "authenticate first");
            return;
          }
          handleLeaveRoom(conn, payload as LeaveRoom, msgId);
          break;

        case "player.action":
          if (!conn) {
            sendError(ws, "not_authenticated", "authenticate first");
            return;
          }
          await handlePlayerAction(conn, payload as PlayerAction, msgId);
          break;

        case "heartbeat":
          if (!conn) {
            sendError(ws, "not_authenticated", "authenticate first");
            return;
          }
          handleHeartbeat(conn, payload as Heartbeat, msgId);
          break;

        default:
          sendError(
            ws,
            "unknown_message",
            `unknown message type: ${(payload as { type: string }).type}`,
          );
      }
    });

    ws.on("close", () => {
      if (conn) {
        // Mark disconnected (grace period allows reconnect);
        // do NOT remove from room yet — auto-skip fires after graceMs.
        roomManager.markDisconnected(conn.uid);
        conns.delete(ws);
      }
    });

    ws.on("error", () => {
      ws.close();
    });
  });

  return http;
}

export function startServer(env: ServerEnv = parseServerEnv()): Server {
  const server = buildServer(env);
  server.listen(env.port, () => {
    console.log(
      JSON.stringify({
        msg: "game-server listening",
        port: env.port,
        nodeEnv: env.nodeEnv,
      }),
    );
  });
  return server;
}

/* ---------- handlers ---------- */

async function handleHello(
  hello: ClientHello,
): Promise<VerifiedIdentity | null> {
  try {
    return await verifyIdToken(hello.idToken);
  } catch {
    return null;
  }
}

async function handleReconnect(
  conn: AuthedConn | null,
  ws: WebSocket,
  reconnect: ClientReconnect,
  msgId: string,
): Promise<AuthedConn | null> {
  let identity: VerifiedIdentity | null;
  try {
    identity = await verifyIdToken(reconnect.idToken);
  } catch {
    sendError(ws, "auth_failed", "invalid Firebase ID token", msgId);
    return conn;
  }
  if (!identity) {
    sendError(ws, "auth_failed", "invalid Firebase ID token", msgId);
    return conn;
  }

  // Replace/update the connection for this uid (new WS after reconnect).
  const newConn: AuthedConn = { ws, uid: identity.uid, rooms: new Set() };
  conns.set(ws, newConn);

  // Rejoin the room (re-send authoritative snapshot + sequence number).
  let result = roomManager.reconnect(reconnect.roomId, identity.uid, (data) =>
    safeSend(ws, data),
  );
  // If room not in memory (server restarted), try snapshot recovery.
  if ("ok" in result && !result.ok && result.error === "room_not_found") {
    const recovered = await recoverRoom(roomManager, reconnect.roomId);
    if ("ok" in recovered && recovered.ok) {
      result = roomManager.reconnect(reconnect.roomId, identity.uid, (data) =>
        safeSend(ws, data),
      );
    }
  }
  if ("ok" in result && !result.ok) {
    sendError(ws, result.error, "reconnect failed", msgId);
    return newConn;
  }
  const created = result as {
    readonly type: "room.state";
    readonly roomId: string;
    readonly state: MatchState;
  };
  newConn.rooms.add(reconnect.roomId);
  safeSend(ws, JSON.stringify(envelope(created, msgId)));
  return newConn;
}

function handleCreateRoom(
  conn: AuthedConn,
  create: CreateRoom,
  msgId: string,
): void {
  const uid = conn.uid;
  const result = roomManager.createRoom({
    rulesetId: create.rulesetId,
    playerCount: create.playerCount,
    creatorUid: uid,
    creatorSend: (data) => safeSend(conn.ws, data),
  });
  if ("ok" in result && !result.ok) {
    sendError(conn.ws, result.error, "create room failed", msgId);
    return;
  }
  // narrowed: result is RoomCreated
  const created = result as RoomCreated;
  conn.rooms.add(created.roomId);
  safeSend(conn.ws, JSON.stringify(envelope(created, msgId)));
  // Also send authoritative room state so client can render lobby + match.
  const roomState = roomManager.getRoomState(created.roomId, uid);
  if (!("state" in roomState)) return;
  safeSend(
    conn.ws,
    JSON.stringify(
      envelope(
        { type: "room.state", roomId: created.roomId, state: roomState.state },
        msgId,
      ),
    ),
  );
}

function handleJoinRoom(conn: AuthedConn, join: JoinRoom, msgId: string): void {
  const uid = conn.uid;
  const result = roomManager.joinRoom(join.roomId, uid, (data) =>
    safeSend(conn.ws, data),
  );
  if ("ok" in result && !result.ok) {
    sendError(conn.ws, result.error, "join room failed", msgId);
    return;
  }
  // narrowed: result is RoomJoined
  const joined = result as RoomJoined;
  conn.rooms.add(join.roomId);
  safeSend(conn.ws, JSON.stringify(envelope(joined, msgId)));
  broadcastRoom(conn, join.roomId, {
    type: "room.state",
    roomId: join.roomId,
    state: joined.state,
  });
}

function handleLeaveRoom(
  conn: AuthedConn,
  leave: LeaveRoom,
  msgId: string,
): void {
  roomManager.leaveRoom(leave.roomId, conn.uid);
  conn.rooms.delete(leave.roomId);
  safeSend(
    conn.ws,
    JSON.stringify(
      envelope({ type: "room.left", roomId: leave.roomId }, msgId),
    ),
  );
}

async function handlePlayerAction(
  conn: AuthedConn,
  action: PlayerAction,
  msgId: string,
): Promise<void> {
  const uid = conn.uid;
  const { result, events } = await roomManager.applyAction(
    action.roomId,
    uid,
    msgId,
    action.action,
  );
  // Send compact action.result (ok/error only, no full state — client reconstructs
  // from match.event deltas). This reduces message size on every action.
  safeSend(
    conn.ws,
    JSON.stringify(
      envelope(
        {
          type: "action.result",
          msgId,
          ok: result.ok,
          ...(result.error ? { error: result.error } : {}),
        },
        msgId,
      ),
    ),
  );
  // Broadcast match events to all room members (each contains incremental delta).
  for (const ev of events) {
    broadcastRoom(conn, action.roomId, ev);
  }
  // Persist match result on completion (idempotent, server-authoritative).
  if (result.ok && result.state && result.state.status === "COMPLETED") {
    try {
      const persisted = await persistMatchResult(action.roomId, result.state);
      // Broadcast match.persisted event.
      broadcastRoom(conn, action.roomId, {
        type: "match.event",
        roomId: action.roomId,
        event: {
          kind: "match.persisted",
          written: persisted.written,
          idempotencyKey: persisted.idempotencyKey,
        },
      });
    } catch (err) {
      console.error(
        JSON.stringify({
          msg: "match_result_persist_failed",
          roomId: action.roomId,
          err: (err as Error).message,
        }),
      );
    }
  }
  // No full room.state broadcast on every action — only on create/join/reconnect.
}

function handleHeartbeat(
  conn: AuthedConn,
  _hb: Heartbeat,
  msgId: string,
): void {
  safeSend(
    conn.ws,
    JSON.stringify(envelope({ type: "heartbeat.ack", ts: Date.now() }, msgId)),
  );
}

/* ---------- helpers ---------- */

function parseEnvelope(parsed: unknown): EnvelopeResult {
  if (!parsed || typeof parsed !== "object") {
    return {
      ok: false,
      code: "invalid_envelope",
      message: "envelope must be an object",
    };
  }
  const obj = parsed as Record<string, unknown>;
  if (obj.v !== "ludo-ws/1") {
    return {
      ok: false,
      code: "bad_version",
      message: "unsupported wire protocol version",
    };
  }
  if (typeof obj.msgId !== "string" || obj.msgId.length === 0) {
    return { ok: false, code: "missing_msg_id", message: "msgId required" };
  }
  if (typeof obj.ts !== "number") {
    return { ok: false, code: "missing_ts", message: "ts required" };
  }
  if (!obj.payload || typeof obj.payload !== "object") {
    return { ok: false, code: "missing_payload", message: "payload required" };
  }
  return { ok: true, envelope: obj as unknown as WireEnvelope<WireMessage> };
}

function sendWelcome(ws: WebSocket, uid: string): void {
  safeSend(
    ws,
    JSON.stringify(
      envelope({ type: "server.welcome", uid, serverTime: Date.now() }),
    ),
  );
}

function sendError(
  ws: WebSocket,
  code: string,
  message: string,
  msgId?: string,
): void {
  safeSend(
    ws,
    JSON.stringify(envelope({ type: "server.error", code, message }, msgId)),
  );
}

function safeSend(ws: WebSocket, data: string): void {
  if (ws.readyState === WebSocket.OPEN) {
    try {
      ws.send(data);
      // Track outgoing message size per type (Sprint 5.3 network optimization).
      try {
        const parsed = JSON.parse(data);
        const pType = parsed.payload?.type ?? "unknown";
        recordMsgSize(`server:${pType}`, data.length);
      } catch {
        // ignore parse errors in tracking
      }
    } catch {
      // send failure isolated; never blocks.
    }
  }
}

function envelope<T extends WireMessage>(
  payload: T,
  echoMsgId?: string,
): WireEnvelope<T> {
  return {
    v: "ludo-ws/1",
    msgId: echoMsgId ?? randomUUID(),
    ts: Date.now(),
    payload,
  } as WireEnvelope<T>;
}

function broadcastRoom(
  conn: AuthedConn,
  roomId: string,
  payload: WireMessage,
): void {
  for (const [ws, c] of conns) {
    if (c.uid !== conn.uid && c.rooms.has(roomId)) {
      safeSend(ws, JSON.stringify(envelope(payload)));
    }
  }
}
