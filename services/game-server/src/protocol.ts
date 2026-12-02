/**
 * Sprint 3 — wire protocol for the authoritative WebSocket game server.
 * Strict types; versioned; Firebase NOT live gameplay transport — WS is live transport.
 * Client→Server actions are validated + ordered server-side; never trusted.
 */
import type { EngineAction } from "@ludo/game-engine";

export const WIRE_PROTOCOL_VERSION = "ludo-ws/1" as const;

/** Envelope every WS message uses. */
export interface WireEnvelope<T extends WireMessage = WireMessage> {
  readonly v: typeof WIRE_PROTOCOL_VERSION;
  readonly msgId: string; // client-generated idempotency key (Sprint 3 dedup)
  readonly ts: number; // client ms epoch
  readonly payload: T;
}

export type WireMessage =
  | ClientHello
  | ClientReconnect
  | ServerWelcome
  | ServerReconnect
  | ServerError
  | CreateRoom
  | RoomCreated
  | MatchmakingJoin
  | MatchmakingCancel
  | MatchmakingWaiting
  | MatchmakingFound
  | MatchmakingCancelled
  | JoinRoom
  | RoomJoined
  | LeaveRoom
  | RoomLeft
  | RoomState
  | PlayerAction
  | ActionResult
  | MatchEvent
  | Heartbeat
  | HeartbeatAck
  | FriendSync
  | FriendSnapshot
  | FriendAdd
  | FriendRespond
  | FriendRemove
  | FriendInvite
  | FriendResult
  | FriendInvited
  | ProfileStatsRequest
  | ProfileStats
  | AppUpdateCheck
  | AppUpdateState
  | AppUpdateAvailable
  | PushRegister;

/* ---------- connection ---------- */
export interface ClientHello {
  readonly type: "client.hello";
  readonly idToken: string; // Firebase ID token (verified → uid)
  /** Optional public profile fields; the server bootstraps the profile row. */
  readonly displayName?: string;
  readonly avatarId?: string | null;
}

export interface ServerWelcome {
  readonly type: "server.welcome";
  readonly uid: string; // verified Firebase UID
  readonly serverTime: number;
}

export interface ClientReconnect {
  readonly type: "client.reconnect";
  readonly idToken: string; // Firebase ID token (verified → uid)
  readonly roomId: string; // room to rejoin
  readonly displayName?: string; // seat label (display only, never authority)
}

export interface ServerReconnect {
  readonly type: "server.reconnect";
  readonly uid: string;
  readonly roomId: string;
  readonly seat: number;
  readonly state: import("@ludo/game-engine").MatchState; // authoritative snapshot
  readonly serverTime: number;
}

/* ---------- rooms ---------- */
export interface CreateRoom {
  readonly type: "room.create";
  readonly rulesetId:
    "classic-v1" | "extended-5p-on-6p" | "extended-6p-v1" | "extended-8p-v1";
  readonly playerCount: number;
}

export interface MatchmakingJoin {
  readonly type: "matchmaking.join";
  readonly playerCount: 2 | 4 | 5 | 6;
}

export interface MatchmakingCancel {
  readonly type: "matchmaking.cancel";
}

export interface MatchmakingWaiting {
  readonly type: "matchmaking.waiting";
  readonly playerCount: 2 | 4 | 5 | 6;
  readonly queuedPlayers: number;
  readonly playersNeeded: number;
}

export interface MatchmakingFound {
  readonly type: "matchmaking.found";
  readonly roomId: string;
  readonly seat: number;
  readonly state: import("@ludo/game-engine").MatchState;
  readonly players: readonly RoomPlayer[];
}

export interface MatchmakingCancelled {
  readonly type: "matchmaking.cancelled";
}

export interface RoomCreated {
  readonly type: "room.created";
  readonly roomId: string;
  readonly seat: number;
}

export interface JoinRoom {
  readonly type: "room.join";
  readonly roomId: string;
}

export interface RoomJoined {
  readonly type: "room.joined";
  readonly roomId: string;
  readonly seat: number;
  readonly state: import("@ludo/game-engine").MatchState;
  /** Seat occupants (display names) for labels — never uids. */
  readonly players: readonly RoomPlayer[];
}

/** One occupied/known seat in a room. Names are profile display names. */
export interface RoomPlayer {
  readonly seat: number;
  readonly displayName: string;
  readonly connected: boolean;
}

export interface LeaveRoom {
  readonly type: "room.leave";
  readonly roomId: string;
}

export interface RoomLeft {
  readonly type: "room.left";
  readonly roomId: string;
}

export interface RoomState {
  readonly type: "room.state";
  readonly roomId: string;
  readonly state: import("@ludo/game-engine").MatchState;
  /** Seat occupants (display names) for labels — never uids. */
  readonly players: readonly RoomPlayer[];
}

/* ---------- gameplay actions ---------- */
export interface PlayerAction {
  readonly type: "player.action";
  readonly roomId: string;
  readonly action: EngineAction;
}

export interface ActionResult {
  readonly type: "action.result";
  readonly msgId: string; // echoes client msgId for dedup matching
  readonly ok: boolean;
  readonly error?: { readonly code: string; readonly message: string };
  readonly state?: import("@ludo/game-engine").MatchState;
}

