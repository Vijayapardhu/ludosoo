/**
 * Game-server entrypoint for `npm start`. Calls startServer().
 * Loads .env (GOOGLE_APPLICATION_CREDENTIALS, FIREBASE_PROJECT_ID, ...) so the
 * Admin SDK can verify real Firebase ID tokens instead of falling back to
 * emulator mode (which rejects production/dev tokens as "invalid").
 *
 * Two locations are tried: the current working directory (repo root when run
 * from there) and the monorepo root relative to this file (npm workspace
 * scripts run with cwd = services/game-server, where no .env exists).
 */
import { config } from "dotenv";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { startServer } from "./server.js";

config();
config({ path: resolve(dirname(fileURLToPath(import.meta.url)), "../../../.env") });

startServer();