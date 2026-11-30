/**
 * Sprint 3.3 — Game session manager bridging mobile UI ↔ WS game server.
 * Wraps WsClient + AuthContext to provide:
 *   - authenticate (send client.hello with Firebase ID token)
 *   - createRoom / joinRoom / leaveRoom
 *   - roll / move / skip gameplay actions
 *   - message handling for match events + state updates
 * Server is authoritative: all actions validated server-side.
 */
import { WsClient } from "./WsClient";

export type MatchStateListener = (state: Record<string, unknown>) => void;
export type EventListener = (event: Record<string, unknown>) => void;
export type ErrorListener = (code: string, message: string) => void;

let stateListener: MatchStateListener | null = null;
let eventListener: EventListener | null = null;
let errorListener: ErrorListener | null = null;
let currentUid: string | null = null;
let currentRoomId: string | null = null;
let currentRoomState: Record<string, unknown> | null = null;

export const GameSession = {
  init: (
    onState: MatchStateListener,
    onEvent: EventListener,
    onError: ErrorListener,
  ): void => {
    stateListener = onState;
    eventListener = onEvent;
    errorListener = onError;
    WsClient.onMessage((raw) => {
      try {
        const msg = JSON.parse(raw);
        if (!msg || typeof msg !== "object") return;
        switch (msg.type) {
          case "server.welcome":
            currentUid = (msg as { uid?: string }).uid ?? null;
            break;
          case "room.state":
            currentRoomState = msg.state as Record<string, unknown>;
            stateListener?.(msg.state as Record<string, unknown>);
            break;
          case "room.created":
            // Server sends room.state after room.created; nothing to render yet.
            break;
          case "room.joined":
          case "server.reconnect": {
            const st = msg.state as Record<string, unknown> | undefined;
            if (st) {
              currentRoomState = st;
              stateListener?.(st);
            }
            break;
          }
          case "room.left":
            currentRoomState = null;
            break;
          case "action.result":
            if (!(msg as { ok?: boolean }).ok) {
              errorListener?.(
                (msg as { error?: { code?: string; message?: string } }).error
                  ?.code ?? "unknown_error",
                (msg as { error?: { code?: string; message?: string } }).error
                  ?.message ?? "action failed",
              );
            } else if ((msg as { state?: unknown }).state) {
              currentRoomState = (msg as { state?: Record<string, unknown> })
                .state!;
              stateListener?.(
                (msg as { state?: Record<string, unknown> }).state!,
              );
            }
            break;
          case "match.event":
            eventListener?.(msg.event as Record<string, unknown>);
            break;
          case "server.error":
            errorListener?.(
              (msg as { code?: string }).code ?? "",
              (msg as { message?: string }).message ?? "",
            );
            if ((msg as { fatal?: boolean }).fatal) WsClient.disconnect();
            break;
        }
      } catch {
        // ignore malformed messages
      }
    });
  },

  connect: async (url: string): Promise<void> => {
    await WsClient.connect(url);
  },

  authenticate: async (idToken: string): Promise<void> => {
    WsClient.send({
      v: "ludo-ws/1",
      msgId: `auth_${Date.now()}`,
      ts: Date.now(),
      payload: { type: "client.hello", idToken },
    });
  },

  createRoom: (rulesetId: string, playerCount: number): void => {
    WsClient.send({
      v: "ludo-ws/1",
      msgId: `create_${Date.now()}`,
      ts: Date.now(),
      payload: { type: "room.create", rulesetId, playerCount },
    });
  },

  joinRoom: (roomId: string): void => {
    currentRoomId = roomId;
    WsClient.send({
      v: "ludo-ws/1",
      msgId: `join_${Date.now()}`,
      ts: Date.now(),
      payload: { type: "room.join", roomId },
    });
  },

  leaveRoom: (): void => {
    if (!currentRoomId) return;
    WsClient.send({
      v: "ludo-ws/1",
      msgId: `leave_${Date.now()}`,
      ts: Date.now(),
      payload: { type: "room.leave", roomId: currentRoomId },
    });
    currentRoomId = null;
  },

  roll: (seat: number, seq: number): void => {
    // Server generates dice server-authoritatively; client never chooses dice.
    WsClient.send({
      v: "ludo-ws/1",
      msgId: `roll_${Date.now()}`,
      ts: Date.now(),
      payload: {
        type: "player.action",
        roomId: currentRoomId,
        action: { type: "ROLL", seat, seq },
      },
    });
  },

  move: (seat: number, tokenId: number, roll: number, seq: number): void => {
    WsClient.send({
      v: "ludo-ws/1",
      msgId: `move_${Date.now()}`,
      ts: Date.now(),
      payload: {
        type: "player.action",
        roomId: currentRoomId,
        action: { type: "MOVE", seat, tokenId, roll, seq },
      },
    });
  },

  skip: (
    seat: number,
    reason: "TIMEOUT" | "DISCONNECTED" | "NO_LEGAL_MOVE",
    seq: number,
  ): void => {
    WsClient.send({
      v: "ludo-ws/1",
      msgId: `skip_${Date.now()}`,
      ts: Date.now(),
      payload: {
        type: "player.action",
        roomId: currentRoomId,
        action: { type: "SKIP", seat, reason, seq },
      },
    });
  },

  heartbeat: (): void => {
    WsClient.send({
      v: "ludo-ws/1",
      msgId: `hb_${Date.now()}`,
      ts: Date.now(),
      payload: { type: "heartbeat" },
    });
  },

  disconnect: (): void => {
    WsClient.disconnect();
    currentUid = null;
    currentRoomId = null;
  },

  isConnected: (): boolean => WsClient.isConnected(),
  getUid: (): string | null => currentUid,
  getRoomId: (): string | null => currentRoomId,
  getRoomState: (): Record<string, unknown> | null => currentRoomState,
  getRoomPlayers: (): Array<{
    seat: number;
    uid: string;
    forfeited: boolean;
  }> =>
    (
      (currentRoomState?.players as Array<{
        seat: number;
        uid: string;
        forfeited: boolean;
      }>) ?? []
    ).map((p) => ({
      seat: p.seat,
      uid: p.uid,
      forfeited: !!p.forfeited,
    })),
};
