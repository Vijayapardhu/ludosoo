# Ludo — Multiplayer (Classic + Extended)

Status: **Sprint 0.1 (Phase 0) in progress. No application code yet.** Authoritative server + mobile app + Firebase planned per approved plan; nothing built/verified yet.

## Source of truth
- `srs.md` — SRS v2.0 (Proposed; baseline approvals in `docs/decisions/`).
- `agileplan.md` — Agile plan v1.0 (source truncated at Sprint 7.1; see note at EOF + `docs/decisions/ADR-0008`).

## Docs
- `docs/rulesets/` — `classic-v1` (approved); `extended-6p-v1`/`extended-8p-v1` (**draft pending approval**).
- `docs/decisions/` — ADRs + open questions.
- `docs/plan/progress.md` — sprint tracker.
- `AGENTS.md` — working instructions.

## Repository structure (target; Sprint 0.2 scaffold)
See `agileplan.md` §3 + `AGENTS.md`. Currently: `srs.md`, `agileplan.md`, `docs/`, `.gitignore`, `AGENTS.md`, `README.md`.

## Setup / run
Not yet scaffolded. Sprint 0.2 adds monorepo + `.env.example` + commands (`npm install`, `lint`, `typecheck`, `test`, `build`, emulators). **No app/server to run yet; nothing claimed verified.**

## Game modes
Classic 2–4 (`classic-v1`, approved); Extended 6/8 (`extended-6p-v1`/`extended-8p-v1`, approved geometry, not yet built); public matchmaking deferred Phase 7.

## Status / known limitations
See `docs/decisions/open-questions.md` + `docs/plan/progress.md`. No tests, builds, deployment, or manual gameplay verified yet.
