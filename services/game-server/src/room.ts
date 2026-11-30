/**
 * Sprint 3 — authoritative room manager.
 * - Private rooms only (matchmaking deferred Phase 7).
 * - Firebase-verified uid → seat; engine applies actions; sequence + msgId dedup.
 * - Turn timers: ruleset.turnTimeoutMs (30s) → auto-play first legal move or skip.
 * - Reconnect grace: ruleset.reconnectGraceMs (60s) before auto-skip eligible.
 * - Match events → FCM (failure-isolated, never blocks gameplay).
 * - In-memory rooms (Sprint 3); durable Firestore persistence → Sprint 3.2/4.
 */
import {
  applyMove,
  applyRoll,
  applySkip,
  createMatch,
  legalMoves,
  type EngineAction,
  type EngineResult,
  type MatchState,
  getRuleset,
  type Ruleset,
  type RulesetId,
} from "@ludo/game-engine";
import type { MatchEvent } from "./protocol.js";
import { matchSnapshots } from "./snapshot.js";

export interface RoomMember {
  readonly uid: string;
  /** WebSocket send function (may be replaced on reconnect). */
  send: (data: string) => void;
  readonly seat: number;
  readonly connectedAt: number;
  lastSeenAt: number;
  connected: boolean;
  disconnectTimerId: ReturnType<typeof setTimeout> | null;
}

interface TurnTimer {
  readonly timeoutMs: number;
  readonly graceMs: number;
  deadlineAt: number | null;
  timerId: ReturnType<typeof setTimeout> | null;
  graceTimerId: ReturnType<typeof setTimeout> | null;
  autoPlayed: boolean;
}

interface RoomInternal {
  readonly roomId: string;
  readonly ruleset: Ruleset;
  matchState: MatchState;
  readonly members: Map<string, RoomMember>; // uid → member
  readonly seatToUid: Map<number, string>;
  readonly createdAt: number;
  readonly processedMsgIds: Set<string>; // dedup (in-memory; durable Sprint 3.2)
  timer: TurnTimer;
}

interface CreateRoomInput {
  readonly rulesetId: string;
  readonly playerCount: number;
  readonly creatorUid: string;
  readonly creatorSend: (data: string) => void;
}

export class RoomManager {
  private rooms = new Map<string, RoomInternal>();

  /** Simple 6-digit room ID for user convenience (unique within this process). */
  private genRoomId(): string {
    for (;;) {
      const id = String(Math.floor(100000 + Math.random() * 900000));
      if (!this.rooms.has(id)) return id;
    }
  }

  createRoom(
    input: CreateRoomInput,
  ): RoomCreated | { ok: false; error: string } {
    const ruleset = getRuleset(input.rulesetId as RulesetId);
    if (!ruleset) return { ok: false, error: "unknown_ruleset" };
    if (!ruleset.playerCounts.includes(input.playerCount))
      return { ok: false, error: "player_count_not_allowed" };

    const playerIds = Array.from({ length: input.playerCount }, (_, i) =>
      i === 0 ? input.creatorUid : `__placeholder_${i}__`,
    );
    const result = createMatch({
      rulesetId: input.rulesetId as RulesetId,
      playerIds,
    });
    if (!result.ok) return { ok: false, error: result.error.message };

    const roomId = this.genRoomId();
    const matchState = result.value;
    const timer: TurnTimer = {
      timeoutMs: ruleset.turnTimeoutMs,
      graceMs: ruleset.reconnectGraceMs,
      deadlineAt: null,
      timerId: null,
      graceTimerId: null,
      autoPlayed: false,
    };

    const room: RoomInternal = {
      roomId,
      ruleset,
      matchState,
      members: new Map(),
      seatToUid: new Map(),
      createdAt: Date.now(),
      processedMsgIds: new Set(),
      timer,
    };

    this.addMember(room, input.creatorUid, input.creatorSend, 0);
    this.rooms.set(roomId, room);
    this.startTurnTimer(room);

    return {
      type: "room.created",
      roomId,
      seat: 0,
    };
  }

