/**
 * Sprint 3 — room manager unit tests.
 * Pure logic (no WS): create/join/leave rooms, apply actions, dedup, sequence checks.
 */
import { describe, it, expect, vi } from "vitest";
import { RoomManager } from "./room.js";

function makeSend(): { data: string[]; send: (data: string) => void } {
  const data: string[] = [];
  return { data, send: (d: string) => data.push(d) };
}

function makeReadyRoom(rm: RoomManager, playerCount = 2) {
  const created = rm.createRoom({
    rulesetId: "classic-v1",
    playerCount,
    creatorUid: "user-a",
    creatorSend: () => {},
  });
  if ("ok" in created) throw new Error(created.error);
  for (let seat = 1; seat < playerCount; seat += 1)
    rm.joinRoom(
      created.roomId,
      `user-${String.fromCharCode(96 + seat + 1)}`,
      () => {},
    );
  return created;
}

describe("RoomManager", () => {
  it("creates a room with creator at seat 0", () => {
    const rm = new RoomManager();
    const io = makeSend();
    const result = rm.createRoom({
      rulesetId: "classic-v1",
      playerCount: 4,
      creatorUid: "user-a",
      creatorSend: io.send,
    });
    if ("ok" in result && !result.ok) throw new Error(result.error);
    expect(result.type).toBe("room.created");
    expect(result.seat).toBe(0);
    expect(io.data.length).toBe(0); // no auto-send on create
  });

  it("rejects unknown ruleset", () => {
    const rm = new RoomManager();
    const io = makeSend();
    const result = rm.createRoom({
      rulesetId: "bogus-v1",
      playerCount: 4,
      creatorUid: "user-a",
      creatorSend: io.send,
    });
    expect("ok" in result && !result.ok).toBe(true);
    if ("ok" in result && !result.ok)
      expect(result.error).toBe("unknown_ruleset");
  });

  it("rejects disallowed player count", () => {
    const rm = new RoomManager();
    const io = makeSend();
    const result = rm.createRoom({
      rulesetId: "classic-v1",
      playerCount: 7, // classic allows 2-4
      creatorUid: "user-a",
      creatorSend: io.send,
    });
    expect("ok" in result && !result.ok).toBe(true);
    if ("ok" in result && !result.ok)
      expect(result.error).toBe("player_count_not_allowed");
  });

  it("lets a second player join and get seat 1", () => {
    const rm = new RoomManager();
    const s1 = makeSend();
    const created = rm.createRoom({
      rulesetId: "classic-v1",
      playerCount: 4,
      creatorUid: "user-a",
      creatorSend: s1.send,
    });
    if ("ok" in created && !created.ok) throw new Error(created.error);

    const s2 = makeSend();
    const joined = rm.joinRoom(created.roomId, "user-b", s2.send);
    expect(joined.type).toBe("room.joined");
    expect(joined.seat).toBe(1);
  });

  it("rejects joining a full room", () => {
    const rm = new RoomManager();
    const created = rm.createRoom({
      rulesetId: "classic-v1",
      playerCount: 2,
      creatorUid: "user-a",
      creatorSend: () => {},
    });
    if ("ok" in created && !created.ok) throw new Error(created.error);

    const s2 = makeSend();
    const joined = rm.joinRoom(created.roomId, "user-b", s2.send);
    expect(joined.type).toBe("room.joined");

    const s3 = makeSend();
    const full = rm.joinRoom(created.roomId, "user-c", s3.send);
    expect("ok" in full && !full.ok).toBe(true);
    if ("ok" in full && !full.ok) expect(full.error).toBe("room_full");
  });

  it("blocks gameplay until every requested seat is occupied", () => {
    const rm = new RoomManager();
    const created = rm.createRoom({
      rulesetId: "classic-v1",
      playerCount: 4,
      creatorUid: "user-a",
      creatorSend: () => {},
    });
    if ("ok" in created) throw new Error(created.error);

    const result = rm.applyAction(created.roomId, "user-a", "early-roll", {
      type: "ROLL",
      seat: 0,
      roll: 6,
      seq: 0,
    });
    expect(result.result.ok).toBe(false);
    expect(result.result.error?.code).toBe("room_not_ready");
  });

  it("applies a roll and advances phase to MOVE", () => {
    const rm = new RoomManager();
    const created = makeReadyRoom(rm);

    const { result } = rm.applyAction(created.roomId, "user-a", "msg-1", {
      type: "ROLL",
      seat: 0,
      roll: 6,
      seq: 0,
    });
    expect(result.ok).toBe(true);
    expect(result.state!.turn.phase).toBe("MOVE");
    expect(result.state!.turn.roll).toBe(6);
  });

  it("rejects out-of-turn action", () => {
    const rm = new RoomManager();
    const created = makeReadyRoom(rm);

    // seat 1 tries to roll but seat 0's turn
    const { result } = rm.applyAction(created.roomId, "user-b", "msg-2", {
      type: "ROLL",
      seat: 1,
      roll: 3,
      seq: 0,
    });
    expect(result.ok).toBe(false);
    expect(result.error!.code).toBe("not_your_turn");
  });

  it("rejects duplicate msgId", () => {
    const rm = new RoomManager();
    const created = makeReadyRoom(rm);

    const r1 = rm.applyAction(created.roomId, "user-a", "msg-dup", {
      type: "ROLL",
      seat: 0,
      roll: 6,
      seq: 0,
    });
    expect(r1.result.ok).toBe(true);

    const r2 = rm.applyAction(created.roomId, "user-a", "msg-dup", {
      type: "ROLL",
      seat: 0,
      roll: 3,
      seq: r1.result.state!.matchSequence,
    });
    expect(r2.result.ok).toBe(false);
    expect(r2.result.error!.code).toBe("duplicate_message");
  });

  it("rejects stale sequence", () => {
    const rm = new RoomManager();
    const created = makeReadyRoom(rm);

    rm.applyAction(created.roomId, "user-a", "msg-1", {
      type: "ROLL",
      seat: 0,
      roll: 6,
      seq: 0,
    });

    const r2 = rm.applyAction(created.roomId, "user-a", "msg-2", {
      type: "MOVE",
      seat: 0,
      tokenId: 0,
      seq: 0, // stale: should be 1
    });
    expect(r2.result.ok).toBe(false);
    expect(r2.result.error!.code).toBe("stale_sequence");
  });

  it("leaveRoom removes member and cleans up empty room", () => {
    const rm = new RoomManager();
    const created = rm.createRoom({
      rulesetId: "classic-v1",
      playerCount: 4,
      creatorUid: "user-a",
      creatorSend: () => {},
    });
    if ("ok" in created && !created.ok) throw new Error(created.error);

    rm.leaveRoom(created.roomId, "user-a");
    // room deleted when empty -> getRoomState returns room_not_found
    const state = rm.getRoomState(created.roomId, "user-a");
    expect("ok" in state && !state.ok).toBe(true);
    if ("ok" in state && !state.ok) expect(state.error).toBe("room_not_found");
  });

  it("turn-timer auto-play publishes authoritative room.state to every member", () => {
    vi.useFakeTimers();
    try {
      const rm = new RoomManager();
      const a = makeSend();
      const b = makeSend();
      const created = rm.createRoom({
        rulesetId: "classic-v1",
        playerCount: 2,
        creatorUid: "user-a",
        creatorSend: a.send,
      });
      if ("ok" in created) throw new Error(created.error);
      rm.joinRoom(created.roomId, "user-b", b.send);
      a.data.length = 0;
      b.data.length = 0;

      // classic-v1 turn timeout is 30s; the roll then auto-moves 500ms later.
      vi.advanceTimersByTime(31_000);
      vi.advanceTimersByTime(1_000);

      const states = (io: { data: string[] }) =>
        io.data
          .map((d) => JSON.parse(d) as { payload?: { type?: string } })
          .filter((m) => m.payload?.type === "room.state");
      expect(states(a).length).toBeGreaterThan(0);
      expect(states(b).length).toBeGreaterThan(0);
      const seqs = states(b).map(
        (m) =>
          (
            m.payload as unknown as {
              state: { matchSequence: number };
            }
          ).state.matchSequence,
      );
      expect(Math.max(...seqs)).toBeGreaterThan(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("stale_sequence rejection carries the current state for resync", () => {
    const rm = new RoomManager();
    const created = makeReadyRoom(rm, 2);
    const stale = rm.applyAction(created.roomId, "user-a", "msg-stale", {
      type: "ROLL",
      seat: 0,
      roll: 3,
      seq: 99,
    });
    expect(stale.result.ok).toBe(false);
    expect(stale.result.error?.code).toBe("stale_sequence");
    expect(stale.result.state).toBeTruthy();
  });
});
