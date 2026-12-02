/**
 * Sprint 3.3 — Mobile bridge to the authoritative WebSocket game server.
 * The server owns match state; this module only forwards intents and fans
 * authoritative snapshots/events out to screens.
 */
import { requestPushToken } from "../notifications/push";
import { WsClient } from "./WsClient";

export type MatchStateListener = (state: Record<string, unknown>) => void;
export type EventListener = (event: Record<string, unknown>) => void;
export type ErrorListener = (code: string, message: string) => void;

/** Seat occupant as labelled by the server (display names, never uids). */
export type RoomPlayerView = {
  seat: number;
  displayName: string;
  connected: boolean;
};

/** Authoritative profile counters computed by the game server. */
export type ProfileStatsView = {
  gamesPlayed: number;
  wins: number;
  losses: number;
  winRate: number;
  bestPlacement: number | null;
  currentStreak: number;
  bestStreak: number;
  friends: number;
  lastPlayedAt: number | null;
};

export type QueueState = {
  playerCount: number;
  queuedPlayers: number;
  playersNeeded: number;
};

export type FriendPresenceStatus = "online" | "playing" | "offline";

export type FriendEntry = {
  uid: string;
  displayName: string;
  avatarId: string | null;
  status: FriendPresenceStatus;
};

export type FriendRequestEntry = {
  requestId: string;
  uid: string;
  displayName: string;
  avatarId: string | null;
};

/** Authoritative friend surface pushed by the server. */
export type FriendStateView = {
  code: string;
  friends: FriendEntry[];
  incoming: FriendRequestEntry[];
  outgoing: FriendRequestEntry[];
};

export type FriendResultView = {
  ok: boolean;
  action: "sync" | "request" | "respond" | "remove" | "invite";
  failure?: string;
  message?: string;
  targetName?: string;
  autoAccepted?: boolean;
  delivered?: boolean;
};

/** A friend invited this user to a match (server push). */
export type FriendInviteView = {
  fromUid: string;
  fromName: string;
  roomId: string;
  rulesetId?: string;
  playerCount?: number;
};

/** A published Android build the device can install. */
export type AppUpdateView = {
  version: string;
  versionCode: number;
  url: string;
  mirrorUrl?: string;
  notes?: string;
  publishedAt: number;
  sha256?: string;
};

type FriendInvitedMessage = {
  fromUid: string;
  fromName: string;
  roomId: string;
  rulesetId?: string;
  playerCount?: number;
};

type SessionObserver = {
  onState?: (state: Record<string, unknown> | null) => void;
  onPlayers?: (players: RoomPlayerView[]) => void;
  onProfileStats?: (stats: ProfileStatsView) => void;
  onUpdate?: (update: AppUpdateView | null) => void;
  onQueue?: (state: QueueState | null) => void;
  onFriends?: (state: FriendStateView | null) => void;
  onFriendResult?: (result: FriendResultView) => void;
  onEvent?: EventListener;
  onError?: ErrorListener;
};

let stateListener: MatchStateListener | null = null;
let eventListener: EventListener | null = null;
let errorListener: ErrorListener | null = null;
const observers = new Set<SessionObserver>();
let currentUid: string | null = null;
let currentRoomId: string | null = null;
let currentSeat: number | null = null;
let currentRoomState: Record<string, unknown> | null = null;
let currentRoomPlayers: RoomPlayerView[] = [];
let currentQueueState: QueueState | null = null;
let currentFriendState: FriendStateView | null = null;
let pendingFriendInvite: FriendInviteView | null = null;
let wireRegistered = false;
// Auth readiness: resolves when server.welcome is received after a client.hello.
let authResolve: ((uid: string) => void) | null = null;
let authPromise: Promise<string> = new Promise<string>(() => {});

function publishState(state: Record<string, unknown> | null): void {
  currentRoomState = state;
  if (state) stateListener?.(state);
  for (const observer of observers) observer.onState?.(state);
}

function publishPlayers(players: RoomPlayerView[]): void {
  currentRoomPlayers = players;
  for (const observer of observers) observer.onPlayers?.(players);
}

function readPlayers(raw: unknown): RoomPlayerView[] | null {
  if (!Array.isArray(raw)) return null;
  return raw
    .filter(
      (entry): entry is Record<string, unknown> =>
        !!entry && typeof entry === "object",
    )
    .map((entry) => ({
      seat: Number(entry.seat) || 0,
      displayName:
        typeof entry.displayName === "string" && entry.displayName.trim()
          ? entry.displayName.trim()
          : "Player",
      connected: entry.connected !== false,
    }))
    .sort((a, b) => a.seat - b.seat);
}