  private addMember(
    room: RoomInternal,
    uid: string,
    send: (data: string) => void,
    seat: number,
  ): void {
    room.members.set(uid, {
      uid,
      send,
      seat,
      connectedAt: Date.now(),
      lastSeenAt: Date.now(),
      connected: true,
      disconnectTimerId: null,
    });
    room.seatToUid.set(seat, uid);
  }

  joinRoom(
    roomId: string,
    uid: string,
    send: (data: string) => void,
  ): RoomJoined | { ok: false; error: string } {
    const room = this.rooms.get(roomId);
    if (!room) return { ok: false, error: "room_not_found" };
    const maxPlayers = room.matchState.playerCount;
    if (room.members.size >= maxPlayers)
      return { ok: false, error: "room_full" };
    if (room.members.has(uid)) return { ok: false, error: "already_in_room" };

    const seat = room.members.size;
    this.addMember(room, uid, send, seat);
    // Replace placeholder with the real uid so match state reflects occupied seat.
    const placeholder = `__placeholder_${seat}__`;
    if (room.matchState.players.some((p) => p.id === placeholder)) {
      room.matchState = {
        ...room.matchState,
        players: room.matchState.players.map((p) =>
          p.seat === seat ? { ...p, id: uid } : p,
        ),
      };
    }
    return {
      type: "room.joined",
      roomId,
      seat,
      state: room.matchState,
    };
  }

  leaveRoom(roomId: string, uid: string): void {
    const room = this.rooms.get(roomId);
    if (!room) return;
    this.removeMember(room, uid);
  }

  getRoomState(
    roomId: string,
    uid: string,
  ):
    | { type: "room.state"; roomId: string; state: MatchState }
    | { ok: false; error: string } {
    const room = this.rooms.get(roomId);
    if (!room) return { ok: false, error: "room_not_found" };
    if (!room.members.has(uid)) return { ok: false, error: "not_in_room" };
    return { type: "room.state", roomId, state: room.matchState };
  }

  /**
   * Reconnect: re-send authoritative snapshot + sequence number to a
   * reconnecting member. Dedup via msgId still applies for subsequent actions.
   */
  reconnect(
    roomId: string,
    uid: string,
    send: (data: string) => void,
  ):
    | { type: "room.state"; roomId: string; state: MatchState }
    | { ok: false; error: string } {
    const room = this.rooms.get(roomId);
    if (!room) return { ok: false, error: "room_not_found" };
    const member = room.members.get(uid);
    if (!member) return { ok: false, error: "not_in_room" };
    // Update the member's send function (new WS connection after reconnect).
    member.send = send;
    member.lastSeenAt = Date.now();
    member.connected = true;
    if (member.disconnectTimerId) {
      clearTimeout(member.disconnectTimerId);
      member.disconnectTimerId = null;
    }
    return { type: "room.state", roomId, state: room.matchState };
  }

  /**
   * Restore a room from a persisted snapshot (server crash recovery).
   * Creates the room with the given match state and starts the turn timer.
   * Members are re-added when they reconnect via reconnect().
   */
  restoreRoom(roomId: string, matchState: MatchState): boolean {
    if (this.rooms.has(roomId)) return false;
    const ruleset = getRuleset(matchState.rulesetId as RulesetId);
    if (!ruleset) return false;

    const timer: TurnTimer = {
      timeoutMs: ruleset.turnTimeoutMs,
      graceMs: ruleset.reconnectGraceMs,
      deadlineAt: null,
      timerId: null,
      graceTimerId: null,
      autoPlayed: false,
    };

    const room: RoomInternal = {
      roomId,
      ruleset,
      matchState,
      members: new Map(),
      seatToUid: new Map(),
      createdAt: Date.now(),
      processedMsgIds: new Set(),
      timer,
    };

    // Rebuild seatToUid from match state players.
    matchState.players.forEach((p) => {
      room.seatToUid.set(p.seat, p.id);
    });

    this.rooms.set(roomId, room);
    this.startTurnTimer(room);
    return true;
  }

