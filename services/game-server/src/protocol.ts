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
  | JoinRoom
  | RoomJoined
  | LeaveRoom
  | RoomLeft
  | RoomState
  | PlayerAction
  | ActionResult
  | MatchEvent
  | Heartbeat
  | HeartbeatAck;

/* ---------- connection ---------- */
export interface ClientHello {
  readonly type: "client.hello";
  readonly idToken: string; // Firebase ID token (verified → uid)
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
  readonly rulesetId: "classic-v1" | "extended-6p-v1" | "extended-8p-v1";
  readonly playerCount: number;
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
