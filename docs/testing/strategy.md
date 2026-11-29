# Testing strategy

**Sprint 0.2:** Vitest per package; trivial scaffold tests + env-validation + `/health`. `npm test` (builds first). 

**Target (approved plan §4.3 + SRS §12):**
- Engine: legal/illegal, entry/dice, capture/safe, home/finish, extra-turns + 3-sixes, all player counts/rulesets (`classic-v1`,`extended-6p-v1`,`extended-8p-v1`), **deterministic replay**. 
- Multiplayer: simultaneous, duplicate/stale, out-of-turn, capacity/join races, disconnect/reconnect, reconnect during transitions, server restart, duplicate results. 
- Network: latency/jitter/loss/offline/WiFi→mobile/slow bandwidth. 
- Security: invalid/expired tokens, forged UID, unauthorized joins, malformed/oversized, replay, rate-limit bypass, client-write attempts, Firebase rules via emulator. 
- Load: realistic matches; capacity/latency/reconnect; Firestore write volume. (No claims until measured.)

**Commands:** `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`, emulators `npm run test:emulators` (Sprint 2; firebase.json emulators ready), e2e Playwright (Sprint 4+). 

**Results:** see `docs/plan/progress.md`. **Known gaps:** everything beyond scaffold; not run: emulators, multi-client, security, load, e2e, on-device. CI written, not executed.