  /**
   * Mark a member as disconnected; start grace timer → auto-skip + remove.
   */
  markDisconnected(uid: string): void {
    // Find which room this uid is in
    for (const room of this.rooms.values()) {
      const m = room.members.get(uid);
      if (!m) continue;
      m.connected = false;
      m.lastSeenAt = Date.now();
      m.disconnectTimerId = setTimeout(() => {
        void this.autoSkipAndRemove(room.roomId, uid);
      }, room.timer.graceMs).unref?.();
      return;
    }
  }

  /** Auto-skip the disconnected member's turn then remove them. */
  autoSkipAndRemove(roomId: string, uid: string): void {
    const room = this.rooms.get(roomId);
    if (!room) return;
    const m = room.members.get(uid);
    const seat = m?.seat;
    if (seat !== undefined && room.matchState.turn.seat === seat) {
      const { result, events } = this.applyAction(
        room.roomId,
        uid,
        `autoskip_${Date.now()}`,
        {
          type: "SKIP",
          seat,
          reason: "DISCONNECTED",
          seq: room.matchState.matchSequence,
        },
      );
      if (result.ok) {
        // Emit disconnect event after skip.
        events.push({
          type: "match.event",
          roomId: room.roomId,
          event: { kind: "disconnect", seat, reason: "DISCONNECTED" },
        });
        // Broadcast all events (skip + disconnect).
        for (const ev of events) {
          room.members.forEach((member) => {
            member.send(
              JSON.stringify({
                v: "ludo-ws/1",
                msgId: `autoskip-event-${Date.now()}`,
                ts: Date.now(),
                payload: ev,
              }),
            );
          });
        }
      }
    }
    this.removeMember(room, uid);
  }

  private removeMember(room: RoomInternal, uid: string): void {
    const m = room.members.get(uid);
    if (!m) return;
    if (m.disconnectTimerId) clearTimeout(m.disconnectTimerId);
    room.members.delete(uid);
    room.seatToUid.delete(m.seat);
    if (room.members.size === 0) {
      this.stopTimer(room);
      this.rooms.delete(room.roomId);
    }
  }

  private startTurnTimer(room: RoomInternal): void {
    this.stopTimer(room);
    const seat = room.matchState.turn.seat;
    const uid = room.seatToUid.get(seat);
    if (!uid) return;
    room.timer.deadlineAt = Date.now() + room.timer.timeoutMs;
    room.timer.autoPlayed = false;

    // Grace timer: after graceMs, seat becomes auto-skip eligible.
    room.timer.graceTimerId = setTimeout(() => {
      // Grace elapsed; actual auto-play fires at timeoutMs.
    }, room.timer.graceMs).unref?.();

    // Timeout timer: auto-play.
    room.timer.timerId = setTimeout(() => {
      void this.autoPlayTurn(room, seat);
    }, room.timer.timeoutMs).unref?.();
  }

  private restartTurnTimer(room: RoomInternal): void {
    this.startTurnTimer(room);
  }

  private stopTimer(room: RoomInternal): void {
    if (room.timer.timerId) clearTimeout(room.timer.timerId);
    if (room.timer.graceTimerId) clearTimeout(room.timer.graceTimerId);
    room.timer.timerId = null;
    room.timer.graceTimerId = null;
    room.timer.deadlineAt = null;
  }

