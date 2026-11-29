/** Engine error types + action validation results (Sprint 1.1 defines; Sprint 1.2 uses for moves). */

export type EngineErrorCode =
  | "UNKNOWN_RULESET"
  | "INVALID_PLAYER_COUNT"
  | "INVALID_PLAYERS"
  | "INVALID_STATE"
  | "INVALID_ACTION"
  | "ILLEGAL_MOVE"
  | "NOT_YOUR_TURN"
  | "WRONG_PHASE"
  | "DUPLICATE_ACTION"
  | "STALE_SEQUENCE"
  | "SERIALIZATION_ERROR";

export interface EngineError {
  readonly code: EngineErrorCode;
  readonly message: string;
}

export type ValidationResult =
  { readonly ok: true } | { readonly ok: false; readonly error: EngineError };

export function ok(): ValidationResult {
  return { ok: true };
}
export function err(
  code: EngineErrorCode,
  message: string,
): { ok: false; error: EngineError } {
  return { ok: false, error: { code, message } };
}

/** Result of an engine operation. */
export type EngineResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: EngineError };