function publishQueue(state: QueueState | null): void {
  currentQueueState = state;
  for (const observer of observers) observer.onQueue?.(state);
}

function publishFriends(state: FriendStateView | null): void {
  currentFriendState = state;
  for (const observer of observers) observer.onFriends?.(state);
}

function publishFriendResult(result: FriendResultView): void {
  for (const observer of observers) observer.onFriendResult?.(result);
}

function readUpdate(raw: unknown): AppUpdateView | null {
  if (!raw || typeof raw !== "object") return null;
  const entry = raw as Record<string, unknown>;
  const version = typeof entry.version === "string" ? entry.version : "";
  const versionCode = Number(entry.versionCode) || 0;
  const url = typeof entry.url === "string" ? entry.url : "";
  if (!version || !url || versionCode <= 0) return null;
  return {
    version,
    versionCode,
    url,
    mirrorUrl:
      typeof entry.mirrorUrl === "string" ? entry.mirrorUrl : undefined,
    notes: typeof entry.notes === "string" ? entry.notes : undefined,
    publishedAt: Number(entry.publishedAt) || 0,
    sha256: typeof entry.sha256 === "string" ? entry.sha256 : undefined,
  };
}

function publishUpdate(update: AppUpdateView | null): void {
  for (const observer of observers) observer.onUpdate?.(update);
}

function publishEvent(event: Record<string, unknown>): void {
  eventListener?.(event);
  for (const observer of observers) observer.onEvent?.(event);
}

function publishError(code: string, message: string): void {
  errorListener?.(code, message);
  for (const observer of observers) observer.onError?.(code, message);
}

function send(payload: unknown): boolean {
  try {
    WsClient.send(payload);
    return true;
  } catch {
    publishError("not_connected", "Online service is unavailable. Try again.");
    return false;
  }
}

