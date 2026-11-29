# AGENTS.md — Ludo project

Concise instructions for AI devs. Source of truth: `srs.md` (SRS v2.0) + `agileplan.md` (Agile v1.0). Do not silently change architecture or invent game rules; record decisions in `docs/decisions/`, plan changes in `docs/plan/progress.md`, ask on ambiguity.

## Architecture & package boundaries
Monorepo (approved plan §3). Server-authoritative. **Firebase = identity + durable data + presence + trusted workflows, NOT live gameplay transport.** Live gameplay over secure WebSockets.

- `packages/game-engine` — pure TS rules/state; no Firebase/WS/UI; no randomness inside; server supplies dice; versioned rulesets.
- `packages/protocol` — shared message schemas/versioning; strict types.
- `packages/firebase`, `packages/config`, `packages/ui`.
- `services/game-server` — authoritative WS; verifies Firebase ID tokens (Admin SDK); UID from token only; validates+orders actions; room membership; sequence numbers/action IDs; rejects duplicate/stale/out-of-turn; turn timers; trusted persistence; not built yet.
- `services/functions` — **NOT on Firebase Spark (no Cloud Functions); trusted workflows -> `@ludo/game-server`** (ADR-0011); empty scaffold.
- `apps/mobile` (RN+Expo), `apps/web` (Next.js optional), `apps/admin`.
- `firebase/` rules + indexes. `docs/` plan/architecture/decisions/rulesets/protocol/testing/runbooks.

(Sprint 0.2 scaffolded; no gameplay yet.)

## Current sprint & next task
See `docs/plan/progress.md`. **Sprint 0.1 DONE**; **Sprint 0.2 scaffold** monorepo + tooling + trivial green test + CI + `.env.example` (ADR-0009). **Next: Sprint 1.1** pure engine state + ruleset model (gameplay) — gate met. Tracked open in `docs/decisions/open-questions.md`.

## Development commands
npm-workspaces monorepo. `npm install`, `npm run build`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run format`, `npm run format:check`, `npm run test:emulators` (Sprint 2). `npm start -w @ludo/game-server` (prebuilds + `node dist/index.js`, `GET /health`). Mobile: `npm run typecheck -w @ludo/mobile`; `npm run web/start/android/ios -w @ludo/mobile`. Verify before running.

## Coding & testing conventions
Strict TypeScript; no `any`; small pure functions; engine independent; protocol-versioned; immutable state transitions. Tests: legal/illegal moves, entry/dice, capture/safe, home/finish, extra-turns/3-sixes, every player count, deterministic replay; multiplayer integration; security; rules tests via emulator. TDD. Do not weaken tests to pass; fix root cause; report actual results; never claim success not observed.

## Rulesets
Versioned config. `classic-v1` approved. `extended-6p-v1`/`extended-8p-v1` APPROVED geometry; rendering→Sprint 4.4. `full-standings` placement. Match retains started version. Docs `docs/rulesets/`. Approved rules not invented.

## Git & secret-handling
Feature branch per sprint; no direct default-branch commits; no force-push/history rewrite/destructive ops without explicit approval; no secrets committed; `.env` ignored; `.env.example` safe placeholders; inspect staged diff; no generated output. No production deploy without explicit approval; production read-only by default.

## Documentation requirements
Update README, docs/*, `docs/plan/progress.md`, `CHANGELOG.md`, `.env.example` as applicable; ADR for material decisions; end-of-task report per master prompt §9; sprint report §10.

## Key decisions & constraints
See `docs/decisions/`. Server authoritative; no client-supplied dice/positions/results; verify Firebase tokens; least privilege; no secrets; SRS §14 unresolved items tracked. Known truncation: `agileplan.md` source ends Sprint 7.1; nothing invented.