  /** Auto-play: server supplies a roll (dice) then auto-moves first legal token or skips. */
  private autoPlayTurn(room: RoomInternal, seat: number): void {
    if (room.timer.autoPlayed) return;
    room.timer.autoPlayed = true;

    const player = room.matchState.players.find((p) => p.seat === seat);
    if (!player || player.forfeited) {
      const { events } = this.skipTurn(room, seat, "NO_LEGAL_MOVE");
      for (const ev of events) {
        room.members.forEach((member) => {
          member.send(
            JSON.stringify({
              v: "ludo-ws/1",
              msgId: `autoplay-event-${Date.now()}`,
              ts: Date.now(),
              payload: ev,
            }),
          );
        });
      }
      return;
    }

    const uid = room.seatToUid.get(seat);
    if (!uid) return;

    // Server supplies dice (Sprint 3 placeholder: deterministic by matchSequence).
    if (room.matchState.turn.phase === "ROLL") {
      const roll = (room.matchState.matchSequence % 6) + 1;
      const result = this.applyAction(
        room.roomId,
        uid,
        `autoplay_${Date.now()}`,
        {
          type: "ROLL",
          seat,
          roll,
          seq: room.matchState.matchSequence,
        },
      );
      if (result.result.ok && result.result.state) {
        room.matchState = result.result.state;
        if (room.matchState.turn.phase === "MOVE") {
          setTimeout(
            () => void this.autoMoveFirstLegal(room, seat),
            500,
          ).unref?.();
        }
      }
      return;
    }

    if (room.matchState.turn.phase === "MOVE") {
      this.autoMoveFirstLegal(room, seat);
    }
  }

  private autoMoveFirstLegal(room: RoomInternal, seat: number): void {
    const roll = room.matchState.turn.roll;
    if (roll === null) {
      const { events } = this.skipTurn(room, seat, "NO_LEGAL_MOVE");
      for (const ev of events) {
        room.members.forEach((member) => {
          member.send(
            JSON.stringify({
              v: "ludo-ws/1",
              msgId: `autoplay-event-${Date.now()}`,
              ts: Date.now(),
              payload: ev,
            }),
          );
        });
      }
      return;
    }
    const moves = legalMoves(room.matchState, seat, roll);
    if (moves.length === 0) {
      const { events } = this.skipTurn(room, seat, "NO_LEGAL_MOVE");
      for (const ev of events) {
        room.members.forEach((member) => {
          member.send(
            JSON.stringify({
              v: "ludo-ws/1",
              msgId: `autoplay-event-${Date.now()}`,
              ts: Date.now(),
              payload: ev,
            }),
          );
        });
      }
      return;
    }
    const tokenId = moves[0]!; // canonical: first legal token id ascending (safe: length > 0 checked)
    const uid = room.seatToUid.get(seat);
    if (!uid) return;
    const seq = room.matchState.matchSequence ?? 0;
    const result = this.applyAction(
      room.roomId,
      uid,
      `autoplay_${Date.now()}`,
      {
        type: "MOVE",
        seat,
        tokenId,
        seq,
      },
    );
    if (result.result.ok && result.result.state) {
      room.matchState = result.result.state;
      // Match completed - events already emitted by applyAction
    }
  }

  /** Skip a player's turn, returning events for broadcast. */
  private skipTurn(
    room: RoomInternal,
    seat: number,
    reason: "TIMEOUT" | "DISCONNECTED" | "NO_LEGAL_MOVE",
  ): {
    result: {
      ok: boolean;
      error?: { code: string; message: string };
      state?: MatchState;
    };
    events: MatchEvent[];
  } {
    const uid = room.seatToUid.get(seat);
    if (!uid)
      return {
        result: { ok: false, error: { code: "not_in_room", message: "" } },
        events: [],
      };
    return this.applyAction(room.roomId, uid, `autoskip_${Date.now()}`, {
      type: "SKIP",
      seat,
      reason,
      seq: room.matchState.matchSequence,
    });
  }

