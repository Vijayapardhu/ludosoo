/**
 * Core engine types — pure, serializable. No Firebase/WS/UI. No randomness.
 * `progress`: -1 base; 0..trackLength-1 shared; trackLength..trackLength+home-1 home; ==totalDistance finished.
 */
export const BASE_PROGRESS = -1 as const;

export type MatchStatus = "IN_PROGRESS" | "COMPLETED";
export type TurnPhase = "ROLL" | "MOVE";

export type RulesetId =
  | "classic-v1"
  | "extended-6p-v1"
  | "extended-8p-v1"
  | "extended-5p-on-6p"
  | "extended-7p-on-8p";

export interface Token {
  readonly id: number;
  readonly progress: number; // BASE_PROGRESS (-1) .. totalDistance
}

export interface Player {
  readonly id: string; // server-provided identity (e.g. Firebase UID); engine does not verify
  readonly seat: number;
  readonly tokens: readonly Token[];
  readonly forfeited: boolean;
}

export interface Turn {
  readonly seat: number;
  readonly phase: TurnPhase;
  readonly consecutiveSixes: number; // within current turn
  readonly roll: number | null; // current roll when phase==='MOVE'
}

export interface MatchState {
  readonly rulesetId: RulesetId;
  readonly rulesetVersion: string;
  readonly playerCount: number;
  readonly players: readonly Player[];
  readonly turn: Turn;
  readonly status: MatchStatus;
  readonly matchSequence: number; // monotonic; replay/ordering (FR-DICE-05); no events yet in 1.1
  readonly placements: readonly number[]; // seats in finish order (full-standings); empty until players finish
}

export interface MatchConfig {
  readonly rulesetId: RulesetId;
  readonly playerIds: readonly string[]; // ordered; seat = index
}
