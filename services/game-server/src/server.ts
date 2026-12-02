/**
 * Sprint 3 — authoritative WebSocket game server.
 * - Secure WebSocket transport (ws over node:http).
 * - Firebase ID token verification server-side → uid only (never trust client uid).
 * - Private code rooms + exact-size public quick-match queues.
 * - Engine integration: validate + order actions; sequence + msgId dedup.
 * - Turn timers + auto-play/skip; reconnect grace.
 * - Match events → FCM (failure-isolated).
 * - NOT production; explicit owner approval required for deploy.
 */
import { createServer, type Server } from "node:http";
import { randomUUID } from "node:crypto";
import { WebSocket, WebSocketServer } from "ws";
import { parseServerEnv, type ServerEnv } from "@ludo/config";
import {
  ensureFriendCode,
  ensureUserProfile,
  updateUserProfile,
  verifyIdToken,
  type VerifiedIdentity,
} from "@ludo/firebase";
import { finalStandings, type MatchState } from "@ludo/game-engine";
import { RoomManager } from "./room.js";
import { Matchmaker } from "./matchmaking.js";
import { recoverRoom } from "./recovery.js";
import {
  persistResult as persistMatchResult,
  recordForfeitLoss,
} from "./result.js";
import { displayNameFor, FriendsService } from "./friends-service.js";
import { notifyUser, registerPushToken } from "./push-service.js";
import { getPlayerStats } from "./stats-service.js";
import { getLatestUpdate } from "./app-config.js";
import type {
  ClientHello,
  ClientReconnect,
  CreateRoom,
  FriendAdd,
  FriendInvite,
  FriendPresenceStatus,
  FriendRemove,
  FriendRespond,
  Heartbeat,
  JoinRoom,
  LeaveRoom,
  MatchmakingCancel,
  MatchmakingJoin,
  PushRegister,
  PlayerAction,
  RoomCreated,
  RoomJoined,
  RoomPlayer,
  WireEnvelope,
  WireMessage,
} from "./protocol.js";

/** Module-level singletons (single process; durable → Sprint 3.2). */
const roomManager = new RoomManager();
const matchmaker = new Matchmaker(roomManager);
const conns = new Map<WebSocket, AuthedConn>();

/** Message size measurements for network optimization (Sprint 5.3). */
const msgSizeStats = new Map<string, { count: number; totalBytes: number }>();
function recordMsgSize(type: string, bytes: number): void {
  const s = msgSizeStats.get(type) ?? { count: 0, totalBytes: 0 };
  s.count += 1;
  s.totalBytes += bytes;
  msgSizeStats.set(type, s);
}

/**
 * Best-effort device pushes once a match is finished and persisted. Only
 * called when the result was newly written, so a repeated completion never
 * spams the players.
 */
function notifyMatchFinished(roomId: string, state: MatchState): void {
  const standings = finalStandings(state);
  const players = roomManager.players(roomId);
  for (const player of state.players) {
    const place = standings.indexOf(player.seat) + 1;
    if (place <= 0) continue;
    const name =
      players.find((p) => p.seat === player.seat)?.displayName ?? "Player";
    void notifyUser(player.id, {
      title: place === 1 ? "You won the match" : `${name} finished #${place}`,
      body:
        place === 1
          ? "First place - the trophy is yours."
          : `Final table of ${String(standings.length)}. Open LudoSoo for the standings.`,
      data: {
        kind: "match_result",
        roomId,
        placement: String(place),
        players: String(standings.length),
      },
    });
  }
}

