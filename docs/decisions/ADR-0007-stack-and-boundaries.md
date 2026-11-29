# ADR-0007 — Technology stack & package boundaries

**Date:** 2026-11-29 · **Status:** Approved stack (approved Agile plan §2); multiplayer framework deferred to Phase 3

## Context & problem
"Use agreed technology stack unless a documented decision changes it"; "keep game engine independent of Firebase, networking, UI"; monorepo. Approved plan §2 + §3 define stack + structure. Need to record following it, not silently change.

## Options considered
Follow approved plan vs substitute. Follow approved plan. Colyseus vs equivalent room framework — deferred.

## Decision
Follow approved plan:

- **Client:** React Native + Expo + TS (apps/mobile); optional Next.js + TS web (apps/web). Firebase client SDK for auth + selected data. WSS to authoritative server for gameplay. **No mobile app built in Sprint 0.1; scaffold in Sprint 0.2.**
- **Game server:** Node.js + TS; secure WebSockets; **Colyseus or equivalent** (framework choice = Sprint 3 ADR); server-side engine + validation; **Firebase Admin SDK** token verify + trusted persistence. Not yet chosen/installed.
- **Firebase:** Auth (guest + permanent + linking; stable UID); Firestore durable data; RTDB presence; Cloud Functions trusted workflows; FCM; App Check; Security Rules deny-by-default. **Firebase NOT live gameplay transport.** Not yet configured.
- **Engine:** pure TS `packages/game-engine`, no Firebase/WS/UI. **Protocol:** `packages/protocol`. Monorepo per plan §3. 
- **Testing:** Vitest + RN testing + Firebase Emulator + Playwright; CI GitHub Actions. 
- **Hosting:** persistent WS-capable; evaluate Cloud Run constraints (ADR-0006 open). Not chosen.
- **Secrets:** env vars + managed secrets; no committed credentials; `.env.example`. `.gitignore` added.

## Package boundaries
`apps/mobile`, `apps/web`, `apps/admin` | `services/game-server`, `services/functions` | `packages/game-engine`, `packages/protocol`, `packages/firebase`, `packages/config`, `packages/ui`. Server authoritative; clients submit intents only. 

## Consequences
Sprint 0.2 scaffold; Sprint 1 pure engine; Phase 2 Firebase; Phase 3 server (framework ADR); Phase 4 app. Any deviation = new ADR.

## Open
Multiplayer framework choice; hosting; Firebase project IDs (not secrets but env); regions. No secrets committed.