export const GameSession = {
  init: (
    onState: MatchStateListener,
    onEvent: EventListener,
    onError: ErrorListener,
  ): void => {
    stateListener = onState;
    eventListener = onEvent;
    errorListener = onError;
    if (!wireRegistered) {
      wireRegistered = true;
      WsClient.onMessage((raw) => {
        try {
          const envelope = JSON.parse(raw);
          if (!envelope || typeof envelope !== "object") return;
          // Server envelopes are { v, msgId, ts, payload }.
          const p = (envelope.payload ?? envelope) as Record<string, unknown>;
          switch (p.type) {
            case "server.welcome": {
              currentUid = (p as { uid?: string }).uid ?? null;
              if (currentUid && authResolve) authResolve(currentUid);
              // Pull the friend surface as soon as auth lands.
              if (currentUid) {
                send({
                  v: "ludo-ws/1",
                  msgId: `friends_${Date.now()}`,
                  ts: Date.now(),
                  payload: { type: "friend.sync" },
                });
                void requestPushToken().then((token) => {
                  if (!token) return;
                  send({
                    v: "ludo-ws/1",
                    msgId: `push_${Date.now()}`,
                    ts: Date.now(),
                    payload: { type: "push.register", token },
                  });
                });
              }
              break;
            }
            case "profile.stats": {
              const stats = p as unknown as ProfileStatsView & {
                type: string;
              };
              const view: ProfileStatsView = {
                gamesPlayed: Number(stats.gamesPlayed) || 0,
                wins: Number(stats.wins) || 0,
                losses: Number(stats.losses) || 0,
                winRate: Number(stats.winRate) || 0,
                bestPlacement:
                  stats.bestPlacement === null ||
                  stats.bestPlacement === undefined
                    ? null
                    : Number(stats.bestPlacement),
                currentStreak: Number(stats.currentStreak) || 0,
                bestStreak: Number(stats.bestStreak) || 0,
                friends: Number(stats.friends) || 0,
                lastPlayedAt:
                  stats.lastPlayedAt === null ||
                  stats.lastPlayedAt === undefined
                    ? null
                    : Number(stats.lastPlayedAt),
              };
              for (const observer of observers) observer.onProfileStats?.(view);
              break;
            }

            case "app.update.state":
            case "app.update.available": {
              const latest = (p as { latest?: unknown }).latest;
              publishUpdate(readUpdate(latest));
              break;
            }

            case "room.state": {
              const state = p.state as Record<string, unknown>;
              const roomId = (p as { roomId?: string }).roomId;
              if (roomId) currentRoomId = roomId;
              const seats = readPlayers((p as { players?: unknown }).players);
              if (seats) publishPlayers(seats);
              publishState(state);
              break;
            }
            case "room.created":
            case "room.joined":
            case "matchmaking.found": {
              const data = p as {
                roomId?: string;
                seat?: number;
                state?: Record<string, unknown>;
                players?: unknown;
              };
              if (data.roomId) currentRoomId = data.roomId;
              if (typeof data.seat === "number") currentSeat = data.seat;
              const seats = readPlayers(data.players);
              if (seats) publishPlayers(seats);
              if (data.state) publishState(data.state);
              publishQueue(null);
              break;
            }
            case "server.reconnect": {
              const state = (p as { state?: Record<string, unknown> }).state;
              if (state) publishState(state);
              break;
            }
            case "room.left":
              currentRoomId = null;
              currentSeat = null;
              publishPlayers([]);
              publishState(null);
              break;
            case "matchmaking.waiting":
              publishQueue({
                playerCount: Number(p.playerCount) || 2,
                queuedPlayers: Number(p.queuedPlayers) || 1,
                playersNeeded: Number(p.playersNeeded) || 1,
              });
              break;
            case "matchmaking.cancelled":
              publishQueue(null);
              break;
            case "action.result": {
              const result = p as {
                ok?: boolean;
                error?: { code?: string; message?: string };
                state?: Record<string, unknown>;
              };
              if (!result.ok) {
                publishError(
                  result.error?.code ?? "unknown_error",
                  result.error?.message ?? "Action failed. Try again.",
                );
                // A rejected action (stale sequence / out of turn) ships the
                // authoritative snapshot so the client can resync instead of
                // staying wedged on an old matchSequence.
                if (result.state) publishState(result.state);
              } else if (result.state) {
                publishState(result.state);
              }
              break;
            }
            case "match.event":
              publishEvent(p.event as Record<string, unknown>);
              break;
            case "friend.state":
              publishFriends({
                code: String(p.code ?? ""),
                friends: Array.isArray(p.friends)
                  ? (p.friends as FriendEntry[])
                  : [],
                incoming: Array.isArray(p.incoming)
                  ? (p.incoming as FriendRequestEntry[])
                  : [],
                outgoing: Array.isArray(p.outgoing)
                  ? (p.outgoing as FriendRequestEntry[])
                  : [],
              });
              break;
            case "friend.result":
              publishFriendResult(p as unknown as FriendResultView);
              break;
            case "friend.invited": {
              const invite = p as unknown as FriendInvitedMessage;
              pendingFriendInvite = {
                fromUid: invite.fromUid,
                fromName: invite.fromName,
                roomId: invite.roomId,
                rulesetId: invite.rulesetId,
                playerCount: invite.playerCount,
              };
              publishEvent({
                kind: "friend.invited",
                fromName: invite.fromName,
                fromUid: invite.fromUid,
                roomId: invite.roomId,
              });
              break;
            }
            case "server.error": {
              const error = p as {
                code?: string;
                message?: string;
                fatal?: boolean;
              };
              publishError(
                error.code ?? "unknown_error",
                error.message ?? "Online action failed.",
              );
              if (error.fatal) WsClient.disconnect();
              break;
            }
          }
        } catch {
          // Ignore malformed messages; the next authoritative snapshot wins.
        }
      });
    }
    if (currentRoomState) onState(currentRoomState);
  },

  subscribe: (observer: SessionObserver): (() => void) => {
    observers.add(observer);
    observer.onState?.(currentRoomState);
    observer.onQueue?.(currentQueueState);
    observer.onFriends?.(currentFriendState);
    return () => observers.delete(observer);
  },

  connect: async (url: string): Promise<void> => {
    authPromise = new Promise<string>((resolve) => {
      authResolve = resolve;
    });
    await WsClient.connect(url);
  },

  waitForAuth: (timeoutMs: number = 8000): Promise<string> =>
    new Promise<string>((resolve, reject) => {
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
    }),

  authenticate: (
    idToken: string,
    displayName?: string,
    avatarId?: string | null,
  ): void => {
    send({
      v: "ludo-ws/1",
      msgId: `auth_${Date.now()}`,
      ts: Date.now(),
      payload: {
        type: "client.hello",
        idToken,
        ...(displayName ? { displayName } : {}),
        ...(avatarId ? { avatarId } : {}),
      },
    });
  },

  /** Ask the server for authoritative profile counters. */
  requestProfileStats: (): void => {
    send({
      v: "ludo-ws/1",
      msgId: `stats_${Date.now()}`,
      ts: Date.now(),
      payload: { type: "profile.stats.request" },
    });
  },

  /** Ask the server which Android build is current (in-app update). */
  checkForUpdate: (): void => {
    send({
      v: "ludo-ws/1",
      msgId: `update_${Date.now()}`,
      ts: Date.now(),
      payload: { type: "app.update.check" },
    });
  },

  /** Seat display names for the active room (labels only). */
  getPlayers: (): RoomPlayerView[] => currentRoomPlayers,

  /** Ask the server for the authoritative friend surface (code + graph). */
  syncFriends: (): void => {
    send({
      v: "ludo-ws/1",
      msgId: `friends_${Date.now()}`,
      ts: Date.now(),
      payload: { type: "friend.sync" },
    });
  },

  addFriend: (code: string): void => {
    send({
      v: "ludo-ws/1",
      msgId: `friend_add_${Date.now()}`,
      ts: Date.now(),
      payload: { type: "friend.request", code },
    });
  },

  respondFriend: (requestId: string, accept: boolean): void => {
    send({
      v: "ludo-ws/1",
      msgId: `friend_respond_${Date.now()}`,
      ts: Date.now(),
      payload: { type: "friend.respond", requestId, accept },
    });
  },

  removeFriend: (uid: string): void => {
    send({
      v: "ludo-ws/1",
      msgId: `friend_remove_${Date.now()}`,
      ts: Date.now(),
      payload: { type: "friend.remove", uid },
    });
  },

  inviteFriend: (uid: string, roomId: string | null): void => {
    if (!roomId) return;
    send({
      v: "ludo-ws/1",
      msgId: `friend_invite_${Date.now()}`,
      ts: Date.now(),
      payload: { type: "friend.invite", uid, roomId },
    });
  },

  createRoom: (rulesetId: string, playerCount: number): void => {
    send({
      v: "ludo-ws/1",
      msgId: `create_${Date.now()}`,
      ts: Date.now(),
      payload: { type: "room.create", rulesetId, playerCount },
    });
  },

  joinRoom: (roomId: string): void => {
    if (
      send({
        v: "ludo-ws/1",
        msgId: `join_${Date.now()}`,
        ts: Date.now(),
        payload: { type: "room.join", roomId },
      })
    ) {
      currentRoomId = roomId;
      publishState(null);
    }
  },

  quickMatch: (playerCount: number): void => {
    if (
      send({
        v: "ludo-ws/1",
        msgId: `queue_${Date.now()}`,
        ts: Date.now(),
        payload: { type: "matchmaking.join", playerCount },
      })
    ) {
      currentRoomId = null;
      currentSeat = null;
      publishState(null);
      publishQueue({
        playerCount,
        queuedPlayers: 1,
        playersNeeded: playerCount - 1,
      });
    }
  },

  cancelQuickMatch: (): void => {
    send({
      v: "ludo-ws/1",
      msgId: `queue_cancel_${Date.now()}`,
      ts: Date.now(),
      payload: { type: "matchmaking.cancel" },
    });
    publishQueue(null);
  },

  leaveRoom: (): void => {
    if (!currentRoomId) return;
    const roomId = currentRoomId;
    if (
      send({
        v: "ludo-ws/1",
        msgId: `leave_${Date.now()}`,
        ts: Date.now(),
        payload: { type: "room.leave", roomId },
      })
    ) {
      currentRoomId = null;
      currentSeat = null;
      publishState(null);
    }
  },

  roll: (seat: number, seq: number): void => {
    send({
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
    send({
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
    send({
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
    send({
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
    currentSeat = null;
    publishState(null);
    publishQueue(null);
  },

  isConnected: (): boolean => WsClient.isConnected(),
  getUid: (): string | null => currentUid,
  getRoomId: (): string | null => currentRoomId,
  getSeat: (): number | null => currentSeat,
  getQueueState: (): QueueState | null => currentQueueState,
  getRoomState: (): Record<string, unknown> | null => currentRoomState,
  getFriendState: (): FriendStateView | null => currentFriendState,
  /** Latest unfetched friend invite (one-shot), cleared once handled. */
  takeFriendInvite: (): FriendInviteView | null => {
    const invite = pendingFriendInvite;
    pendingFriendInvite = null;
    return invite;
  },
};
