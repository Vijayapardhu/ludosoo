/** Sprint 1.3 — deterministic replay. Same initial state + ordered actions => identical final state. */
import type { MatchState } from "./types.js";
import { err, type EngineResult } from "./errors.js";
import {
  applyMove,
  applyRoll,
  applySkip,
  type EngineAction,
} from "./actions.js";
import { applyForfeit } from "./standings.js";

/** Apply a recorded ordered action sequence. `seq` (if present) validated against running matchSequence. */
export function replay(
  initial: MatchState,
  actions: readonly EngineAction[],
): EngineResult<MatchState> {
  let state = initial;
  for (let i = 0; i < actions.length; i++) {
    const a = actions[i];
    if (!a) return err("INVALID_ACTION", `action[${i}] missing`);
    let result: EngineResult<MatchState>;
    if (a.type === "ROLL") result = applyRoll(state, a);
    else if (a.type === "MOVE") result = applyMove(state, a);
    else result = applySkip(state, a);
    if (!result.ok)
      return {
        ok: false,
        error: {
          ...result.error,
          message: `action[${i}] ${result.error.code}: ${result.error.message}`,
        },
      };
    state = result.value;
  }
  return { ok: true, value: state };
}

/** Replay including explicit forfeits recorded inline (kept separate type). */
export function replayForfeit(
  initial: MatchState,
  actions: readonly (EngineAction | { type: "FORFEIT"; seat: number })[],
): EngineResult<MatchState> {
  let state = initial;
  for (const a of actions) {
    let result: EngineResult<MatchState>;
    if (a.type === "FORFEIT") result = applyForfeit(state, a.seat);
    else if (a.type === "ROLL") result = applyRoll(state, a);
    else if (a.type === "MOVE") result = applyMove(state, a);
    else result = applySkip(state, a);
    if (!result.ok) return result;
    state = result.value;
  }
  return { ok: true, value: state };
}
