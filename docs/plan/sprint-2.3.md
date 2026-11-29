---

## 2026-11-30 — Phase 2 — Sprint 2.3 — Presence + notifications (RTDB + FCM, NO Cloud Functions)

- **Status:** `IN PROGRESS` → gate: RTDB presence node + rules deny-default; server-side FCM sender with failure isolation; unit tests.
- **Constraint carried from Sprint 2.2:** Firebase **Spark (free) → no Cloud Functions**. Presence + notifications wired without CF: RTDB presence node owned by the user; FCM pushes dispatched from authoritative `@ludo/game-server` (Node + Firebase Admin SDK; FCM free on Spark).
- **Implementation:**
  - `firebase/database.rules.json`: deny-default; `presence/{uid}` owner read/write; everything else denied.
  - `services/game-server/src/notifications.ts`: `sendNotification(token,title,body,data)` using `firebase-admin/messaging`; per-token try/catch; logs structured `fcm_send_failed`; returns boolean and **never throws** (isolates notification failure from gameplay path).
  - `services/game-server/src/index.ts`: exports `sendNotification`.
  - `services/game-server/src/notifications.test.ts`: 2 tests — success payload/return true; failure returns false + structured warning (mock messaging).
- **Presence model (documented):** presence = connection state; **presence ≠ match membership**. Authoritative seat/room membership remains server-side (Sprint 3 WS); client heartbeat writes only its own `presence/{uid}`.
- **Verification:** `npm run test:emulators` → **8/8** (3 files, unchanged Firebase slices); full gate build/typecheck/lint/test (game-server now 3 tests: server 1 + notifications 2; full **54/54**) + format/format:check. One transient firestore :8080 port conflict (killed stale listener 27876) then green. Prettier JSON parse error on `database.rules.json` (RTDB rules are not JSON) fixed via `.prettierignore` entry.
- **EAS:** `eas-cli` installed globally; `eas init --id d10e62cd-0242-46a1-974d00dcf729` linked project into `apps/mobile/app.json` (`expo.extra.eas.projectId`); trailing EAS GraphQL "Invalid UUID appId" did **not** block link. EAS build/submit deferred (needs owner approval; no production).
- **NOT done (honest):** no real FCM device delivery verified; no RTDB emulator rules test (rules-unit-testing is Firestore-only); presence heartbeat wiring in client UI not implemented (Sprint 4); notifications for specific match events wired at Sprint 3 (server WS) / Sprint 7 (rooms+friends).
- **No Cloud Functions. No production. No secrets.**
