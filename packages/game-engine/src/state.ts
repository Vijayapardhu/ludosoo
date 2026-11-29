/** Match initialization + serialization. Pure. No randomness. */
import {
  BASE_PROGRESS,
  type MatchConfig,
  type MatchState,
  type Player,
  type Token,
} from "./types.js";
import { err, ok, type EngineResult, type ValidationResult } from "./errors.js";
import { getRuleset, type Ruleset } from "./ruleset.js";

function makeTokens(count: number): Token[] {
  return Array.from({ length: count }, (_, id) => ({
    id,
    progress: BASE_PROGRESS,
  }));
}

export function validatePlayerCount(
  ruleset: Ruleset,
  playerCount: number,
): ValidationResult {
  if (
    !Number.isInteger(playerCount) ||
    !ruleset.playerCounts.includes(playerCount)
  ) {
    return err(
      "INVALID_PLAYER_COUNT",
      `playerCount ${playerCount} not allowed for ${ruleset.rulesetId} (allowed ${ruleset.playerCounts.join(",")})`,
    );
  }
  return ok();
}

/** Initialize a match. `playerIds` ordered; seat=index; unique non-empty ids. No shuffling here (server, Sprint 3). */
export function createMatch(config: MatchConfig): EngineResult<MatchState> {
  const ruleset = getRuleset(config.rulesetId);
  if (!ruleset)
    return err("UNKNOWN_RULESET", `unknown ruleset ${config.rulesetId}`);

  const playerCount = config.playerIds.length;
  const countCheck = validatePlayerCount(ruleset, playerCount);
  if (!countCheck.ok) return { ok: false, error: countCheck.error };

  const ids = config.playerIds;
  if (ids.some((id) => typeof id !== "string" || id.length === 0))
    return err("INVALID_PLAYERS", "player ids must be non-empty strings");
  if (new Set(ids).size !== ids.length)
    return err("INVALID_PLAYERS", "player ids must be unique");

  const players: Player[] = ids.map((id, seat) => ({
    id,
    seat,
    tokens: makeTokens(ruleset.tokensPerPlayer),
    forfeited: false,
  }));

  const state: MatchState = {
    rulesetId: ruleset.rulesetId,
    rulesetVersion: ruleset.version,
    playerCount,
    players,
    turn: { seat: 0, phase: "ROLL", consecutiveSixes: 0, roll: null },
    status: "IN_PROGRESS",
    matchSequence: 0,
    placements: [],
  };
  return { ok: true, value: state };
}
