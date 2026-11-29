import { describe, expect, it } from "vitest";
import { createMatch } from "./state.js";
import {
  applyMove,
  applyRoll,
  applySkip,
  isLegalMove,
  legalMoves,
} from "./actions.js";
import type { MatchState } from "./types.js";

function classic(n = 4): MatchState {
  const r = createMatch({
    rulesetId: "classic-v1",
    playerIds: Array.from({ length: n }, (_, i) => `p${i}`),
  });
  if (!r.ok) throw new Error("setup");
  return r.value;
}
const roll = (state: MatchState, seat: number, value: number) =>
  applyRoll(state, { type: "ROLL", seat, roll: value });
const move = (state: MatchState, seat: number, tokenId: number) =>
  applyMove(state, { type: "MOVE", seat, tokenId });

describe("roll validation", () => {
  it("rejects out-of-turn, wrong phase, bad roll", () => {
    const s = classic();
    expect(roll(s, 1, 3).ok).toBe(false); // not seat 1
    expect(roll(s, 0, 0).ok).toBe(false);
    expect(roll(s, 0, 7).ok).toBe(false);
    expect(roll(s, 0, 2.5).ok).toBe(false);
    expect(roll(s, 0, NaN).ok).toBe(false);
    expect(applyRoll(s, { type: "ROLL", seat: 0, roll: 3, seq: 999 }).ok).toBe(
      false,
    ); // stale seq
  });

  it("engine generates no randomness; roll is required input", () => {
    const s = classic();
    // @ts-expect-error roll required
    expect(applyRoll(s, { type: "ROLL", seat: 0 }).ok).toBe(false);
  });
});

describe("entry", () => {
  it("token enters on 6 only, at own start, does not advance on entry roll", () => {
    const s = classic();
    // no legal move on non-6 from base
    expect(legalMoves(s, 0, 3)).toEqual([]);
    const noEntry = roll(s, 0, 3);
    expect(noEntry.ok).toBe(true);
    if (noEntry.ok) expect(noEntry.value.turn.seat).not.toBe(0); // no legal move -> turn passes
    expect(isLegalMove(s, 0, 0, 6)).toBe(true);

    const rolled = roll(s, 0, 6);
    expect(rolled.ok).toBe(true);
    if (!rolled.ok) return;
    expect(rolled.value.turn.phase).toBe("MOVE");
    expect(legalMoves(rolled.value, 0, 6)).toEqual([0, 1, 2, 3]); // recomputed for stored roll... note applies roll
    // apply entry of token 0
    const entered = move(rolled.value, 0, 0);
    expect(entered.ok).toBe(true);
    if (!entered.ok) return;
    expect(entered.value.players[0]?.tokens[0]?.progress).toBe(0); // on own start
    expect(entered.value.players[0]?.tokens[0]?.progress).not.toBe(6); // entry roll not applied
  });

  it("cannot move base token on non-6; cannot move nonexistent token; cannot move opponent token", () => {
    const s = classic();
    const rolled = roll(s, 0, 6);
    if (!rolled.ok) throw new Error();
    expect(move(rolled.value, 0, 99).ok).toBe(false); // no such token
    expect(move(rolled.value, 1, 0).ok).toBe(false); // not your turn
  });
});

