/**
 * Sprint 1.2 — dice + turns + legal moves. Pure. No randomness: `roll` is server-provided input.
 * ROLL -> (MOVE | auto-advance) -> next turn. Extra turn on six. Three-consecutive-sixes no-move + end.
 * Capture / safe squares / win NOT applied here (Sprint 1.3). Home-column + exact-finish movement supported.
 */
import {
  BASE_PROGRESS,
  type MatchState,
  type Player,
  type TurnPhase,
} from "./types.js";
import { err, type EngineResult } from "./errors.js";
import { getRuleset, safeSquares, type Ruleset } from "./ruleset.js";
import { finalizeMatch, isMatchComplete, recordFinish } from "./standings.js";

export const MIN_ROLL = 1;
export const MAX_ROLL = 6;

export interface RollAction {
  readonly type: "ROLL";
  readonly seat: number;
  /** Dice value 1-6. Server-provided; engine validates range, never generates. */
  readonly roll?: number;
  readonly seq?: number; // if provided must equal state.matchSequence (stale rejection)
  readonly actionId?: string; // recorded by caller; server dedups (Sprint 3); engine checks seq
}

export interface MoveAction {
  readonly type: "MOVE";
  readonly seat: number;
  readonly tokenId: number;
  readonly seq?: number;
  readonly actionId?: string;
}

/** Timeout hook (Sprint 3 applies timers; Sprint 1.3 auto-move policy). Skip current turn. */
export interface SkipAction {
  readonly type: "SKIP";
  readonly seat: number;
  readonly reason: "TIMEOUT" | "DISCONNECTED" | "NO_LEGAL_MOVE";
  readonly seq?: number;
}

function rulesetFor(state: MatchState): Ruleset {
  const r = getRuleset(state.rulesetId);
  if (!r) throw new Error(`unknown ruleset ${state.rulesetId}`); // should never happen for constructed states
  return r;
}

function isFinished(progress: number, totalDistance: number): boolean {
  return progress >= totalDistance;
}

/** Shared-track square for a token, or null if in base/finished/home. */
export function tokenTrackSquare(
  state: MatchState,
  player: Player,
  tokenProgress: number,
): number | null {
  const ruleset = rulesetFor(state);
  if (tokenProgress < 0 || tokenProgress >= ruleset.trackLength) return null;
  const start = ruleset.startSquares[player.seat] ?? 0;
  return (start + tokenProgress) % ruleset.trackLength;
}

/** Legal token ids for `player` given `roll`, per approved classic-v1 (occupancy/safe added Sprint 1.3). */
export function legalMoves(
  state: MatchState,
  seat: number,
  roll: number,
): readonly number[] {
  const player = state.players.find((p) => p.seat === seat);
  if (!player || player.forfeited) return [];
  if (!Number.isInteger(roll) || roll < MIN_ROLL || roll > MAX_ROLL) return [];
  const legal: number[] = [];
  for (const token of player.tokens) {
    if (isLegalMove(state, seat, token.id, roll)) legal.push(token.id);
  }
  // canonical order: token id ascending (also auto-play order)
  legal.sort((a, b) => a - b);
  return legal;
}

/** Is moving `tokenId` for `seat` by `roll` legal now? (occupancy/safe/capture enforcement Sprint 1.3) */
export function isLegalMove(
  state: MatchState,
  seat: number,
  tokenId: number,
  roll: number,
): boolean {
  const ruleset = rulesetFor(state);
  const player = state.players.find((p) => p.seat === seat);
  if (!player || player.forfeited) return false;
  if (!Number.isInteger(roll) || roll < MIN_ROLL || roll > MAX_ROLL)
    return false;
  const token = player.tokens.find((t) => t.id === tokenId);
  if (!token) return false;
  if (isFinished(token.progress, ruleset.totalDistance)) return false;

  if (token.progress === BASE_PROGRESS) {
    // entry: requires entryRoll; enters at progress 0; does NOT advance on this roll
    return roll === ruleset.entryRoll;
  }
  const newProgress = token.progress + roll;
  if (ruleset.exactFinish) return newProgress <= ruleset.totalDistance;
  return newProgress <= ruleset.totalDistance; // no overshoot in classic-v1; overshoot never allowed
}