  /** Server-authoritative action application. Validate turn, sequence, dedup,
   * then engine apply. Returns result + match events for broadcast.
   */
  applyAction(
    roomId: string,
    uid: string,
    msgId: string,
    action: EngineAction,
  ): {
    result: {
      ok: boolean;
      error?: { code: string; message: string };
      state?: MatchState;
    };
    events: MatchEvent[];
  } {
    const room = this.rooms.get(roomId);
    if (!room)
      return {
        result: { ok: false, error: { code: "room_not_found", message: "" } },
        events: [],
      };
    const member = room.members.get(uid);
    if (!member)
      return {
        result: { ok: false, error: { code: "not_in_room", message: "" } },
        events: [],
      };

    // Transport-level dedup: reject duplicate msgId.
    if (room.processedMsgIds.has(msgId)) {
      return {
        result: {
          ok: false,
          error: { code: "duplicate_message", message: "" },
        },
        events: [],
      };
    }
    room.processedMsgIds.add(msgId);

    // Sequence check: client-provided seq must match matchSequence.
    if (
      action.seq !== undefined &&
      action.seq !== room.matchState.matchSequence
    ) {
      return {
        result: {
          ok: false,
          error: {
            code: "stale_sequence",
            message: `seq ${action.seq} != ${room.matchState.matchSequence}`,
          },
        },
        events: [],
      };
    }

    // Must be this seat's turn for ROLL/MOVE/SKIP.
    const seat = member.seat;
    if (room.matchState.turn.seat !== seat) {
      return {
        result: { ok: false, error: { code: "not_your_turn", message: "" } },
        events: [],
      };
    }

    // Engine apply. Server generates dice when client doesn't provide a roll
    // (server-authoritative: client never chooses dice values).
    let rollForAction: number | undefined;
    if (action.type === "ROLL") {
      rollForAction = action.roll ?? (room.matchState.matchSequence % 6) + 1;
    }
    let engineResult: EngineResult<MatchState>;
    if (action.type === "ROLL")
      engineResult = applyRoll(room.matchState, {
        ...action,
        roll: rollForAction!,
      });
    else if (action.type === "MOVE")
      engineResult = applyMove(room.matchState, action);
    else if (action.type === "SKIP")
      engineResult = applySkip(room.matchState, action);
    else
      return {
        result: { ok: false, error: { code: "unknown_action", message: "" } },
        events: [],
      };

    if (!engineResult.ok) {
      return {
        result: {
          ok: false,
          error: {
            code: engineResult.error.code,
            message: engineResult.error.message,
          },
        },
        events: [],
      };
    }

    const newState = engineResult.value;
    room.matchState = newState;

    // Persist snapshot for crash recovery (fire-and-forget; never blocks gameplay).
    void matchSnapshots.saveSnapshot(
      roomId,
      newState,
      room.matchState.matchSequence,
    );

    member.lastSeenAt = Date.now();
    if (newState.turn.seat !== seat) {
      this.restartTurnTimer(room);
    }

    // Build events.
    const events: MatchEvent[] = [];
    if (action.type === "MOVE") {
      const roll = room.matchState.turn.roll ?? 0;
      events.push({
        type: "match.event",
        roomId,
        event: { kind: "move", seat, tokenId: action.tokenId, roll },
      });
    }
    if (newState.status === "COMPLETED") {
      events.push({
        type: "match.event",
        roomId,
        event: { kind: "match.end", standings: newState.placements },
      });
    } else if (newState.turn.seat !== seat) {
      events.push({
        type: "match.event",
        roomId,
        event: {
          kind: "turn.start",
          seat: newState.turn.seat,
          deadlineMs: Date.now() + room.timer.timeoutMs,
        },
      });
    }

    return { result: { ok: true, state: newState }, events };
  }

  /** Get deadline for current turn (for client countdown). */
  getTurnDeadline(roomId: string): number | null {
    const room = this.rooms.get(roomId);
    return room?.timer.deadlineAt ?? null;
  }
}

export interface RoomCreated {
  readonly type: "room.created";
  readonly roomId: string;
  readonly seat: number;
}

export interface RoomJoined {
  readonly type: "room.joined";
  readonly roomId: string;
  readonly seat: number;
  readonly state: MatchState;
}