/** Authenticated client connection. */
interface AuthedConn {
  readonly ws: WebSocket;
  readonly uid: string;
  /** Display name sent with hello; used for seat labels. Never authoritative. */
  readonly displayName: string;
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
    if (req.method === "GET" && url === "/version") {
      // Public: which Android build is current (used by the landing page).
      void getLatestUpdate()
        .then((latest) => {
          res.writeHead(200, { "content-type": "application/json" });
          res.end(JSON.stringify({ latest }));
        })
        .catch(() => {
          res.writeHead(200, { "content-type": "application/json" });
          res.end(JSON.stringify({ latest: null }));
        });
      return;
    }
    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "not_found" }));
  });

  const wss = new WebSocketServer({ server: http, path: "/ws" });

  const friends = new FriendsService({
    send: (uid, payload) => sendToUid(uid, payload),
    presence: (uid) => presenceOf(uid),
    room: (roomId, uid) => {
      const result = roomManager.getRoomState(roomId, uid);
      return "state" in result ? { state: result.state } : null;
    },
    name: displayNameFor,
  });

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
          handleHello(payload as ClientHello).then(async (identity) => {
            if (!identity) {
              sendError(ws, "auth_failed", "invalid Firebase ID token");
              ws.close();
              return;
            }
            conn = {
              ws,
              uid: identity.uid,
              displayName: cleanName((payload as ClientHello).displayName),
              rooms: new Set(),
            };
            conns.set(ws, conn);
            sendWelcome(ws, identity.uid);
            await bootstrapProfile(identity.uid, payload as ClientHello);
            void friends.pushToFriends(identity.uid);
            // Tell the device which build is current; it shows the update dialog
            // when versionCode is newer than the installed APK.
            void getLatestUpdate().then((latest) => {
              reply(ws, { type: "app.update.state", latest }, msgId);
            });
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

        case "matchmaking.join":
          if (!conn) {
            sendError(ws, "not_authenticated", "authenticate first");
            return;
          }
          handleMatchmakingJoin(conn, payload as MatchmakingJoin, msgId);
          break;

        case "matchmaking.cancel":
          if (!conn) {
            sendError(ws, "not_authenticated", "authenticate first");
            return;
          }
          handleMatchmakingCancel(conn, payload as MatchmakingCancel, msgId);
          break;

        case "room.leave":
          if (!conn) {
            sendError(ws, "not_authenticated", "authenticate first");
            return;
          }
          await handleLeaveRoom(conn, payload as LeaveRoom, msgId);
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

        case "profile.stats.request":
          if (!conn) {
            sendError(ws, "not_authenticated", "authenticate first");
            return;
          }
          void getPlayerStats(conn.uid).then((stats) => {
            reply(ws, { type: "profile.stats", ...stats }, msgId);
          });
          break;

        case "app.update.check":
          void getLatestUpdate().then((latest) => {
            reply(ws, { type: "app.update.state", latest }, msgId);
          });
          break;

        case "push.register":
          if (!conn) {
            sendError(ws, "not_authenticated", "authenticate first");
            return;
          }
          registerPushToken(conn.uid, (payload as PushRegister).token);
          console.log(
            JSON.stringify({
              msg: "push_registered",
              uid: conn.uid,
              token: (payload as PushRegister).token.slice(0, 8) + "...",
            }),
          );
          break;

        case "friend.sync": {
          if (!conn) {
            sendError(ws, "not_authenticated", "authenticate first");
            return;
          }
          const uid = conn.uid;
          void friends
            .sync(uid)
            .then((result) => reply(ws, result, msgId))
            .catch(() =>
              sendError(ws, "friend_failed", "friend sync failed", msgId),
            );
          break;
        }

        case "friend.request": {
          if (!conn) {
            sendError(ws, "not_authenticated", "authenticate first");
            return;
          }
          const add = payload as FriendAdd;
          const uid = conn.uid;
          void friends
            .request(uid, add.code)
            .then((result) => reply(ws, result, msgId))
            .catch(() =>
              sendError(ws, "friend_failed", "friend request failed", msgId),
            );
          break;
        }

        case "friend.respond": {
          if (!conn) {
            sendError(ws, "not_authenticated", "authenticate first");
            return;
          }
          const respond = payload as FriendRespond;
          const uid = conn.uid;
          void friends
            .respond(uid, respond.requestId, respond.accept)
            .then((result) => reply(ws, result, msgId))
            .catch(() =>
              sendError(ws, "friend_failed", "friend response failed", msgId),
            );
          break;
        }

        case "friend.remove": {
          if (!conn) {
            sendError(ws, "not_authenticated", "authenticate first");
            return;
          }
          const remove = payload as FriendRemove;
          const uid = conn.uid;
          void friends
            .remove(uid, remove.uid)
            .then((result) => reply(ws, result, msgId))
            .catch(() =>
              sendError(ws, "friend_failed", "friend removal failed", msgId),
            );
          break;
        }

        case "friend.invite": {
          if (!conn) {
            sendError(ws, "not_authenticated", "authenticate first");
            return;
          }
          const invite = payload as FriendInvite;
          const uid = conn.uid;
          void friends
            .invite(uid, invite.uid, invite.roomId ?? "")
            .then((result) => reply(ws, result, msgId))
            .catch(() =>
              sendError(ws, "friend_failed", "friend invite failed", msgId),
            );
          break;
        }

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
        const uid = conn.uid;
        const cancelled = matchmaker.cancel(uid);
        sendQueueUpdates(cancelled.updates);
        // Mark disconnected (grace period allows reconnect);
        // do NOT remove from room yet — auto-skip fires after graceMs.
        roomManager.markDisconnected(uid);
        conns.delete(ws);
        // Friends see presence drop as soon as the last socket closes.
        if (presenceOf(uid) === "offline") void friends.pushToFriends(uid);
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
  const newConn: AuthedConn = {
    ws,
    uid: identity.uid,
    displayName: cleanName(reconnect.displayName),
    rooms: new Set(),
  };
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
    readonly players: RoomPlayer[];
  };
  newConn.rooms.add(reconnect.roomId);
  safeSend(ws, JSON.stringify(envelope(created, msgId)));
  return newConn;
}