describe("movement + progress", () => {
  it("moves on shared track; progress increments; no overshoot", () => {
    let s = classic();
    // enter token 0 on a 6
    const r = roll(s, 0, 6);
    if (!r.ok) throw new Error();
    s = r.value;
    const m = move(s, 0, 0);
    if (!m.ok) throw new Error();
    // extra turn from six; move... after extra turn rolled again
    // place token manually at progress 50 to test finish exactness (construct state)
    const constructed: MatchState = {
      ...s,
      turn: { seat: 0, phase: "MOVE", consecutiveSixes: 0, roll: 1 },
      players: s.players.map((p) =>
        p.seat === 0
          ? {
              ...p,
              tokens: p.tokens.map((t, i) =>
                i === 0 ? { ...t, progress: 50 } : t,
              ),
            }
          : p,
      ),
    };
    expect(isLegalMove(constructed, 0, 0, 1)).toBe(true); // progress 50+1=51 shared
    expect(isLegalMove(constructed, 0, 0, 7)).toBe(false); // invalid roll
    // exact finish: totalDistance=57; token at 56 +1
    const nearFinish: MatchState = {
      ...constructed,
      turn: { ...constructed.turn, roll: 1 },
      players: constructed.players.map((p) =>
        p.seat === 0
          ? {
              ...p,
              tokens: p.tokens.map((t, i) =>
                i === 0 ? { ...t, progress: 56 } : t,
              ),
            }
          : p,
      ),
    };
    expect(isLegalMove(nearFinish, 0, 0, 1)).toBe(true); // 56+1=57 finish exactly
    expect(isLegalMove(nearFinish, 0, 0, 2)).toBe(false); // overshoot illegal
  });

  it("finished tokens cannot move", () => {
    const s = classic();
    const fin: MatchState = {
      ...s,
      turn: { seat: 0, phase: "MOVE", consecutiveSixes: 0, roll: 3 },
      players: s.players.map((p) =>
        p.seat === 0
          ? {
              ...p,
              tokens: p.tokens.map((t, i) =>
                i === 0 ? { ...t, progress: 57 } : t,
              ),
            }
          : p,
      ),
    };
    expect(isLegalMove(fin, 0, 0, 3)).toBe(false);
    expect(move(fin, 0, 0).ok).toBe(false);
  });

  it("home column movement + finishing reachable", () => {
    const s = classic();
    const home: MatchState = {
      ...s,
      turn: { seat: 0, phase: "MOVE", consecutiveSixes: 0, roll: 2 },
      players: s.players.map((p) =>
        p.seat === 0
          ? {
              ...p,
              tokens: p.tokens.map((t, i) =>
                i === 0 ? { ...t, progress: 54 } : t,
              ),
            }
          : p,
      ),
    };
    expect(isLegalMove(home, 0, 0, 2)).toBe(true); // 54+2=56 home
    const m = move(home, 0, 0);
    expect(m.ok).toBe(true);
    if (m.ok) expect(m.value.players[0]?.tokens[0]?.progress).toBe(56);
  });
});

describe("turn progression", () => {
  it("non-6 ends turn, next seat; seat order cycles", () => {
    const s = classic(4);
    const r = roll(s, 0, 3);
    if (!r.ok) throw new Error();
    const m = move(r.value, 0, -1); // illegal; still phase MOVE
    expect(m.ok).toBe(false);
    // no legal move on non-6 from all-base -> turn passes to seat 1
    expect(r.ok && r.value.turn.seat).toBe(1);
    // seat1 rolls 3, no move -> seat2
    const r2 = roll(r.value, 1, 3);
    expect(r2.ok && r2.value.turn.seat).toBe(2);
  });

  it("skips forfeited seats", () => {
    const s = classic(4);
    const withForfeit: MatchState = {
      ...s,
      players: s.players.map((p) =>
        p.seat === 1 ? { ...p, forfeited: true } : p,
      ),
    };
    const r = roll(withForfeit, 0, 3);
    expect(r.ok && r.value.turn.seat).toBe(2); // seat1 skipped
  });
});

