/**
 * Sprint 6.1 - Result validation + persist logic (trusted server code).
 * Firebase Admin SDK bypasses Security Rules; app logic enforces validity:
 *   - Match must be COMPLETED before persisting result.
 *   - All non-forfeited players must have finished all tokens, unless the match
 *     ended because forfeits left a single player (1v1 leaver-win).
 *   - Standings cover every seat exactly once, forfeited seats last.
 *   - Idempotent: writing the same result twice is a no-op.
 *
 * Leavers (ADR-0015): a player who leaves forfeits and is treated as a loser.
 * Their loss is recorded immediately on leave and rewritten (same matchHistory
 * document) with the final standings when the match completes.
 */
import { finalStandings, getRuleset } from "@ludo/game-engine";
import type { MatchState } from "@ludo/game-engine";
import { firestoreResults } from "./firestore-results.js";

export interface PersistResult {
  readonly written: boolean;
  readonly matchId: string;
  readonly idempotencyKey: string;
}

/** One participant's row in the final standings. */
export interface ResultRow {
  readonly uid: string;
  readonly seat: number;
  /** 1-based finishing place; forfeited seats are last. */
  readonly placement: number;
  readonly forfeited: boolean;
}

/** Ordered standings rows (1st first) covering every seat, forfeited last. */
export function resultRows(state: MatchState): readonly ResultRow[] {
  return finalStandings(state).flatMap((seat, index) => {
    const player = state.players.find((p) => p.seat === seat);
    if (!player) return [];
    return [
      {
        uid: player.id,
        seat,
        placement: index + 1,
        forfeited: player.forfeited === true,
      },
    ];
  });
}

/** Validate match state is complete and result data is well-formed. */
export function validateMatchComplete(state: MatchState): boolean {
  const ruleset = getRuleset(state.rulesetId);
  if (!ruleset) return false;
  if (state.status !== "COMPLETED") return false;

  const activePlayers = state.players.filter((p) => !p.forfeited);
  if (activePlayers.length === 0) return false;

  // Every remaining player must have finished, unless forfeits ended the
  // match with a single player left (they take 1st immediately).
  const allFinished = activePlayers.every((p) =>
    p.tokens.every((t) => t.progress >= ruleset.totalDistance),
  );
  if (!allFinished && activePlayers.length > 1) return false;

  // Standings must cover every seat exactly once (forfeited seats last).
  const standings = finalStandings(state);
  if (standings.length !== state.players.length) return false;
  const seen = new Set(standings);
  if (seen.size !== state.players.length) return false;
  for (const player of state.players) {
    if (!seen.has(player.seat)) return false;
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
  const rows = resultRows(state);

  const written = await firestoreResults.persistMatchResult(
    matchId,
    state.rulesetId,
    state.rulesetVersion,
    state.playerCount,
    rows.map((row) => row.seat),
    participantUids,
    completedAt,
  );

  // Record match history for every participant, leavers included (a loss).
  for (const row of rows) {
    await firestoreResults.recordMatchHistory(
      matchId,
      row.uid,
      row.seat,
      row.placement,
      completedAt,
      row.forfeited,
    );
  }

  return {
    written,
    matchId,
    idempotencyKey: `${matchId}:${state.rulesetVersion}:1`,
  };
}

/**
 * Record a leaving player's loss immediately, without waiting for the rest of
 * the match to finish. The document id is the matchId, so the final persist
 * overwrites the same row instead of duplicating it.
 */
export async function recordForfeitLoss(
  matchId: string,
  state: MatchState,
  seat: number,
): Promise<void> {
  const row = resultRows(state).find((r) => r.seat === seat);
  if (!row) return;
  await firestoreResults.recordMatchHistory(
    matchId,
    row.uid,
    row.seat,
    row.placement,
    Date.now(),
    true,
  );
}