function checkSeq(
  state: MatchState,
  seq: number | undefined,
): EngineResult<MatchState> | null {
  if (seq !== undefined && seq !== state.matchSequence)
    return err(
      "STALE_SEQUENCE",
      `seq ${seq} != matchSequence ${state.matchSequence}`,
    );
  return null;
}

function requireTurn(
  state: MatchState,
  seat: number,
  phase: TurnPhase,
): EngineResult<MatchState> | null {
  if (state.status !== "IN_PROGRESS")
    return err("INVALID_STATE", "match not in progress");
  if (state.turn.seat !== seat)
    return err("NOT_YOUR_TURN", `not seat ${seat}'s turn`);
  const player = state.players.find((p) => p.seat === seat);
  if (!player || player.forfeited)
    return err("NOT_YOUR_TURN", "seat not active");
  if (state.turn.phase !== phase)
    return err(
      "WRONG_PHASE",
      `expected phase ${phase}, got ${state.turn.phase}`,
    );
  return null;
}

function nextSeat(state: MatchState, fromSeat: number): number {
  const n = state.playerCount;
  for (let step = 1; step <= n; step++) {
    const seat = (fromSeat + step) % n;
    const p = state.players.find((q) => q.seat === seat);
    if (p && !p.forfeited) return seat;
  }
  return fromSeat;
}

function withPlayer(
  state: MatchState,
  seat: number,
  fn: (p: Player) => Player,
): Player[] {
  return state.players.map((p) => (p.seat === seat ? fn(p) : p));
}

/** Apply a server-provided roll. */
export function applyRoll(
  state: MatchState,
  action: RollAction,
): EngineResult<MatchState> {
  const seqErr = checkSeq(state, action.seq);
  if (seqErr) return seqErr;
  const turnErr = requireTurn(state, action.seat, "ROLL");
  if (turnErr) return turnErr;

  const roll = action.roll;
  if (
    roll === undefined ||
    !Number.isInteger(roll) ||
    roll < MIN_ROLL ||
    roll > MAX_ROLL
  )
    return err(
      "INVALID_ACTION",
      `roll must be integer ${MIN_ROLL}..${MAX_ROLL}`,
    );

  const ruleset = rulesetFor(state);
  const isSix = roll === ruleset.entryRoll; // entryRoll=6; six bonus is ruleset-configured
  const consecutive = isSix ? state.turn.consecutiveSixes + 1 : 0; // consecutive sixes; non-six breaks streak
  const seq = state.matchSequence + 1;

  // Three consecutive sixes in a turn: no move + end turn.
  if (isSix && ruleset.threeSixesNoMove && consecutive >= 3) {
    return { ok: true, value: endTurn(state, action.seat, seq) };
  }

  const moves = legalMoves(state, action.seat, roll);
  if (moves.length === 0) {
    // No legal move. A rolled six grants no extra turn when nothing can move (classic-v1); turn passes.
    return { ok: true, value: endTurn(state, action.seat, seq) };
  }

  // phase -> MOVE; remember roll; carry consecutive sixes count for this turn.
  return {
    ok: true,
    value: {
      ...state,
      matchSequence: seq,
      turn: {
        seat: action.seat,
        phase: "MOVE",
        consecutiveSixes: consecutive,
        roll,
      },
    },
  };
}

