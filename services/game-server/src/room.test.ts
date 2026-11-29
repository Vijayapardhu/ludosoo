/**
 * Sprint 3 — room manager unit tests.
 * Pure logic (no WS): create/join/leave rooms, apply actions, dedup, sequence checks.
 */
import { describe, it, expect } from "vitest";
import { RoomManager } from "./room.js";

function makeSend(): { data: string[]; send: (data: string) => void } {
  const data: string[] = [];
  return { data, send: (d: string) => data.push(d) };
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

  it("applies a roll and advances phase to MOVE", () => {
    const rm = new RoomManager();
    const created = rm.createRoom({
      rulesetId: "classic-v1",
      playerCount: 4,
      creatorUid: "user-a",
      creatorSend: () => {},
    });
    if ("ok" in created && !created.ok) throw new Error(created.error);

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
    const created = rm.createRoom({
      rulesetId: "classic-v1",
      playerCount: 4,
      creatorUid: "user-a",
      creatorSend: () => {},
    });
    if ("ok" in created && !created.ok) throw new Error(created.error);

    // user-b joins at seat 1
    rm.joinRoom(created.roomId, "user-b", () => {});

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
    const created = rm.createRoom({
      rulesetId: "classic-v1",
      playerCount: 4,
      creatorUid: "user-a",
      creatorSend: () => {},
    });
    if ("ok" in created && !created.ok) throw new Error(created.error);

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
    const created = rm.createRoom({
      rulesetId: "classic-v1",
      playerCount: 4,
      creatorUid: "user-a",
      creatorSend: () => {},
    });
    if ("ok" in created && !created.ok) throw new Error(created.error);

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
});
