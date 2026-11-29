import { describe, expect, it } from "vitest";
import { createMatch } from "./state.js";
import { serializeMatch, deserializeMatch, canonicalize } from "./serialize.js";
import {
  CLASSIC_V1,
  EXTENDED_6P_V1,
  EXTENDED_8P_V1,
  getRuleset,
  safeSquares,
  type RulesetId,
} from "./ruleset.js";
import { BASE_PROGRESS } from "./types.js";

const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);

describe("ruleset model", () => {
  it("classic-v1 approved values", () => {
    expect(CLASSIC_V1.trackLength).toBe(52);
    expect(CLASSIC_V1.totalDistance).toBe(57);
    expect(CLASSIC_V1.sectorLength).toBe(13);
    expect(CLASSIC_V1.homeColumnLength).toBe(5);
    expect(CLASSIC_V1.tokensPerPlayer).toBe(4);
    expect(CLASSIC_V1.entryRoll).toBe(6);
    expect(CLASSIC_V1.playerCounts).toEqual([2, 3, 4]);
    expect(CLASSIC_V1.startSquares).toEqual([0, 13, 26, 39]);
    expect(CLASSIC_V1.starSquares).toEqual([8, 21, 34, 47]);
    expect(CLASSIC_V1.extraTurn).toEqual({
      onSix: true,
      onCapture: false,
      onEntry: true,
    });
    expect(CLASSIC_V1.threeSixesNoMove).toBe(true);
    expect(CLASSIC_V1.exactFinish).toBe(true);
    expect(CLASSIC_V1.matchEndMode).toBe("full-standings");
    expect(CLASSIC_V1.turnTimeoutMs).toBe(30000);
    expect(CLASSIC_V1.reconnectGraceMs).toBe(60000);
  });

  it("extended approved geometry", () => {
    expect(EXTENDED_6P_V1.trackLength).toBe(78);
    expect(EXTENDED_6P_V1.totalDistance).toBe(83);
    expect(EXTENDED_6P_V1.playerCounts).toEqual([6]);
    expect(EXTENDED_8P_V1.trackLength).toBe(104);
    expect(EXTENDED_8P_V1.totalDistance).toBe(109);
    expect(EXTENDED_8P_V1.playerCounts).toEqual([8]);
  });

  it("classic always standard 4p board; first-N seats; safe = occupied + 4 stars", () => {
    // classic N=4: 8 safe
    expect(safeSquares(CLASSIC_V1, 4)).toEqual([0, 8, 13, 21, 26, 34, 39, 47]);
    // classic N=2: occupied {0,13} + 4 stars
    expect(safeSquares(CLASSIC_V1, 2)).toEqual([0, 8, 13, 21, 34, 47]);
    // classic N=3: occupied {0,13,26} + 4 stars
    expect(safeSquares(CLASSIC_V1, 3)).toEqual([0, 8, 13, 21, 26, 34, 47]);
    expect(CLASSIC_V1.trackLength).toBe(52); // always
    expect(CLASSIC_V1.totalDistance).toBe(57); // always
  });

  it("extended safe = all starts + stars", () => {
    expect(safeSquares(EXTENDED_6P_V1, 6)).toHaveLength(12);
    expect(safeSquares(EXTENDED_8P_V1, 8)).toHaveLength(16);
  });
});

describe("createMatch initialization", () => {
  it.each([2, 3, 4])("classic-v1 with %i players", (n) => {
    const r = createMatch({ rulesetId: "classic-v1", playerIds: ids(n) });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.playerCount).toBe(n);
    expect(r.value.players).toHaveLength(n);
    expect(r.value.rulesetId).toBe("classic-v1");
    expect(r.value.status).toBe("IN_PROGRESS");
    expect(r.value.turn).toEqual({
      seat: 0,
      phase: "ROLL",
      consecutiveSixes: 0,
      roll: null,
    });
    expect(r.value.matchSequence).toBe(0);
    expect(r.value.placements).toEqual([]);
    r.value.players.forEach((p, seat) => {
      expect(p.seat).toBe(seat);
      expect(p.tokens).toHaveLength(4);
      expect(p.tokens.map((t) => t.id)).toEqual([0, 1, 2, 3]);
      expect(p.tokens.every((t) => t.progress === BASE_PROGRESS)).toBe(true);
      expect(p.forfeited).toBe(false);
    });
  });

  it.each([
    ["extended-6p-v1", 6],
    ["extended-8p-v1", 8],
  ] as const)("%s", (rulesetId: RulesetId, n: number) => {
    const r = createMatch({ rulesetId, playerIds: ids(n) });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.playerCount).toBe(n);
    expect(r.value.players).toHaveLength(n);
    expect(r.value.players.flatMap((p) => p.tokens)).toHaveLength(n * 4);
    expect(getRuleset(rulesetId)?.totalDistance).toBe(n === 6 ? 83 : 109);
  });

  it("rejects invalid player counts", () => {
    expect(createMatch({ rulesetId: "classic-v1", playerIds: ids(1) }).ok).toBe(
      false,
    );
    expect(createMatch({ rulesetId: "classic-v1", playerIds: ids(5) }).ok).toBe(
      false,
    );
    expect(
      createMatch({ rulesetId: "extended-6p-v1", playerIds: ids(4) }).ok,
    ).toBe(false);
    expect(
      createMatch({ rulesetId: "extended-8p-v1", playerIds: ids(6) }).ok,
    ).toBe(false);
  });

  it("rejects unknown ruleset", () => {
    expect(
      createMatch({ rulesetId: "nope" as RulesetId, playerIds: ids(4) }).ok,
    ).toBe(false);
  });

  it("rejects empty/duplicate/non-string ids", () => {
    expect(
      createMatch({ rulesetId: "classic-v1", playerIds: ["a", "a", "b", "c"] })
        .ok,
    ).toBe(false);
    expect(
      createMatch({ rulesetId: "classic-v1", playerIds: ["a", "", "b", "c"] })
        .ok,
    ).toBe(false);
  });
});

describe("deterministic serialization", () => {
  const build = () => {
    const r = createMatch({ rulesetId: "extended-6p-v1", playerIds: ids(6) });
    if (!r.ok) throw new Error("setup");
    return r.value;
  };

  it("serialization round-trips", () => {
    const s = build();
    const round = deserializeMatch(serializeMatch(s));
    expect(round.ok).toBe(true);
    if (!round.ok) return;
    expect(round.value).toEqual(canonicalize(s));
    expect(serializeMatch(round.value)).toBe(serializeMatch(s));
  });

  it("stable key order + player/token ordering", () => {
    const s = build();
    const a = serializeMatch(s);
    // shuffle input order; canonical output identical
    const shuffled = { ...s, players: [...s.players].reverse() };
    expect(serializeMatch(shuffled)).toBe(a);
    // key order in JSON sorted (matchSequence first; players/tokens canonical)
    expect(a.startsWith('{"matchSequence":')).toBe(true);
    expect(serializeMatch(build())).toBe(a); // same input -> same output (deterministic, no randomness)
  });

  it("rejects invalid serialized state", () => {
    expect(deserializeMatch("not json").ok).toBe(false);
    expect(deserializeMatch("{}").ok).toBe(false);
    expect(
      deserializeMatch(JSON.stringify({ ...build(), status: "NOPE" })).ok,
    ).toBe(false);
  });
});
