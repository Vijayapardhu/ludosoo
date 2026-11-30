/** Versioned ruleset configuration. Board/path data, not hard-coded scattered constants. See docs/rulesets/. */
import type { RulesetId } from "./types.js";

export type MatchEndMode = "full-standings"; // approved ADR-0005
export type ExtraTurnPolicy = {
  readonly onSix: boolean;
  readonly onCapture: boolean;
  readonly onEntry: boolean;
};

export interface Ruleset {
  readonly rulesetId: RulesetId;
  readonly version: string;
  readonly playerCounts: readonly number[]; // allowed; classic [2,3,4]; extended [6]/[8]
  readonly tokensPerPlayer: number;
  readonly trackLength: number; // shared squares; classic 52 ALWAYS; extended 13*N
  readonly sectorLength: number; // 13
  readonly homeColumnLength: number; // 5
  readonly totalDistance: number; // trackLength + homeColumnLength; classic 57
  readonly startSquares: readonly number[]; // all possible; occupied first-N; seat i -> startSquares[i]
  readonly starSquares: readonly number[]; // safe stars; classic 4 always; extended N
  readonly entryRoll: number; // 6
  readonly extraTurn: ExtraTurnPolicy; // classic onSix only (approved); onEntry implied by onSix+entryRoll... kept explicit
  readonly threeSixesNoMove: boolean; // 3rd consecutive six in a turn: no move + end turn
  readonly exactFinish: boolean; // true
  readonly matchEndMode: MatchEndMode;
  readonly turnTimeoutMs: number; // 30000
  readonly reconnectGraceMs: number; // 60000
  readonly boardGeometry: "classic-4p-standard" | "radial-sector-13"; // rendering hint; engine path-independent
}

/** Safe squares for a match with `playerCount` occupied seats: occupied starts + stars. */
export function safeSquares(
  ruleset: Ruleset,
  playerCount: number,
): readonly number[] {
  const occupied = ruleset.startSquares.slice(0, playerCount);
  return [...new Set([...occupied, ...ruleset.starSquares])].sort(
    (a, b) => a - b,
  );
}

const CLASSIC_TRACK = 52;
const CLASSIC_STARTS = [0, 13, 26, 39] as const;
const CLASSIC_STARS = [8, 21, 34, 47] as const;

export const CLASSIC_V1: Ruleset = {
  rulesetId: "classic-v1",
  version: "classic-v1",
  playerCounts: [2, 3, 4],
  tokensPerPlayer: 4,
  trackLength: CLASSIC_TRACK, // standard four-player board ALWAYS
  sectorLength: 13,
  homeColumnLength: 5,
  totalDistance: CLASSIC_TRACK + 5, // 57
  startSquares: [...CLASSIC_STARTS],
  starSquares: [...CLASSIC_STARS], // 4 stars always safe
  entryRoll: 6,
  extraTurn: { onSix: true, onCapture: false, onEntry: true }, // onEntry inherits six (entry requires 6)
  threeSixesNoMove: true,
  exactFinish: true,
  matchEndMode: "full-standings",
  turnTimeoutMs: 30000,
  reconnectGraceMs: 60000,
  boardGeometry: "classic-4p-standard",
};

function extended(
  playerCount: number,
  rulesetId: RulesetId,
  version: string,
): Ruleset {
  const trackLength = 13 * playerCount;
  const starts = Array.from({ length: playerCount }, (_, i) => i * 13);
  const stars = starts.map((s) => (s + 8) % trackLength);
  return {
    rulesetId,
    version,
    playerCounts: [playerCount],
    tokensPerPlayer: 4,
    trackLength,
    sectorLength: 13,
    homeColumnLength: 5,
    totalDistance: trackLength + 5,
    startSquares: starts,
    starSquares: stars,
    entryRoll: 6,
    extraTurn: { onSix: true, onCapture: false, onEntry: true },
    threeSixesNoMove: true,
    exactFinish: true,
    matchEndMode: "full-standings",
    turnTimeoutMs: 30000,
    reconnectGraceMs: 60000,
    boardGeometry: "radial-sector-13",
  };
}

export const EXTENDED_6P_V1: Ruleset = extended(
  6,
  "extended-6p-v1",
  "extended-6p-v1",
); // L=78 total=83 12 safe
export const EXTENDED_8P_V1: Ruleset = extended(
  8,
  "extended-8p-v1",
  "extended-8p-v1",
); // L=104 total=109 16 safe

// Option C: 5-player on 6p board (6-sector L=78, 1 unused sector).
export const EXTENDED_5P_ON_6P: Ruleset = {
  ...extended(6, "extended-5p-on-6p", "extended-5p-on-6p"),
  playerCounts: [5],
};
// Option C: 7-player on 8p board (8-sector L=104, 1 unused sector).
export const EXTENDED_7P_ON_8P: Ruleset = {
  ...extended(8, "extended-7p-on-8p", "extended-7p-on-8p"),
  playerCounts: [7],
};

export const RULESETS: Readonly<Record<RulesetId, Ruleset>> = {
  "classic-v1": CLASSIC_V1,
  "extended-6p-v1": EXTENDED_6P_V1,
  "extended-8p-v1": EXTENDED_8P_V1,
  "extended-5p-on-6p": EXTENDED_5P_ON_6P,
  "extended-7p-on-8p": EXTENDED_7P_ON_8P,
};

export function getRuleset(id: RulesetId): Ruleset | undefined {
  return RULESETS[id];
}
