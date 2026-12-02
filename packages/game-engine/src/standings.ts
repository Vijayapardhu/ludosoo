/** Sprint 1.3 — win + `full-standings` placement (ADR-0005), forfeit. Pure. */
import type { MatchState } from "./types.js";
import { err, type EngineResult } from "./errors.js";
import { getRuleset } from "./ruleset.js";

export function playerFinished(state: MatchState, seat: number): boolean {
  const ruleset = getRuleset(state.rulesetId);
  if (!ruleset) return false;
  const p = state.players.find((q) => q.seat === seat);
  return !!p && p.tokens.every((t) => t.progress >= ruleset.totalDistance);
}

/** Record placement + completion. `placements` = finish order (seats); forfeited appended last. */
export function recordFinish(state: MatchState, seat: number): MatchState {
  if (state.placements.includes(seat)) return state;
  const placements = [...state.placements, seat];
  return { ...state, placements };
}

/**
 * full-standings: match ends when every non-forfeited seat has finished all
 * tokens, or when at most one non-forfeited seat is still active (everyone
 * else left) — the remaining player takes 1st and the match ends immediately.
 */
export function isMatchComplete(state: MatchState): boolean {
  const active = state.players.filter((p) => !p.forfeited);
  if (active.length <= 1) return true;
  return active.every((p) => playerFinished(state, p.seat));
}

/** Final ordered standings (1st first). Finished in order; forfeited last (by leave order). */
export function finalStandings(state: MatchState): readonly number[] {
  const activeFinished = state.placements.filter(
    (s) => state.players.find((p) => p.seat === s)?.forfeited !== true,
  );
  const forfeited = state.players.filter((p) => p.forfeited).map((p) => p.seat);
  // any active-but-not-finished seats (shouldn't happen when complete) appended by seat order
  const finishedSet = new Set(activeFinished);
  const rest = state.players
    .filter((p) => !p.forfeited && !finishedSet.has(p.seat))
    .map((p) => p.seat)
    .sort((a, b) => a - b);
  return [...activeFinished, ...rest, ...forfeited];
}

/** Apply match completion after a change. */
export function finalizeMatch(state: MatchState): MatchState {
  return isMatchComplete(state) ? { ...state, status: "COMPLETED" } : state;
}

/** Explicit leave/forfeit (ADR-0003/0005). Forfeited removed; match completes when remaining finish. */
export function applyForfeit(
  state: MatchState,
  seat: number,
): EngineResult<MatchState> {
  if (state.status !== "IN_PROGRESS")
    return err("INVALID_STATE", "match not in progress");
  const player = state.players.find((p) => p.seat === seat);
  if (!player) return err("INVALID_ACTION", "no such seat");
  if (player.forfeited) return err("INVALID_ACTION", "already forfeited");

  const players = state.players.map((p) =>
    p.seat === seat ? { ...p, forfeited: true } : p,
  );
  let next: MatchState = { ...state, players };

  // if forfeiting seat was current turn, advance
  if (next.turn.seat === seat) {
    const n = next.playerCount;
    let advanced = seat;
    for (let step = 1; step <= n; step++) {
      const s = (seat + step) % n;
      const p = players.find((q) => q.seat === s);
      if (p && !p.forfeited) {
        advanced = s;
        break;
      }
    }
    next = {
      ...next,
      turn: { seat: advanced, phase: "ROLL", consecutiveSixes: 0, roll: null },
    };
  }

  next = finalizeMatch(next);
  return { ok: true, value: next };
}
