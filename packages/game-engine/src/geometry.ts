/** Sprint 1.3 — board-geometry validation for versioned rulesets (SRS §5.2; approved extended modes). */
import { ok, err, type ValidationResult } from "./errors.js";
import { safeSquares, type Ruleset } from "./ruleset.js";

export function validateRulesetGeometry(
  r: Ruleset,
  playerCount?: number,
): ValidationResult {
  const n = playerCount ?? r.playerCounts[0] ?? 0;
  const occupied = r.startSquares.slice(0, n);
  const trackOK =
    r.boardGeometry === "classic-4p-standard"
      ? r.trackLength === r.sectorLength * 4 // standard four-player board always
      : r.trackLength === r.sectorLength * n; // radial-sector-13 extended: 13 per player

  const checks: Array<[boolean, string]> = [
    [r.trackLength > 0, "trackLength>0"],
    [trackOK, "track length matches board geometry"],
    [r.trackLength % r.sectorLength === 0, "sector divides track"],
    [r.homeColumnLength === 5, "homeColumnLength==5"],
    [
      r.totalDistance === r.trackLength + r.homeColumnLength,
      "totalDistance==track+home",
    ],
    [r.tokensPerPlayer === 4, "tokensPerPlayer==4"],
    [r.entryRoll === 6, "entryRoll==6"],
    [new Set(occupied).size === n, "unique starts"],
    [
      occupied.every((s, i) => s === i * r.sectorLength),
      "starts equally spaced i*sector",
    ],
    [occupied.every((s) => s >= 0 && s < r.trackLength), "starts in range"],
    [safeSquares(r, n).length >= n, "safe squares valid"],
    [
      r.starSquares.every(
        (s) => s >= 0 && s < r.trackLength && !occupied.includes(s),
      ),
      "stars valid + distinct from starts",
    ],
    [r.playerCounts.includes(n), "playerCount allowed"],
  ];
  const failed = checks.filter(([pass]) => !pass).map(([, name]) => name);
  return failed.length === 0
    ? ok()
    : err("INVALID_STATE", `geometry invalid: ${failed.join("; ")}`);
}
