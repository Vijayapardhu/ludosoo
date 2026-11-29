/**
 * @ludo/game-engine — pure, deterministic Ludo rules. No Firebase, networking, UI, or randomness.
 * Server supplies dice; engine validates. Versioned rulesets. Sprint 1.1: state + ruleset + serialization.
 */
export const ENGINE_PACKAGE = "@ludo/game-engine" as const;
export const ENGINE_VERSION = "0.1.0" as const;

export * from "./types.js";
export * from "./errors.js";
export * from "./ruleset.js";
export * from "./state.js";
export * from "./serialize.js";
export * from "./actions.js";
export * from "./standings.js";
