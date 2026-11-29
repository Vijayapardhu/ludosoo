/**
 * Sprint 6.1 — Result validation + persist logic (trusted server code).
 * Firebase Admin SDK bypasses Security Rules; app logic enforces validity:
 *   - Match must be COMPLETED before persisting result.
 *   - All non-forfeited players must have finished all tokens.
 *   - Placements must cover all non-forfeited seats exactly once.
 *   - Idempotent: writing the same result twice is a no-op.
 */
import { getRuleset } from "@ludo/game-engine";
import type { MatchState } from "@ludo/game-engine";
import { firestoreResults } from "./firestore-results.js";

export interface PersistResult {
  readonly written: boolean;
  readonly matchId: string;
  readonly idempotencyKey: string;
}

/** Validate match state is complete and result data is well-formed. */
export function validateMatchComplete(state: MatchState): boolean {
  const ruleset = getRuleset(state.rulesetId);
  if (!ruleset) return false;
  if (state.status !== "COMPLETED") return false;

  const activePlayers = state.players.filter((p) => !p.forfeited);
  if (activePlayers.length === 0) return false;

  // Every active player must have finished all tokens.
  const allFinished = activePlayers.every((p) =>
    p.tokens.every((t) => t.progress >= ruleset.totalDistance),
  );
  if (!allFinished) return false;

  // Placements must cover all non-forfeited seats exactly once.
  const placementSeats = new Set(state.placements);
  const expectedSeats = new Set(activePlayers.map((p) => p.seat));
  if (placementSeats.size !== expectedSeats.size) return false;
  for (const seat of expectedSeats) {
    if (!placementSeats.has(seat)) return false;
  }

  return true;
}

/**
 * Persist a completed match result exactly once (idempotent).
 * Validates match state before writing; returns whether the write occurred.
 */
export async function persistResult(
  matchId: string,
  state: MatchState,
): Promise<PersistResult> {
  if (!validateMatchComplete(state)) {
    throw new Error("match not complete: cannot persist result");
  }

  const ruleset = getRuleset(state.rulesetId);
  if (!ruleset) throw new Error(`unknown ruleset ${state.rulesetId}`);

  const participantUids = state.players.map((p) => p.id);
  const completedAt = Date.now();

  const written = await firestoreResults.persistMatchResult(
    matchId,
    state.rulesetId,
    state.rulesetVersion,
    state.playerCount,
    state.placements,
    participantUids,
    completedAt,
  );

  // Record match history for each participant.
  for (let seat = 0; seat < state.placements.length; seat++) {
    const player = state.players.find((p) => p.seat === seat);
    if (!player) continue;
    const placement = state.placements.indexOf(seat) + 1; // 1-based finish order
    await firestoreResults.recordMatchHistory(
      matchId,
      player.id,
      seat,
      placement,
      completedAt,
    );
  }

  return {
    written,
    matchId,
    idempotencyKey: `${matchId}:${state.rulesetVersion}:1`,
  };
}
