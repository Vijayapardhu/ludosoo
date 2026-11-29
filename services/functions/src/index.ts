/**
 * @ludo/functions — Firebase Cloud Functions (trusted workflows, notifications, results).
 *
 * ⚠️ NOT USABLE ON FIREBASE SPARK (free tier): Cloud Functions require Firebase Blaze.
 * Owner uses FREE tier + no Cloud Functions. Trusted workflows (friend accept/reject, room lifecycle,
 * result processing + idempotency, notifications, retention) move to authoritative `@ludo/game-server`.
 * See docs/decisions/ADR-0011. This package remains an empty scaffold; NOT deployed on Spark. No secrets.
 */
export const FUNCTIONS_PACKAGE = "@ludo/functions" as const;
