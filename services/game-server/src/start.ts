/**
 * Game-server entrypoint for `npm start`. Calls startServer().
 * Loads .env (GOOGLE_APPLICATION_CREDENTIALS, FIREBASE_PROJECT_ID, ...) so the
 * Admin SDK can verify real Firebase ID tokens instead of falling back to
 * emulator mode (which rejects production/dev tokens as "invalid").
 */
import "dotenv/config";
import { startServer } from "./server.js";

startServer();
