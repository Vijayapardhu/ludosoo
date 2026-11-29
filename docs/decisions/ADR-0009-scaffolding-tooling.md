# ADR-0009 — Sprint 0.2 scaffolding & tooling

**Date:** 2026-11-30 · **Status:** Approved (implemented + verified)

## Context & problem
Sprint 0.2 requires reproducible monorepo, TS, formatting/linting, test runner, empty app/server/engine/protocol/Firebase packages, env validation, `.env.example`, CI, local instructions; minimal app + server start. No prior code. Approved stack (ADR-0007).

## Options considered
- npm workspaces vs pnpm/yarn/turbo. **npm workspaces** (already have npm; zero extra globals; simplest; lockfile committed). pnpm/turbo deferred.
- Jest vs **Vitest** (approved plan lists Vitest/Jest; Vitest faster, ESM-native). 
- TypeScript strict baseline shared `tsconfig.base.json`. 
- **ESLint 9 flat** + `@typescript-eslint`. 
- **Prettier**. 
- Server: **Node + native TS + `node:http` minimal `/health`**; WS/Colyseus deferred Sprint 3. 
- Mobile: **Expo blank-typescript (SDK 58)** via `create-expo-app`. 
- Firebase skeleton deny-by-default; full Phase 2.
- **Not** TS project references for now; cross-package ordering handled (`@ludo/config` built first; `main/types`→`dist`). Revisit if complexity grows.

## Decision
As above. Root scripts `npm run build|lint|typecheck|test|format|format:check`; `pretypecheck`/`pretest` run `npm run build`; `build` builds `@ludo/config` first then all workspaces; `npm start -w @ludo/game-server` prebuilds + `node dist/index.js`. **Start = built `dist`, not `node src/index.ts`** (Node ESM `.js`→`.ts` not rewritten). `package-lock.json` committed. Node `>=22`. CI GitHub Actions `npm ci` + lint + typecheck + test + build + format (**written; NOT executed here — no GH Actions runner**; recorded honestly).

## Reasoning & trade-offs
Minimal, reproducible, matches approved stack; strict TS; smallest verifiable slice; no gameplay invented. npm non-topological `-ws` order worked around. 

## Consequences
New packages under `apps/*|services/*|packages/*`. `dist`, `node_modules`, `.env`, secrets gitignored; `.env.example`. Expo nested app has own `.gitignore`/`AGENTS.md`. 

## Verified (this sprint, local)
`npm install`, `npm run build`, `npm run typecheck`, `npm run lint`, `npm test` (9 passing), `npm run format`, `npm run format:check`, `npm start -w @ludo/game-server` + `GET /health`→200, `npx expo export --platform web`→web bundle, `npx expo install` react-dom/react-native-web. 

## Not done / known
Mobile on device/emulator + Metro `expo start` not run; Android/iOS builds not run; **CI not executed**; `npm audit` vulnerabilities reported (not `audit fix --force`, would need review); Expo SDK58/RN0.88 current at install time (was not pre-assumed); Firebase not wired; no gameplay; no WS; no production deploy.
