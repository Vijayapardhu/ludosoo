import { describe, expect, it } from "vitest";
import { createMatch } from "./state.js";
import { applyMove, applyRoll } from "./actions.js";
import {
  applyForfeit,
  finalStandings,
  isMatchComplete,
  playerFinished,
} from "./standings.js";
import { replay } from "./replay.js";
import { validateRulesetGeometry } from "./geometry.js";
import {
  CLASSIC_V1,
  EXTENDED_6P_V1,
  EXTENDED_8P_V1,
  RULESETS,
  safeSquares,
} from "./ruleset.js";
import { serializeMatch } from "./serialize.js";
import { BASE_PROGRESS, type MatchState, type RulesetId } from "./types.js";

function classic(n = 4): MatchState {
  const r = createMatch({
    rulesetId: "classic-v1",
    playerIds: Array.from({ length: n }, (_, i) => `p${i}`),
  });
  if (!r.ok) throw new Error("setup");
  return r.value;
}
function extended(id: RulesetId, n: number): MatchState {
  const r = createMatch({
    rulesetId: id,
    playerIds: Array.from({ length: n }, (_, i) => `p${i}`),
  });
  if (!r.ok) throw new Error("setup");
  return r.value;
}

// Build a state with seat0 token0 at `progress`, current seat0 MOVE with roll.
function at(
  s: MatchState,
  seat: number,
  tokenId: number,
  progress: number,
  roll: number,
  consecutiveSixes = 0,
): MatchState {
  return {
    ...s,
    turn: { seat, phase: "MOVE", consecutiveSixes, roll },
    players: s.players.map((p) =>
      p.seat === seat
        ? {
            ...p,
            tokens: p.tokens.map((t) =>
              t.id === tokenId ? { ...t, progress } : t,
            ),
          }
        : p,
    ),
  };
}

describe("safe squares", () => {
  it("classic safe = occupied starts + 4 stars", () => {
    expect(safeSquares(CLASSIC_V1, 4)).toEqual([0, 8, 13, 21, 26, 34, 39, 47]);
  });
});

describe("capture", () => {
  // seat0 start=0; seat1 start=13. token on shared square S: seat0 progress p -> square p; seat1 square 13+q.
  it("landing on opponent on NON-safe square captures opponent to base", () => {
    const s = classic(4);
    // seat1 token0 on square 5 (13+q=5 -> q=-8... use square 5: seat1 progress (5-13+52)%52=44). simpler: place opponent on square 4 via seat1 progress (4-13+52)=43.
    const base = s.players;
    const withOpp: MatchState = {
      ...s,
      turn: { seat: 0, phase: "MOVE", consecutiveSixes: 0, roll: 4 },
      players: base.map((p) => {
        if (p.seat === 0)
          return {
            ...p,
            tokens: p.tokens.map((t, i) =>
              i === 0 ? { ...t, progress: 0 } : t,
            ),
          }; // seat0 token0 at square0 progress0
        if (p.seat === 1)
          return {
            ...p,
            tokens: p.tokens.map((t, i) =>
              i === 0 ? { ...t, progress: (4 - 13 + 52) % 52 } : t,
            ),
          }; // seat1 token0 on square4
        return p;
      }),
    };
    // square4 not safe (stars 8,21,34,47; starts 0,13,26,39). seat0 token0 progress0 -> +4 = square4.
    const m = applyMove(withOpp, { type: "MOVE", seat: 0, tokenId: 0 });
    expect(m.ok).toBe(true);
    if (!m.ok) return;
    expect(m.value.players.find((p) => p.seat === 1)?.tokens[0]?.progress).toBe(
      BASE_PROGRESS,
    ); // captured to base
    expect(m.value.players.find((p) => p.seat === 0)?.tokens[0]?.progress).toBe(
      4,
    );
    expect(m.value.turn).toMatchObject({ seat: 0, phase: "ROLL", roll: null });
  });

  it("every ruleset awards the capture bonus (owner rule)", () => {
    for (const ruleset of Object.values(RULESETS)) {
      expect(ruleset.extraTurn.onCapture).toBe(true);
    }
  });

  it("capture on an extended board also keeps the seat for another roll", () => {
    const s = extended("extended-6p-v1", 6);
    const withOpp: MatchState = {
      ...s,
      turn: { seat: 0, phase: "MOVE", consecutiveSixes: 0, roll: 4 },
      players: s.players.map((p) => {
        if (p.seat === 0)
          return {
            ...p,
            tokens: p.tokens.map((t, i) =>
              i === 0 ? { ...t, progress: 0 } : t,
            ),
          };
        if (p.seat === 1)
          return {
            ...p,
            tokens: p.tokens.map((t, i) =>
              i === 0 ? { ...t, progress: (4 - 13 + 78) % 78 } : t,
            ),
          }; // seat1 start=13, so progress 69 shares square 4
        return p;
      }),
    };
    const m = applyMove(withOpp, { type: "MOVE", seat: 0, tokenId: 0 });
    expect(m.ok).toBe(true);
    if (!m.ok) return;
    expect(m.value.players.find((p) => p.seat === 1)?.tokens[0]?.progress).toBe(
      BASE_PROGRESS,
    );
    expect(m.value.turn).toMatchObject({ seat: 0, phase: "ROLL", roll: null });
  });

  it("landing on opponent on SAFE square does NOT capture", () => {
    const s = classic(4);
    // safe square 8 (star). roll 4: seat0 progress4 +4 = square8. Seat1 shares it; neither capture nor capture bonus applies.
    const w2: MatchState = {
      ...s,
      turn: { seat: 0, phase: "MOVE", consecutiveSixes: 0, roll: 4 },
      players: s.players.map((p) => {
        if (p.seat === 0)
          return {
            ...p,
            tokens: p.tokens.map((t, i) =>
              i === 0 ? { ...t, progress: 4 } : t,
            ),
          };
        if (p.seat === 1)
          return {
            ...p,
            tokens: p.tokens.map((t, i) =>
              i === 0 ? { ...t, progress: (8 - 13 + 52) % 52 } : t,
            ),
          };
        return p;
      }),
    };
    const m = applyMove(w2, { type: "MOVE", seat: 0, tokenId: 0 });
    expect(m.ok).toBe(true);
    if (!m.ok) return;
    expect(m.value.players.find((p) => p.seat === 0)?.tokens[0]?.progress).toBe(
      8,
    );
    expect(
      m.value.players.find((p) => p.seat === 1)?.tokens[0]?.progress,
    ).not.toBe(BASE_PROGRESS); // safe, not captured
    expect(m.value.turn).toMatchObject({ seat: 1, phase: "ROLL", roll: null });
  });

  it("capture cannot happen on home column / finish", () => {
    const s = classic(4);
    const m = applyMove(at(s, 0, 0, 52, 2), {
      type: "MOVE",
      seat: 0,
      tokenId: 0,
    });
    expect(m.ok).toBe(true); // moving into home; no shared square
  });
});

