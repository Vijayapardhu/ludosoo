# Ludo — Multiplayer (Classic + Extended)

**Sprint 0.2 scaffold.** Monorepo + tooling + minimal server/app + trivial tests. **No gameplay built yet.** Approved plan/rules: `srs.md`, `agileplan.md`, `docs/`.

## Prerequisites
- **Node.js >= 22** (verified on **v26.12.1**), **npm 11**. Git. (Firebase CLI + emulators Sprint 2; Android/iOS Sprint 4.)
- **No secrets** required to run the scaffold; see `.env.example` → copy to `.env` (gitignored).

## Setup
```sh
npm install
npm run build        # builds @ludo/config first, then all workspaces
```

## Commands
```sh
npm run lint            # ESLint (all workspaces)
npm run typecheck       # strict TS (builds first)
npm test                # Vitest (builds first)
npm run build           # tsc emit dist
npm run format          # Prettier write
npm run format:check
npm run test:emulators  # Sprint 2 (Firebase emulators; not wired yet)

# authoritative game server (minimal scaffold; Sprint 3 adds WS + auth + rooms)
npm start -w @ludo/game-server      # prebuilds; node dist/index.js; GET http://localhost:3000/health
PORT=3000 npm start -w @ludo/game-server

# mobile app (Expo RN; Sprint 4 adds screens/board)
npm run typecheck -w @ludo/mobile
npm run start -w @ludo/mobile       # expo start
npm run web -w @ludo/mobile
npx expo export --platform web      # web bundle check (apps/mobile)
```
**CI:** `.github/workflows/ci.yml` (npm ci → lint → typecheck → test → build → format; **not executed in this env**).

## Environment
`.env.example` (safe placeholders). Validated at startup (`@ludo/config` `parseServerEnv`). `NODE_ENV`, `PORT`, `LOG_LEVEL`, optional `FIREBASE_PROJECT_ID`, emulator hosts, `GAME_SERVER_PUBLIC_URL`. **No secrets committed; `.env` gitignored; server-side Admin SDK key via managed secret.** No production deploy without explicit approval.

## Repository structure
```text
apps/mobile        @ludo/mobile   Expo RN+TS (scaffold)
apps/web           @ludo/web      optional Next.js (empty)
apps/admin         @ludo/admin    optional restricted (empty)
services/game-server @ludo/game-server  authoritative server (minimal /health)
services/functions   @ludo/functions    Cloud Functions (empty)
packages/game-engine @ludo/game-engine  pure rules (scaffold; Sprint 1)
packages/protocol    @ludo/protocol     WS schemas (scaffold; Sprint 3)
packages/config      @ludo/config       env validation
packages/firebase    @ludo/firebase     Firebase helpers (scaffold; Phase 2)
packages/ui          @ludo/ui           shared UI (empty)
firebase/            deny-default rules + indexes + emulators
docs/                plan · architecture · decisions · rulesets · testing · (protocol/runbooks later)
.github/workflows/ci.yml
tsconfig.base.json · eslint.config.js · .prettierignore · .env.example · .gitignore
srs.md · agileplan.md · AGENTS.md · CHANGELOG.md
```

## Game modes / rulesets
`classic-v1` approved (2–4); `extended-6p-v1`/`extended-8p-v1` approved geometry (6/8); **not yet implemented in engine**. `full-standings`. See `docs/rulesets/`. Matchmaking deferred. Details `docs/`.

## Current status & known limitations
Sprint 0.1 done; Sprint 0.2 scaffold verified locally. **Not built:** gameplay engine, WS protocol, Firebase wiring, persistence, app screens, emulator/rules tests, on-device, CI execution, load/security, deployment, free hosting. `npm audit` reports vulnerabilities (not auto-fixed). See `docs/plan/progress.md`, `docs/decisions/open-questions.md`, `CHANGELOG.md`. No claims of success beyond what's listed.
