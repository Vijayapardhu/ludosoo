# Changelog

All notable changes. Semantic-ish versioning per package later. `Unreleased` until first release.

## Unreleased

### Sprint 0.2 — repository & development environment scaffold (2026-11-30)
- npm-workspaces monorepo; strict TS `tsconfig.base.json`; ESLint 9 flat + `@typescript-eslint`; Prettier; `.gitignore`; `.env.example`.
- Packages scaffolds: `@ludo/game-engine`, `@ludo/protocol`, `@ludo/config`, `@ludo/firebase`, `@ludo/ui`; `@ludo/game-server`, `@ludo/functions`; `@ludo/mobile` (Expo SDK58 RN blank-typescript); `@ludo/web`, `@ludo/admin`.
- `@ludo/config` env validation `parseServerEnv`; minimal `@ludo/game-server` Node `node:http` `GET /health`.
- Trivial green Vitest tests (9). Firebase deny-by-default rules skeleton + emulators config (`firebase/`).
- GitHub Actions CI (`.github/workflows/ci.yml`): npm ci → lint → typecheck → test → build → format. **Not executed in this environment.**
- Docs: ADR-0009; `docs/architecture/overview.md`; `docs/testing/strategy.md`; `AGENTS.md`/`README.md` updated; progress tracker.
- **No gameplay.** (Game rules implemented in Sprint 1 against approved rulesets; no silent changes.)

### Sprint 0.1 — gameplay & product decisions (2026-11-30)
- `classic-v1` approved; extended `extended-6p-v1`/`extended-8p-v1` approved; `full-standings`; timeouts; disconnect; matchmaking deferred; stack. ADRs; ruleset docs. Source markdown cleanup; truncation noted; repo init; `.gitignore`.

## Known
- `npm audit` reports vulnerabilities (not auto-fixed); CI not run; mobile device builds not run; no Firebase wiring; no gameplay; free hosting undecided.