describe("extra turns + consecutive sixes", () => {
  function enteredPlayer(): MatchState {
    const s = classic();
    const r = roll(s, 0, 6);
    if (!r.ok) throw new Error();
    const m = move(r.value, 0, 0);
    if (!m.ok) throw new Error();
    return m.value; // token0 at progress0; seat0 again (extra turn from six); consecutiveSixes=1
  }

  it("extra turn on six", () => {
    const s = enteredPlayer();
    expect(s.turn.seat).toBe(0);
    expect(s.turn.phase).toBe("ROLL");
    expect(s.turn.consecutiveSixes).toBe(1);
  });

  it("non-six move ends turn and resets consecutive sixes", () => {
    let s = enteredPlayer(); // consecutive=1, token0 progress0, seat0 ROLL
    const r = roll(s, 0, 2);
    if (!r.ok) throw new Error();
    s = r.value;
    const m = move(s, 0, 0);
    if (!m.ok) throw new Error();
    expect(m.value.turn.seat).toBe(1);
    expect(m.value.turn.consecutiveSixes).toBe(0);
    expect(m.value.players[0]?.tokens[0]?.progress).toBe(2);
  });

  it("three consecutive sixes in a turn: third has no move + ends turn", () => {
    let s = classic();
    // first six
    let r = roll(s, 0, 6);
    if (!r.ok) throw new Error();
    let m = move(r.value, 0, 0);
    if (!m.ok) throw new Error();
    s = m.value; // consecutive=1
    // second six
    r = roll(s, 0, 6);
    if (!r.ok) throw new Error();
    m = move(r.value, 0, 0); // move token0 again on second six
    if (!m.ok) throw new Error();
    s = m.value; // consecutive=2, token0 progress0 (moved +0 on entry... token already at 0; second six moves token0 +6!)
    // token0 moved +6 on second six -> progress6
    expect(s.players[0]?.tokens[0]?.progress).toBe(6);
    expect(s.turn.consecutiveSixes).toBe(2);
    // third consecutive six in same turn
    const before = s.players[0]?.tokens[0]?.progress;
    const third = roll(s, 0, 6);
    expect(third.ok).toBe(true);
    if (!third.ok) return;
    expect(third.value.turn.seat).toBe(1); // turn ends
    expect(third.value.turn.phase).toBe("ROLL");
    expect(third.value.turn.consecutiveSixes).toBe(0);
    expect(third.value.players[0]?.tokens[0]?.progress).toBe(before); // no move applied on third six
  });

  it("consecutive count resets on non-six", () => {
    let s = enteredPlayer(); // consecutive=1
    const r = roll(s, 0, 3); // non-six
    if (!r.ok) throw new Error();
    s = r.value;
    expect(s.turn.consecutiveSixes).toBe(0);
  });
});

describe("illegal action rejection + match sequence", () => {
  it("rejects move in ROLL phase / roll in MOVE phase / illegal token", () => {
    const s = classic();
    expect(move(s, 0, 0).ok).toBe(false); // phase ROLL
    const rolled = roll(s, 0, 6);
    if (!rolled.ok) throw new Error();
    expect(roll(rolled.value, 0, 6).ok).toBe(false); // phase MOVE
    expect(move(rolled.value, 0, 0).ok).toBe(true); // valid
  });

  it("matchSequence increments on applied roll/move/skip; stale seq rejected", () => {
    const s = classic();
    const seq0 = s.matchSequence;
    const r = applyRoll(s, { type: "ROLL", seat: 0, roll: 6, seq: seq0 });
    if (!r.ok) throw new Error();
    expect(r.value.matchSequence).toBe(seq0 + 1);
    const stale = applyMove(r.value, {
      type: "MOVE",
      seat: 0,
      tokenId: 0,
      seq: seq0,
    }); // stale
    expect(stale.ok).toBe(false);
    const m = applyMove(r.value, {
      type: "MOVE",
      seat: 0,
      tokenId: 0,
      seq: r.value.matchSequence,
    });
    if (!m.ok) throw new Error();
    expect(m.value.matchSequence).toBe(seq0 + 2);
  });
});

describe("timeout hook", () => {
  it("applySkip advances turn deterministically", () => {
    const s = classic(4);
    const r = applySkip(s, { type: "SKIP", seat: 0, reason: "TIMEOUT" });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.turn.seat).toBe(1);
    expect(r.value.turn.phase).toBe("ROLL");
    expect(r.value.matchSequence).toBe(s.matchSequence + 1);
    expect(applySkip(s, { type: "SKIP", seat: 1, reason: "TIMEOUT" }).ok).toBe(
      false,
    ); // not your turn
  });
});
