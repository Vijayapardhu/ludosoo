# Architecture overview (current)

Sprint 0.2 scaffold. Approved target: `srs.md` §8 + `agileplan.md` §3 + ADR-0007/0009. **Not yet implemented beyond boundaries.**

## Principles
Server-authoritative; no client dice/positions/results; verify Firebase ID token; UID from token; room membership + action authorization + ordering; **Firebase not live gameplay transport**; engine independent of Firebase/WS/UI; versioned rulesets; no secrets.

## Packages (implemented boundaries)
- `packages/game-engine` `@ludo/game-engine` — pure rules (Sprint 1; currently scaffold).
- `packages/protocol` `@ludo/protocol` — WS schemas/version (Sprint 3; currently `WIRE_PROTOCOL_VERSION='ludo-ws/0'` placeholder).
- `packages/config` `@ludo/config` — env validation `parseServerEnv` (no secrets).
- `packages/firebase` `@ludo/firebase` — scaffold (Phase 2).
- `packages/ui`, `apps/web`, `apps/admin`, `services/functions` — empty scaffolds.
- `services/game-server` `@ludo/game-server` — Node+TS minimal HTTP `/health` (Sprint 0.2); WS + auth + rooms + engine Sprint 3.
- `apps/mobile` `@ludo/mobile` — Expo RN blank-typescript (Sprint 0.2); screens/board Sprint 4.
- `firebase/` — deny-by-default `firestore.rules`, `database.rules.json`, `firestore.indexes.json`, `firebase.json` (emulators config); Phase 2.

## Data flow (target; Sprint 3+)
Client→Firebase Auth→ID token→WS `wss`→server verify Admin SDK→membership→intent→engine validate→authoritative update→broadcast→persist important→durable result before completion. Firebase for profiles/friends/room metadata/history/results/snapshots; RTDB presence; Cloud Functions trusted; FCM. 

## Status
Scaffold + trivial tests only. No gameplay, no WS, no Firebase wiring, no persistence, no CI run. See `docs/plan/progress.md`, `docs/decisions/`.
