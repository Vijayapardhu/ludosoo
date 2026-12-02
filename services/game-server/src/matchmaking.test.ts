import { describe, expect, it } from "vitest";
import { Matchmaker } from "./matchmaking.js";
import { RoomManager } from "./room.js";

function entry(uid: string, playerCount: 2 | 4 | 5 | 6) {
  return { uid, playerCount, send: (_data: string) => {} } as const;
}

describe("Matchmaker", () => {
  it("creates a match only when the exact queue size is reached", () => {
    const matchmaker = new Matchmaker(new RoomManager());
    const first = matchmaker.join(entry("a", 2));
    expect(first.kind).toBe("waiting");
    if (first.kind !== "waiting") throw new Error("expected waiting result");
    expect(first.updates).toMatchObject([
      { queuedPlayers: 1, playersNeeded: 2 },
    ]);

    const matched = matchmaker.join(entry("b", 2));
    expect(matched.kind).toBe("matched");
    if (matched.kind !== "matched") throw new Error("expected match result");
    expect(matched.players.map(({ seat }) => seat)).toEqual([0, 1]);
    expect(matched.players.map(({ state }) => state.playerCount)).toEqual([
      2, 2,
    ]);
    expect(matched.players[0]?.state).toEqual(matched.players[1]?.state);
    expect(matched.players[0]?.state.players.map(({ id }) => id)).not.toContain(
      "__placeholder_1__",
    );
    expect(matchmaker.isQueued("a")).toBe(false);
    expect(matchmaker.isQueued("b")).toBe(false);
  });

  it("keeps player-count queues separate and maps 5p to the approved 6-arm ruleset", () => {
    const matchmaker = new Matchmaker(new RoomManager());
    expect(matchmaker.join(entry("a", 4)).kind).toBe("waiting");
    const waiting = matchmaker.join(entry("b", 5));
    expect(waiting.kind).toBe("waiting");
    if (waiting.kind !== "waiting") throw new Error("expected waiting result");
    expect(waiting.updates).toMatchObject([
      { entry: { uid: "b" }, queuedPlayers: 1, playersNeeded: 5 },
    ]);
    expect(matchmaker.isQueued("a")).toBe(true);
  });

  it("updates remaining players and releases a cancelled queue entry", () => {
    const matchmaker = new Matchmaker(new RoomManager());
    matchmaker.join(entry("a", 4));
    matchmaker.join(entry("b", 4));
    const cancelled = matchmaker.cancel("a");
    expect(cancelled.cancelled).toBe(true);
    expect(cancelled.updates).toMatchObject([
      { entry: { uid: "b" }, queuedPlayers: 1, playersNeeded: 4 },
    ]);
    expect(matchmaker.isQueued("a")).toBe(false);
    expect(matchmaker.isQueued("b")).toBe(true);
    expect(matchmaker.cancel("missing").cancelled).toBe(false);
  });

  it("starts 5-player quick matches with the registered 5p ruleset", () => {
    const matchmaker = new Matchmaker(new RoomManager());
    let result = matchmaker.join(entry("p0", 5));
    for (let seat = 1; seat < 5; seat += 1)
      result = matchmaker.join(entry(`p${seat}`, 5));
    expect(result.kind).toBe("matched");
    if (result.kind !== "matched") throw new Error("expected match result");
    expect(result.players[0]?.state.rulesetId).toBe("extended-5p-on-6p");
    expect(result.players[0]?.state.players).toHaveLength(5);
  });
});