/* ---------- events ---------- */
export interface MatchEvent {
  readonly type: "match.event";
  readonly roomId: string;
  readonly event:
    | {
        readonly kind: "turn.start";
        readonly seat: number;
        readonly deadlineMs: number;
      }
    | { readonly kind: "turn.end"; readonly seat: number; readonly by: number }
    | {
        readonly kind: "move";
        readonly seat: number;
        readonly tokenId: number;
        readonly roll: number;
      }
    | {
        readonly kind: "capture";
        readonly seat: number;
        readonly capturedSeat: number;
      }
    | {
        readonly kind: "finish";
        readonly seat: number;
        readonly placement: number;
      }
    | { readonly kind: "match.end"; readonly standings: readonly number[] }
    | {
        readonly kind: "match.persisted";
        readonly written: boolean;
        readonly idempotencyKey: string;
      }
    | {
        readonly kind: "disconnect";
        readonly seat: number;
        readonly reason: "TIMEOUT" | "DISCONNECTED";
      }
    | {
        readonly kind: "reconnect";
        readonly seat: number;
      };
}

export interface Heartbeat {
  readonly type: "heartbeat";
}

export interface HeartbeatAck {
  readonly type: "heartbeat.ack";
  readonly ts: number;
}

export interface ServerError {
  readonly type: "server.error";
  readonly code: string;
  readonly message: string;
  readonly fatal?: boolean;
}

/* ---------- friends ---------- */

export type FriendPresenceStatus = "online" | "playing" | "offline";

export interface FriendEntry {
  readonly uid: string;
  readonly displayName: string;
  readonly avatarId: string | null;
  readonly status: FriendPresenceStatus;
}

export interface FriendRequestEntry {
  /** `${fromUid}_${toUid}` — echoed back when accepting/declining. */
  readonly requestId: string;
  readonly uid: string;
  readonly displayName: string;
  readonly avatarId: string | null;
}

/** Client → server: request the current friend surface. */
export interface FriendSync {
  readonly type: "friend.sync";
}

/** Server → client: authoritative friend surface (code, friends, requests). */
export interface FriendSnapshot {
  readonly type: "friend.state";
  readonly code: string;
  readonly friends: readonly FriendEntry[];
  readonly incoming: readonly FriendRequestEntry[];
  readonly outgoing: readonly FriendRequestEntry[];
}

export interface FriendAdd {
  readonly type: "friend.request";
  /** Share code entered by the user. */
  readonly code: string;
}

export interface FriendRespond {
  readonly type: "friend.respond";
  readonly requestId: string;
  readonly accept: boolean;
}

export interface FriendRemove {
  readonly type: "friend.remove";
  readonly uid: string;
}

/** Invite a friend into a match: an existing room, or a fresh room. */
export interface FriendInvite {
  readonly type: "friend.invite";
  readonly uid: string;
  readonly roomId?: string;
  readonly rulesetId?: string;
  readonly playerCount?: number;
}

export interface FriendResult {
  readonly type: "friend.result";
  readonly ok: boolean;
  readonly action: "sync" | "request" | "respond" | "remove" | "invite";
  /** FriendErrorCode when ok=false. */
  readonly failure?: string;
  readonly message?: string;
  readonly targetName?: string;
  readonly autoAccepted?: boolean;
  /** friend.invite only: true when the friend was connected and got the invite. */
  readonly delivered?: boolean;
}

/** Server → client push: a friend invited this user into a match. */
export interface FriendInvited {
  readonly type: "friend.invited";
  readonly fromUid: string;
  readonly fromName: string;
  readonly roomId: string;
  readonly rulesetId?: string;
  readonly playerCount?: number;
}

/* ---------- profile ---------- */

/** Client → server: request the signed-in player's aggregate stats. */
export interface ProfileStatsRequest {
  readonly type: "profile.stats.request";
}

/** Server → client: authoritative counters for the profile screen. */
export interface ProfileStats {
  readonly type: "profile.stats";
  readonly gamesPlayed: number;
  readonly wins: number;
  readonly losses: number;
  readonly winRate: number;
  readonly bestPlacement: number | null;
  readonly currentStreak: number;
  readonly bestStreak: number;
  readonly friends: number;
  readonly lastPlayedAt: number | null;
}

/* ---------- app updates ---------- */

/** Client → server: ask which build is current (also sent automatically on hello). */
export interface AppUpdateCheck {
  readonly type: "app.update.check";
}

/** A published Android build. `versionCode` is the comparable integer. */
export interface AppUpdateInfo {
  readonly version: string;
  readonly versionCode: number;
  /** Canonical download (GitHub release asset). */
  readonly url: string;
  /** Mirror on the game server, used if the canonical host is unreachable. */
  readonly mirrorUrl?: string;
  readonly notes?: string;
  readonly publishedAt: number; // ms epoch
  readonly sha256?: string;
}

/** Server → client: current published build (null = nothing published yet). */
export interface AppUpdateState {
  readonly type: "app.update.state";
  readonly latest: AppUpdateInfo | null;
}

/** Server → client: a newer build was published while connected. */
export interface AppUpdateAvailable {
  readonly type: "app.update.available";
  readonly latest: AppUpdateInfo;
}

/* ---------- push ---------- */

/**
 * Client  server: register the device's FCM token so the server can notify
 * this player when the app is backgrounded. Uid comes from the verified token.
 */
export interface PushRegister {
  readonly type: "push.register";
  readonly token: string;
}