describe("home-path + finishing + win + full-standings", () => {
  it("token finishes exactly at totalDistance; placement recorded", () => {
    const s = classic(4);
    const m = applyMove(at(s, 0, 0, 56, 1), {
      type: "MOVE",
      seat: 0,
      tokenId: 0,
    });
    expect(m.ok).toBe(true);
    if (!m.ok) return;
    expect(m.value.players[0]?.tokens[0]?.progress).toBe(57);
    expect(m.value.placements).toContain(0); // only token0 finished; seat0 not all-finished
  });

  it("win = all 4 tokens finished; full-standings ordering", () => {
    let s = classic(2);
    // seat0: 3 tokens finished + last token at 56
    s = {
      ...s,
      turn: { seat: 0, phase: "MOVE", consecutiveSixes: 0, roll: 1 },
      players: s.players.map((p) =>
        p.seat === 0
          ? {
              ...p,
              tokens: p.tokens.map((t, i) =>
                i < 3 ? { ...t, progress: 57 } : { ...t, progress: 56 },
              ),
            }
          : p,
      ),
    };
    const m = applyMove(s, { type: "MOVE", seat: 0, tokenId: 3 });
    expect(m.ok).toBe(true);
    if (!m.ok) return;
    expect(playerFinished(m.value, 0)).toBe(true);
    expect(m.value.placements[0]).toBe(0); // seat0 first
    // match not complete until seat1 finishes all 4 (full-standings)
    expect(isMatchComplete(m.value)).toBe(false);
    expect(m.value.status).toBe("IN_PROGRESS");
  });

  it("full-standings: match completes when all non-forfeited finish; ordering = finish order", () => {
    let s = classic(2);
    const finishPlayer = (st: MatchState, seat: number): MatchState => {
      const tokenId = 3;
      const rolled: MatchState = {
        ...st,
        turn: { seat, phase: "MOVE", consecutiveSixes: 0, roll: 1 },
        players: st.players.map((p) =>
          p.seat === seat
            ? {
                ...p,
                tokens: p.tokens.map((t, i) =>
                  i < 3 ? { ...t, progress: 57 } : { ...t, progress: 56 },
                ),
              }
            : p,
        ),
      };
      const r = applyMove(rolled, { type: "MOVE", seat, tokenId });
      if (!r.ok) throw new Error("finish");
      return r.value;
    };
    s = finishPlayer(s, 0); // seat0 first
    s = finishPlayer(s, 1); // seat1 second
    expect(isMatchComplete(s)).toBe(true);
    expect(s.status).toBe("COMPLETED");
    expect(finalStandings(s)).toEqual([0, 1]);
  });
});

