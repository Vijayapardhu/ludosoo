/**
 * @ludo/config — environment parsing + validation. No secrets hard-coded; values come from env.
 * Throws on invalid/missing required values so misconfiguration fails fast at startup.
 */

export class EnvValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EnvValidationError";
  }
}

/** Parse an integer env var with a safe default; reject NaN. */
export function envInt(
  raw: string | undefined,
  fallback: number,
  name: string,
): number {
  if (raw === undefined || raw === "") return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n))
    throw new EnvValidationError(`${name} must be an integer, got: ${raw}`);
  return n;
}

export interface ServerEnv {
  readonly nodeEnv: "development" | "test" | "production";
  readonly port: number;
  readonly logLevel: "debug" | "info" | "warn" | "error";
  readonly firebaseProjectId: string | undefined; // optional until Phase 2; no secrets
  readonly gameServerPublicUrl: string | undefined;
}

const NODE_ENVS = new Set(["development", "test", "production"]);
const LOG_LEVELS = new Set(["debug", "info", "warn", "error"]);

/** Validate process env for the game server. `source` injectable for tests. */
export function parseServerEnv(
  source: NodeJS.ProcessEnv = process.env,
): ServerEnv {
  const nodeEnv = source.NODE_ENV ?? "development";
  if (!NODE_ENVS.has(nodeEnv))
    throw new EnvValidationError(`NODE_ENV invalid: ${nodeEnv}`);
  const logLevel = source.LOG_LEVEL ?? "info";
  if (!LOG_LEVELS.has(logLevel))
    throw new EnvValidationError(`LOG_LEVEL invalid: ${logLevel}`);
  const port = envInt(source.PORT, 3000, "PORT");
  if (port < 0 || port > 65535)
    throw new EnvValidationError(`PORT out of range: ${port}`);
  return {
    nodeEnv: nodeEnv as ServerEnv["nodeEnv"],
    port,
    logLevel: logLevel as ServerEnv["logLevel"],
    firebaseProjectId: source.FIREBASE_PROJECT_ID || undefined,
    gameServerPublicUrl: source.GAME_SERVER_PUBLIC_URL || undefined,
  };
}