/** Apply a token move for the current roll. */
export function applyMove(
  state: MatchState,
  action: MoveAction,
): EngineResult<MatchState> {
  const seqErr = checkSeq(state, action.seq);
  if (seqErr) return seqErr;
  const turnErr = requireTurn(state, action.seat, "MOVE");
  if (turnErr) return turnErr;

  const roll = state.turn.roll;
  if (roll === null) return err("WRONG_PHASE", "no roll in progress");
  if (!Number.isInteger(action.tokenId))
    return err("INVALID_ACTION", "tokenId must be integer");
  if (!isLegalMove(state, action.seat, action.tokenId, roll))
    return err(
      "ILLEGAL_MOVE",
      `token ${action.tokenId} cannot move by ${roll}`,
    );

  const ruleset = rulesetFor(state);
  const player = state.players.find((p) => p.seat === action.seat);
  if (!player) return err("NOT_YOUR_TURN", "seat not active");

  const token = player.tokens.find((t) => t.id === action.tokenId);
  if (!token) return err("ILLEGAL_MOVE", "no such token");

  let newProgress: number;
  if (token.progress === BASE_PROGRESS) {
    newProgress = 0; // entry onto own start; entry roll not applied
  } else {
    newProgress = token.progress + roll;
    if (newProgress > ruleset.totalDistance)
      return err("ILLEGAL_MOVE", "overshoot finish");
  }

  let newPlayers = withPlayer(state, action.seat, (p) => ({
    ...p,
    tokens: p.tokens.map((t) =>
      t.id === action.tokenId ? { ...t, progress: newProgress } : t,
    ),
  }));

  // Sprint 1.3: capture + safe squares. Landing on shared non-safe square occupied by opponent(s) -> capture to base.
  const landing = landingSquare(state, action.seat, newProgress);
  let capturedAny = false;
  if (
    landing !== null &&
    !safeSquares(ruleset, state.playerCount).includes(landing)
  ) {
    newPlayers = newPlayers.map((p) =>
      p.seat === action.seat
        ? p
        : {
            ...p,
            tokens: p.tokens.map((t) => {
              if (tokenTrackSquare(state, p, t.progress) !== landing) return t;
              capturedAny = true;
              return { ...t, progress: BASE_PROGRESS };
            }),
          },
    );
  }

  // Sprint 1.3: finishing token recorded; match ends under full-standings.
  const movedState: MatchState = { ...state, players: newPlayers };
  const finishedState =
    newProgress >= ruleset.totalDistance
      ? recordFinish(movedState, action.seat)
      : movedState;

  const rolledSix = roll === ruleset.entryRoll;
  const consecutive = state.turn.consecutiveSixes; // already counted at applyRoll
  const seq = state.matchSequence + 1;

  const completed = isMatchComplete(finishedState);
  const base = finalizeMatch(finishedState);

  if (
    !completed &&
    ((rolledSix && ruleset.extraTurn.onSix) ||
      (capturedAny && ruleset.extraTurn.onCapture))
  ) {
    // extra turn: same seat, back to ROLL, consecutive count preserved within this turn
    return {
      ok: true,
      value: {
        ...base,
        matchSequence: seq,
        turn: {
          seat: action.seat,
          phase: "ROLL",
          consecutiveSixes: consecutive,
          roll: null,
        },
      },
    };
  }
  return {
    ok: true,
    value: { ...endTurn(base, action.seat, seq) },
  };
}

/** Timeout / disconnect hook (Sprint 1.2 hook; timers + auto-play policy Sprint 1.3/3). */
export function applySkip(
  state: MatchState,
  action: SkipAction,
): EngineResult<MatchState> {
  const seqErr = checkSeq(state, action.seq);
  if (seqErr) return seqErr;
  if (state.status !== "IN_PROGRESS")
    return err("INVALID_STATE", "match not in progress");
  if (state.turn.seat !== action.seat)
    return err("NOT_YOUR_TURN", `not seat ${action.seat}'s turn`);
  return {
    ok: true,
    value: endTurn(state, action.seat, state.matchSequence + 1),
  };
}

/** Shared-track square a token at `progress` would occupy for `seat`, or null if base/home/finished. */
function landingSquare(
  state: MatchState,
  seat: number,
  progress: number,
): number | null {
  const ruleset = rulesetFor(state);
  if (progress < 0 || progress >= ruleset.trackLength) return null;
  const start = ruleset.startSquares[seat] ?? 0;
  return (start + progress) % ruleset.trackLength;
}

function endTurn(state: MatchState, seat: number, seq: number): MatchState {
  return {
    ...state,
    matchSequence: seq,
    turn: {
      seat: nextSeat(state, seat),
      phase: "ROLL",
      consecutiveSixes: 0,
      roll: null,
    },
  };
}

export type EngineAction = RollAction | MoveAction | SkipAction;
