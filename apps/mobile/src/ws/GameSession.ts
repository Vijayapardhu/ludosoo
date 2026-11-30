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
let wireRegistered = false;
// Auth readiness: resolves when server.welcome is received after a client.hello.
let authResolve: ((uid: string) => void) | null = null;
let authPromise: Promise<string> = new Promise<string>(() => {});

export const GameSession = {
  init: (
    onState: MatchStateListener,
    onEvent: EventListener,
    onError: ErrorListener,
  ): void => {
    stateListener = onState;
    eventListener = onEvent;
    errorListener = onError;
    // Replay last known state so newly-mounted screens render immediately.
    if (currentRoomState) onState(currentRoomState);
    if (!wireRegistered) {
      wireRegistered = true;
      WsClient.onMessage((raw) => {
        try {
          const envelope = JSON.parse(raw);
          if (!envelope || typeof envelope !== "object") return;
          // Server sends { v, msgId, ts, payload }; message `type` is inside `payload`.
          const p = (envelope.payload ?? envelope) as Record<string, unknown>;
          switch (p.type) {
            case "server.welcome":
              currentUid = (p as { uid?: string }).uid ?? null;
              if (currentUid && authResolve) authResolve(currentUid);
              break;
            case "room.state": {
              const st = p.state as Record<string, unknown>;
              const rid = (p as { roomId?: string }).roomId;
              if (rid) currentRoomId = rid;
              currentRoomState = st;
              stateListener?.(st);
              break;
            }
            case "room.created": {
              const rid = (p as { roomId?: string }).roomId;
              if (rid) currentRoomId = rid; // room id assigned server-side; room.state follows
              break;
            }
            case "room.joined":
            case "server.reconnect": {
              const st = p.state as Record<string, unknown> | undefined;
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
              if (!(p as { ok?: boolean }).ok) {
                errorListener?.(
                  (p as { error?: { code?: string; message?: string } }).error
                    ?.code ?? "unknown_error",
                  (p as { error?: { code?: string; message?: string } }).error
                    ?.message ?? "action failed",
                );
              } else if ((p as { state?: unknown }).state) {
                currentRoomState = (p as { state?: Record<string, unknown> })
                  .state!;
                stateListener?.(
                  (p as { state?: Record<string, unknown> }).state!,
                );
              }
              break;
            case "match.event":
              eventListener?.(p.event as Record<string, unknown>);
              break;
            case "server.error":
              errorListener?.(
                (p as { code?: string }).code ?? "",
                (p as { message?: string }).message ?? "",
              );
              if ((p as { fatal?: boolean }).fatal) WsClient.disconnect();
              break;
          }
        } catch {
          // ignore malformed messages
        }
      });
    }
    if (currentRoomState) onState(currentRoomState);
  },

  connect: async (url: string): Promise<void> => {
    // Reset auth readiness for this connection.
    authPromise = new Promise<string>((resolve) => {
      authResolve = resolve;
    });
    await WsClient.connect(url);
  },

  waitForAuth: (timeoutMs: number = 8000): Promise<string> => {
    return new Promise<string>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error("auth_timeout")),
        timeoutMs,
      );
      authPromise
        .then((uid) => {
          clearTimeout(timer);
          resolve(uid);
        })
        .catch(reject);
    });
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
        id?: string;
        uid?: string;
        forfeited: boolean;
      }>) ?? []
    ).map((p) => ({
      seat: p.seat,
      uid: (p.id ?? p.uid)?.startsWith("__placeholder")
        ? "not occupied"
        : (p.id ?? p.uid ?? "not occupied"),
      forfeited: !!p.forfeited,
    })),
};
