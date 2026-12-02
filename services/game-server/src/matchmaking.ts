import type { MatchState, RulesetId } from "@ludo/game-engine";
import { RoomManager } from "./room.js";

export type QuickMatchPlayerCount = 2 | 4 | 5 | 6;

export interface QueueEntry {
  readonly uid: string;
  readonly displayName: string;
  readonly playerCount: QuickMatchPlayerCount;
  readonly send: (data: string) => void;
}

export interface MatchedPlayer {
  readonly uid: string;
  readonly seat: number;
  readonly state: MatchState;
  readonly players: import("./protocol.js").RoomPlayer[];
  readonly send: (data: string) => void;
}

export type QueueJoinResult =
  | {
      readonly kind: "waiting";
      readonly updates: readonly {
        readonly entry: QueueEntry;
        readonly queuedPlayers: number;
        readonly playersNeeded: number;
      }[];
    }
  | {
      readonly kind: "matched";
      readonly roomId: string;
      readonly players: readonly MatchedPlayer[];
    }
  | { readonly kind: "error"; readonly code: string };

export interface QueueCancelResult {
  readonly cancelled: boolean;
  readonly updates: readonly {
    readonly entry: QueueEntry;
    readonly queuedPlayers: number;
    readonly playersNeeded: number;
  }[];
}

const ALLOWED_COUNTS = new Set<number>([2, 4, 5, 6]);
const MAX_WAITING_PER_QUEUE = 1000;

export function quickMatchRuleset(
  playerCount: QuickMatchPlayerCount,
): RulesetId {
  switch (playerCount) {
    case 2:
    case 4:
      return "classic-v1";
    case 5:
      return "extended-5p-on-6p";
    case 6:
      return "extended-6p-v1";
  }
}

/** Single-process FIFO queues. A room is created only after an exact-size group is ready. */
export class Matchmaker {
  private readonly queues = new Map<string, QueueEntry[]>();
  private readonly queueByUid = new Map<string, string>();

  constructor(private readonly rooms: RoomManager) {}

  join(entry: QueueEntry): QueueJoinResult {
    if (!ALLOWED_COUNTS.has(entry.playerCount))
      return { kind: "error", code: "unsupported_player_count" };
    if (this.queueByUid.has(entry.uid))
      return { kind: "error", code: "already_queued" };

    const key = String(entry.playerCount);
    const queue = this.queues.get(key) ?? [];
    if (queue.length >= MAX_WAITING_PER_QUEUE)
      return { kind: "error", code: "queue_full" };

    queue.push(entry);
    this.queues.set(key, queue);
    this.queueByUid.set(entry.uid, key);

    if (queue.length < entry.playerCount) {
      return {
        kind: "waiting",
        updates: queue.map((queued) => ({
          entry: queued,
          queuedPlayers: queue.length,
          playersNeeded: entry.playerCount,
        })),
      };
    }

    const group = queue.splice(0, entry.playerCount);
    if (queue.length === 0) this.queues.delete(key);
    for (const queued of group) this.queueByUid.delete(queued.uid);

    const rulesetId = quickMatchRuleset(entry.playerCount);
    const created = this.rooms.createRoom({
      rulesetId,
      playerCount: entry.playerCount,
      creatorUid: group[0]!.uid,
      creatorName: group[0]!.displayName,
      creatorSend: group[0]!.send,
    });
    if ("ok" in created) return { kind: "error", code: created.error };

    const roomId = created.roomId;
    const seats: { uid: string; seat: number; send: QueueEntry["send"] }[] = [
      { uid: group[0]!.uid, seat: 0, send: group[0]!.send },
    ];
    for (let index = 1; index < group.length; index += 1) {
      const queued = group[index]!;
      const joined = this.rooms.joinRoom(
        roomId,
        queued.uid,
        queued.send,
        queued.displayName,
      );
      if ("ok" in joined) return { kind: "error", code: joined.error };
      seats.push({ uid: queued.uid, seat: joined.seat, send: queued.send });
    }

    const players: MatchedPlayer[] = seats.map((seat) => {
      const roomState = this.rooms.getRoomState(roomId, seat.uid);
      if (!("state" in roomState))
        throw new Error("newly matched player missing from room");
      return { ...seat, state: roomState.state, players: roomState.players };
    });
    return { kind: "matched", roomId, players };
  }

  cancel(uid: string): QueueCancelResult {
    const key = this.queueByUid.get(uid);
    if (!key) return { cancelled: false, updates: [] };

    this.queueByUid.delete(uid);
    const queue = this.queues.get(key) ?? [];
    const remaining = queue.filter((entry) => entry.uid !== uid);
    if (remaining.length === 0) this.queues.delete(key);
    else this.queues.set(key, remaining);

    const playerCount = Number(key);
    return {
      cancelled: true,
      updates: remaining.map((entry) => ({
        entry,
        queuedPlayers: remaining.length,
        playersNeeded: playerCount,
      })),
    };
  }

  isQueued(uid: string): boolean {
    return this.queueByUid.has(uid);
  }
}
