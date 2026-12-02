/**
 * @ludo/firebase — Firebase client/admin helpers. Phase 2 wires real SDKs + emulators.
 * Sprint 0.2 scaffold. NO secrets; config from env. Firebase is NOT live gameplay transport.
 */
export const FIREBASE_PACKAGE = "@ludo/firebase" as const;
export * from "./admin.js";
export * from "./profile.js";
export * from "./friends.js"; // friend codes + friend graph (server-trusted, Admin only)
export * from "./auth-provider.js"; // server-side Firebase Admin (Sprint 2.1); client SDK + Firestore/RTDB -> 2.2/2.3
export * from "./presence.js"; // RTDB presence client helpers (Sprint 2.3)
