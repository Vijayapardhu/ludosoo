/**
 * @ludo/game-engine — pure, deterministic Ludo rules (Sprint 1 fills this in).
 * NO Firebase, networking, UI, or randomness inside. Server supplies dice.
 * Sprint 0.2 scaffold: package boundary + version marker only. No game logic yet.
 */
export const ENGINE_PACKAGE = "@ludo/game-engine" as const;
export const ENGINE_VERSION = "0.0.0" as const;

/** Placeholder proving the package builds/tests; replaced by ruleset model in Sprint 1.1. */
export function isEngineScaffolded(): boolean {
  return true;
}
