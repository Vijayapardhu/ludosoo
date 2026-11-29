/** Deterministic state serialization. Sorted keys; players by seat; tokens by id. Round-trip safe. */
import type { MatchState, Player, Token } from "./types.js";
import { err, type EngineResult } from "./errors.js";

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(value as Record<string, unknown>).sort()) {
      out[k] = sortKeys((value as Record<string, unknown>)[k]);
    }
    return out;
  }
  return value;
}

function canonicalPlayer(p: Player): Player {
  return {
    id: p.id,
    seat: p.seat,
    forfeited: p.forfeited,
    tokens: [...p.tokens].sort((a, b) => a.id - b.id),
  };
}

/** Canonical MatchState: players by seat, tokens by id. */
export function canonicalize(state: MatchState): MatchState {
  return {
    ...state,
    players: [...state.players]
      .sort((a, b) => a.seat - b.seat)
      .map(canonicalPlayer),
  };
}

export function serializeMatch(state: MatchState): string {
  return JSON.stringify(sortKeys(canonicalize(state)));
}

export function deserializeMatch(json: string): EngineResult<MatchState> {
  try {
    const parsed = JSON.parse(json) as unknown;
    if (!isMatchState(parsed))
      return err("SERIALIZATION_ERROR", "not a valid MatchState");
    return { ok: true, value: canonicalize(parsed) };
  } catch (e) {
    return err("SERIALIZATION_ERROR", `parse failed: ${(e as Error).message}`);
  }
}

function isToken(t: unknown): t is Token {
  return (
    !!t &&
    typeof t === "object" &&
    typeof (t as Token).id === "number" &&
    typeof (t as Token).progress === "number"
  );
}
function isPlayer(p: unknown): p is Player {
  const q = p as Player;
  return (
    !!p &&
    typeof p === "object" &&
    typeof q.id === "string" &&
    typeof q.seat === "number" &&
    typeof q.forfeited === "boolean" &&
    Array.isArray(q.tokens) &&
    q.tokens.every(isToken)
  );
}
function isMatchState(s: unknown): s is MatchState {
  const m = s as MatchState;
  return (
    !!s &&
    typeof s === "object" &&
    typeof m.rulesetId === "string" &&
    typeof m.rulesetVersion === "string" &&
    typeof m.playerCount === "number" &&
    Array.isArray(m.players) &&
    m.players.every(isPlayer) &&
    !!m.turn &&
    typeof m.turn.seat === "number" &&
    (m.turn.phase === "ROLL" || m.turn.phase === "MOVE") &&
    typeof m.turn.consecutiveSixes === "number" &&
    (m.turn.roll === null || typeof m.turn.roll === "number") &&
    (m.status === "IN_PROGRESS" || m.status === "COMPLETED") &&
    typeof m.matchSequence === "number" &&
    Array.isArray(m.placements)
  );
}