/** Seat label: trimmed, length-capped, never empty. Display only. */
function cleanName(raw: string | undefined): string {
  const name = (raw ?? "").trim().replace(/\s+/g, " ").slice(0, 24);
  return name.length > 0 ? name : "Player";
}

function handleCreateRoom(
  conn: AuthedConn,
  create: CreateRoom,
  msgId: string,
): void {
  const uid = conn.uid;
  if (matchmaker.isQueued(uid) || roomManager.hasMember(uid)) {
    sendError(
      conn.ws,
      "already_in_online_session",
      "leave the current online session first",
      msgId,
    );
    return;
  }
  const result = roomManager.createRoom({
    rulesetId: create.rulesetId,
    playerCount: create.playerCount,
    creatorUid: uid,
    creatorName: conn.displayName,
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
  safeSend(conn.ws, JSON.stringify(envelope(roomState, msgId)));
}

function handleJoinRoom(conn: AuthedConn, join: JoinRoom, msgId: string): void {
  const uid = conn.uid;
  if (matchmaker.isQueued(uid) || roomManager.hasMember(uid)) {
    sendError(
      conn.ws,
      "already_in_online_session",
      "leave the current online session first",
      msgId,
    );
    return;
  }
  const result = roomManager.joinRoom(
    join.roomId,
    uid,
    (data) => safeSend(conn.ws, data),
    conn.displayName,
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
    players: joined.players,
  });
}

function handleMatchmakingJoin(
  conn: AuthedConn,
  join: MatchmakingJoin,
  msgId: string,
): void {
  const uid = conn.uid;
  if (roomManager.hasMember(uid) || matchmaker.isQueued(uid)) {
    sendError(
      conn.ws,
      "already_in_online_session",
      "leave the current online session first",
      msgId,
    );
    return;
  }

  const result = matchmaker.join({
    uid,
    displayName: conn.displayName,
    playerCount: join.playerCount,
    send: (data) => safeSend(conn.ws, data),
  });
  if (result.kind === "error") {
    sendError(conn.ws, result.code, "could not join quick-match queue", msgId);
    return;
  }
  if (result.kind === "waiting") {
    for (const update of result.updates) {
      update.entry.send(
        JSON.stringify(
          envelope(
            {
              type: "matchmaking.waiting",
              playerCount: update.entry.playerCount,
              queuedPlayers: update.queuedPlayers,
              playersNeeded: update.playersNeeded,
            },
            update.entry.uid === uid ? msgId : undefined,
          ),
        ),
      );
    }
    return;
  }

  for (const player of result.players) {
    for (const activeConn of conns.values()) {
      if (activeConn.uid === player.uid) activeConn.rooms.add(result.roomId);
    }
    player.send(
      JSON.stringify(
        envelope(
          {
            type: "matchmaking.found",
            roomId: result.roomId,
            seat: player.seat,
            state: player.state,
            players: player.players,
          },
          player.uid === uid ? msgId : undefined,
        ),
      ),
    );
  }
}

function handleMatchmakingCancel(
  conn: AuthedConn,
  _cancel: MatchmakingCancel,
  msgId: string,
): void {
  const result = matchmaker.cancel(conn.uid);
  if (!result.cancelled) {
    sendError(conn.ws, "not_queued", "no active quick-match search", msgId);
    return;
  }
  for (const update of result.updates) {
    update.entry.send(
      JSON.stringify(
        envelope({
          type: "matchmaking.waiting",
          playerCount: update.entry.playerCount,
          queuedPlayers: update.queuedPlayers,
          playersNeeded: update.playersNeeded,
        }),
      ),
    );
  }
  safeSend(
    conn.ws,
    JSON.stringify(envelope({ type: "matchmaking.cancelled" }, msgId)),
  );
}

function sendQueueUpdates(
  updates: ReturnType<Matchmaker["cancel"]>["updates"],
): void {
  for (const update of updates) {
    update.entry.send(
      JSON.stringify(
        envelope({
          type: "matchmaking.waiting",
          playerCount: update.entry.playerCount,
          queuedPlayers: update.queuedPlayers,
          playersNeeded: update.playersNeeded,
        }),
      ),
    );
  }
}

async function handleLeaveRoom(
  conn: AuthedConn,
  leave: LeaveRoom,
  msgId: string,
): Promise<void> {
  const result = roomManager.leaveRoom(leave.roomId, conn.uid);
  if (!result) {
    sendError(conn.ws, "not_in_room", "room leave failed", msgId);
    return;
  }
  conn.rooms.delete(leave.roomId);
  for (const event of result.events) broadcastRoom(conn, leave.roomId, event);
  broadcastRoom(conn, leave.roomId, {
    type: "room.state",
    roomId: leave.roomId,
    state: result.state,
    players: roomManager.players(leave.roomId),
  });
  safeSend(
    conn.ws,
    JSON.stringify(
      envelope({ type: "room.left", roomId: leave.roomId }, msgId),
    ),
  );
  // A leaver is a loser: record the loss right away so their profile updates
  // even when the remaining players keep playing.
  const leaver = result.state.players.find((p) => p.seat === result.seat);
  if (leaver?.forfeited) {
    try {
      await recordForfeitLoss(leave.roomId, result.state, result.seat);
    } catch (err) {
      console.error(
        JSON.stringify({
          msg: "match_forfeit_history_failed",
          roomId: leave.roomId,
          err: (err as Error).message,
        }),
      );
    }
  }
  if (result.state.status === "COMPLETED") {
    try {
      const persisted = await persistMatchResult(leave.roomId, result.state);
      if (persisted.written) notifyMatchFinished(leave.roomId, result.state);
      broadcastRoom(conn, leave.roomId, {
        type: "match.event",
        roomId: leave.roomId,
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
          roomId: leave.roomId,
          err: (err as Error).message,
        }),
      );
    }
  }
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
  // The acting client receives the validated authoritative snapshot with its
  // result; other room members receive the same snapshot below.
  safeSend(
    conn.ws,
    JSON.stringify(
      envelope(
        {
          type: "action.result",
          msgId,
          ok: result.ok,
          ...(result.error ? { error: result.error } : {}),
          ...(result.ok && result.state ? { state: result.state } : {}),
        },
        msgId,
      ),
    ),
  );
  // Preserve event deltas for sound/animation effects, then sync authoritative
  // state so every client renders exactly what the engine accepted.
  for (const ev of events) {
    broadcastRoom(conn, action.roomId, ev);
  }
  if (result.ok && result.state) {
    broadcastRoom(conn, action.roomId, {
      type: "room.state",
      roomId: action.roomId,
      state: result.state,
      players: roomManager.players(action.roomId),
    });
  }
  // Persist match result on completion (idempotent, server-authoritative).
  if (result.ok && result.state && result.state.status === "COMPLETED") {
    try {
      const persisted = await persistMatchResult(action.roomId, result.state);
      if (persisted.written) notifyMatchFinished(action.roomId, result.state);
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

/** Reply to the requesting socket with a protocol payload. */
function reply(ws: WebSocket, payload: WireMessage, msgId: string): void {
  safeSend(ws, JSON.stringify(envelope(payload, msgId)));
}

/** Deliver a message to every live socket belonging to `uid`. */
function sendToUid(uid: string, payload: WireMessage): boolean {
  let delivered = false;
  for (const [ws, c] of conns) {
    if (c.uid === uid) {
      safeSend(ws, JSON.stringify(envelope(payload)));
      delivered = true;
    }
  }
  return delivered;
}

/** Live presence from the connection table: playing wins over online. */
function presenceOf(uid: string): FriendPresenceStatus {
  let online = false;
  for (const c of conns.values()) {
    if (c.uid !== uid) continue;
    if (c.rooms.size > 0) return "playing";
    online = true;
  }
  return online ? "online" : "offline";
}

/**
 * Create/refresh the public profile + friend code on connect. Failure is
 * isolated: a Firestore hiccup must never block gameplay.
 */
async function bootstrapProfile(
  uid: string,
  hello: ClientHello,
): Promise<void> {
  try {
    const displayName = hello.displayName?.trim();
    const name = displayName && displayName.length > 0 ? displayName : "Player";
    await ensureUserProfile(uid, {
      displayName: name,
      avatarId: hello.avatarId ?? null,
    });
    // A later hello carries the name the player picked after onboarding.
    if (displayName && displayName.length > 0) {
      await updateUserProfile(uid, {
        displayName,
        ...(hello.avatarId ? { avatarId: hello.avatarId } : {}),
      });
    }
    await ensureFriendCode(uid);
  } catch (err) {
    console.error(
      JSON.stringify({
        msg: "profile_bootstrap_failed",
        uid,
        err: (err as Error).message,
      }),
    );
  }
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