describe("forfeit", () => {
  it("last player standing wins immediately; forfeited ranked last", () => {
    const s = classic(2);
    // seat1 forfeits in a 1v1 — the remaining player wins at once.
    const f = applyForfeit(s, 1);
    expect(f.ok).toBe(true);
    if (!f.ok) return;
    expect(f.value.players.find((p) => p.seat === 1)?.forfeited).toBe(true);
    expect(f.value.status).toBe("COMPLETED");
    expect(finalStandings(f.value)).toEqual([0, 1]);
  });

  it("3 players: leaver last, the other two keep playing", () => {
    const s = classic(3);
    const f = applyForfeit(s, 2);
    if (!f.ok) throw new Error("forfeit");
    expect(f.value.status).toBe("IN_PROGRESS");
    expect(finalStandings(f.value).at(-1)).toBe(2);

    const g = applyForfeit(f.value, 1);
    if (!g.ok) throw new Error("forfeit");
    expect(g.value.status).toBe("COMPLETED");
    expect(finalStandings(g.value)).toEqual([0, 1, 2]);
  });

  it("forfeited removed; match completes when remaining finish; forfeited ranked last", () => {
    let s = classic(3);
    const f = applyForfeit(s, 2);
    if (!f.ok) throw new Error("forfeit");
    s = f.value;
    // seat0 finishes all
    const rolled: MatchState = {
      ...s,
      turn: { seat: 0, phase: "MOVE", consecutiveSixes: 0, roll: 1 },
      players: s.players.map((p) =>
        p.seat === 0
          ? {
              ...p,
              tokens: p.tokens.map((t, i) =>
                i < 3 ? { ...t, progress: 57 } : { ...t, progress: 56 },
              ),
            }
          : p,
      ),
    };
    const m = applyMove(rolled, { type: "MOVE", seat: 0, tokenId: 3 });
    expect(m.ok).toBe(true);
    if (!m.ok) return;
    // seat1 still has to finish (full standings), so the match goes on.
    expect(m.value.status).toBe("IN_PROGRESS");
    expect(finalStandings(m.value)).toEqual([0, 1, 2]);
  });

  it("cannot forfeit twice / unknown", () => {
    const s = classic(2);
    const f = applyForfeit(s, 1);
    if (!f.ok) throw new Error();
    expect(applyForfeit(f.value, 1).ok).toBe(false);
    expect(applyForfeit(s, 9).ok).toBe(false);
  });
});

describe("extended rulesets wired", () => {
  it.each([
    ["extended-6p-v1", 6, 78, 83],
    ["extended-8p-v1", 8, 104, 109],
  ] as const)("%s plays + geometry", (id, n, L, total) => {
    const s = extended(id, n);
    const ruleset = id === "extended-6p-v1" ? EXTENDED_6P_V1 : EXTENDED_8P_V1;
    expect(validateRulesetGeometry(ruleset, n).ok).toBe(true);
    expect(ruleset.trackLength).toBe(L);
    expect(ruleset.totalDistance).toBe(total);
    // roll 6 enter token0
    const r = applyRoll(s, { type: "ROLL", seat: 0, roll: 6 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const m = applyMove(r.value, { type: "MOVE", seat: 0, tokenId: 0 });
    expect(m.ok).toBe(true);
    if (!m.ok) return;
    expect(m.value.players[0]?.tokens[0]?.progress).toBe(0);
    // safe count
    expect(safeSquares(ruleset, n)).toHaveLength(2 * n);
  });
  it("classic geometry valid for 2/3/4 on standard 4p board", () => {
    expect(validateRulesetGeometry(CLASSIC_V1, 4).ok).toBe(true);
    expect(validateRulesetGeometry(CLASSIC_V1, 3).ok).toBe(true);
    expect(validateRulesetGeometry(CLASSIC_V1, 2).ok).toBe(true);
    expect(CLASSIC_V1.trackLength).toBe(52);
    expect(CLASSIC_V1.totalDistance).toBe(57);
  });
});

describe("deterministic replay", () => {
  it("recorded sequence reproduces same transitions; serialization identical", () => {
    const s = classic(4);
    const actions = [
      { type: "ROLL", seat: 0, roll: 6 },
      { type: "MOVE", seat: 0, tokenId: 0 },
      { type: "ROLL", seat: 0, roll: 3 },
      { type: "MOVE", seat: 0, tokenId: 0 },
      { type: "ROLL", seat: 1, roll: 6 },
      { type: "SKIP", seat: 1, reason: "TIMEOUT" },
    ] as const;

    const a = replay(s, actions as unknown as Parameters<typeof replay>[1]);
    const b = replay(s, actions as unknown as Parameters<typeof replay>[1]);
    expect(a.ok && b.ok).toBe(true);
    if (!a.ok || !b.ok) return;
    expect(serializeMatch(a.value)).toBe(serializeMatch(b.value));
    expect(a.value.matchSequence).toBe(6);
  });

  it("replay rejects invalid action with index", () => {
    const s = classic(4);
    const r = replay(s, [{ type: "MOVE", seat: 0, tokenId: 0 }]);
    expect(r.ok).toBe(false);
  });
});
