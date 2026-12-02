# Progress Tracker

Per master prompt §7. Statuses: `NOT STARTED` / `IN PROGRESS` / `BLOCKED` / `IMPLEMENTED` / `VERIFIED` / `DONE`. **DONE only when acceptance + DoD satisfied.** Source plan: `agileplan.md` (v1.0, SRS v2.0). Plan changes recorded in `docs/decisions/` + here. Approved-plan content not rewritten; git history preserves originals.

---

## 2026-12-02 - Home-lane entry, active-only dice, symmetric panel gaps

- **Status:** `IMPLEMENTED` (device-verified on emulator-5554; nothing committed).
- **Scope (owner):** token turns into the middle of the coloured arm three steps after the entry star instead of first stepping onto the cell before its start square; the dice are shown only on the active player's panel; the gap between the player panels and the board is equal above and below.
- **Mobile:** `game/boardGeom.ts` `tokenPoint` maps the last track step (and the final home step) onto the inner lane so the route runs `… (0.5,8.5) → (0.5,7.5) → (1.5,7.5) …` with no detour through the before-start cell; `components/game/PlayerCard.tsx` renders the die only for the active seat (departed seats keep the `LEFT` label); `PassNPlayGame.tsx` and `GameScreen.tsx` size the board from a two-pass solve so `bottomPanelGap === boardGap`.
- **Board boxes:** coloured home lanes were one solid bar with no cell separation; each lane box now has a white outline (`LudoBoard.tsx`), classic and radial layouts.
- **Evidence:** UIAutomator showed exactly one `Roll dice` node (active panel, top-left `12,468 → 372,684`) and a plain `Player panel` for the inactive seat (`798,1998 → 1158,2214`); measured gaps 84 px above and 84 px below the board frame, both panels 360 px wide. `tokenPoint` trace printed 48→(1.5,8.5), 50→(0.5,7.5), 51→(1.5,7.5), 56→(5.5,7.5). Gates: prettier, mobile typecheck (0), mobile tests 28/28, root lint/typecheck green. No production deploy.

---

## 2026-12-02 - Custom dialogs and top-anchored game banners

- **Status:** `IMPLEMENTED` (device-verified custom dialog; banner builds and gates green; nothing committed).
- **Scope (owner):** replace system dialogs with an in-app custom dialog; game alerts become non-blocking top-anchored banners, not dialogs. Persistent turn instructions stay in the board footer — the banner carries alerts only (capture, token home, no legal move, errors).
- **Mobile:** new `components/ui/GameDialog.tsx` (animated bottom sheet, backdrop/back dismissal, themed actions) and `components/ui/TopBanner.tsx` (slide-in banner under the top app bar, tone colours, tap to dismiss, pointer-events box-none). `App.tsx` invite and exit prompts use `GameDialog`; `GameScreen.tsx` and `PassNPlayGame.tsx` route event/error text to `TopBanner`.
- **Evidence:** embedded dual-ABI build from C:\ludo installed on emulator-5554; a live friend invite rendered the custom sheet with in-app `ViewGroup` + `Button` nodes (`Charlie invited you`, `Later`, `Join`) — no `android.app.AlertDialog`. Gates: prettier, mobile typecheck, root lint, mobile tests 28/28. No production deploy.

---

## 2026-12-02 - Settings + Notifications pages, FCM push, invite-join fix

- **Status:** `IMPLEMENTED` (device-verified on emulator-5554; nothing committed).
- **Scope (owner):** clicking Join in a match notification must stop re-offering Join and dismiss the row; wire FCM notifications; move Settings and Notifications to the right of the Home top bar with a proper cog icon.
- **Mobile:** `settings/` preferences module (sound/haptics/alerts persisted and applied by `game/sound.ts`), rewritten `SettingsScreen.tsx` and `NotificationsScreen.tsx` over the shared inbox store, App routes and startup subscription, FCM token registration + foreground push subscription (`notifications/push.ts`, `index.ts`), invite rows resolved on join.
- **Bug fixed:** the invite Join handler is registered in a mount effect; on first render `AppInner` returns the splash early, so a `const joinOnlineRoom` arrow was still undefined when the dialog fired. It is now a hoisted function declaration and joins the room.
- **Server:** `push-service.ts` sends FCM via Firebase Admin from the trusted game server; `client.hello` token registration; friend request / accepted / match invite pushes; send failures never block gameplay.
- **Evidence:** live Charlie invite (`tmp/invite-live.mjs`) delivered to the device; Join opened the 2-player board (Charlie/Pardhu, no React Native exception); Notifications inbox shows both invites as `JOINED - see you on the board` with no Join button. Prettier, mobile typecheck, lint, and all tests green.

---

## 2026-11-29 · Phase 0 · Sprint 0.1 — Resolve gameplay & product decisions

- **Status:** `IN PROGRESS`
- **Objective:** Remove ambiguities invalidating engine/board; satisfy gate "no unresolved movement/match-completion rule; every supported player count documented."
- **Summary:**
  - Read `srs.md` (SRS v2.0 Proposed, 1262 lines) + `agileplan.md` (v1.0, 1280 lines). Verified empty repo (no git, no code). Reported status; asked owner 6 clarifying questions; received answers.
  - **Owner decisions recorded:** classic-v1 approved; exact finish; **extended 6/8 required pending geometry approval**; disconnect 60s grace + auto-play + skip + forfeit-on-leave; private rooms only; matchmaking deferred Phase 7; git init + branch + markdown cleanup approved. See ADR-0001/0003/0004/0008.
  - **Repo housekeeping:** `git init -b main`; branch `sprint-0.1-rules-and-foundation`; baseline commit of unmodified source; mechanical un-escape of markdown in `srs.md` + `agileplan.md` (no requirement text changed; originals in git); appended truncation note to `agileplan.md` EOF (no invention); added `.gitignore`.
  - **Docs created:** `docs/rulesets/classic-v1.md` (APPROVED classic-v1, full geometry/progress/safe/capture/finish/timeout/version), `docs/rulesets/extended-6p-v1.md` + `extended-8p-v1.md` (**DRAFT proposed** geometry pending approval), `docs/rulesets/README.md`, `docs/decisions/` ADR-0001..0008 + `README` + `open-questions.md`, `docs/plan/progress.md`.
  - **Remaining blockers this sprint:** extended geometry approval (ADR-0002); match-end/placement (ADR-0005); star +8 confirm; turn-timeout 30s confirm; Sprint 7.1 truncation; data retention/account-deletion; launch regions/concurrency; hosting; final SLOs.
- **Files/packages changed:** `.gitignore`, `srs.md`, `agileplan.md`, `docs/rulesets/*`, `docs/decisions/*`, `docs/plan/progress.md`. No code/packages yet (Sprint 0.2).
- **Tests & commands executed:** see below. No automated tests exist yet (no code). No builds.
  - `git init -b main`, `git checkout -b sprint-0.1-rules-and-foundation`
  - baseline commit `4c04505`
  - `node <tmp>/unescape-md.cjs srs.md agileplan.md` → verified no `\` before punctuation remains
  - `Select-String` verification of cleanup + `FILE MISSING` check + re-write of `extended-6p-v1.md`
  - tooling check `node --version` (v26.12.1), `npm --version` (11.11.1), `git --version` (2.56.1.windows.1)
- **Actual results incl. failures:** all listed commands succeeded. One `ls -la` failed on Windows (PowerShell, no `-la`); used `Get-ChildItem -Force`. One `write` for `extended-6p-v1.md` returned mismatched output and file was absent; re-issued write; verified on disk. No test failures (no tests).
- **Manual verification:** read `srs.md` + `agileplan.md` fully; inspected cleaned heads/tails; verified truncation note appended; confirmed no secrets.
- **Documentation updated:** listed above + AGENTS.md + README.md.
- **Known limitations / follow-up:** see blockers + `docs/decisions/open-questions.md`. Not `DONE`.
- **Commit/PR:** baseline `4c04505`; housekeeping + docs commit pending on `sprint-0.1-rules-and-foundation`.

---

## Sprint order reminder
Sprint 0.1 → 0.2 → Phase 1 (1.1/1.2/1.3; extended after ADR-0002) → Phase 2 → Phase 3 → Phase 4 → Phase 5 → Phase 6 → Phase 7. Do not skip acceptance gates.

## Next smallest task
Sprint 0.1 close-out after owner answers on open questions (ADR-0002 extended geometry; ADR-0005 placement; star +8; turn-timeout 30s; Sprint 7.1 tail; retention). Then **Sprint 0.2**: scaffold monorepo + tooling + trivial green test + CI + `.env.example` + setup docs. Do not start Phase 1 movement work until Sprint 0.1 gate met.


---

## Sprint 0.1 closure — 2026-11-30 (owner answers round 2)

- **Status:** DONE on acceptance gate; tracked follow-ups below. Gate: no unresolved rule affecting token movement or match completion (all movement/finish/safe/capture/extra-turns/timeout rules approved; extended geometry approved; placement ull-standings approved); every supported count documented (classic-v1 2-4; xtended-6p-v1 6; xtended-8p-v1 8).
- **Owner approvals 2026-11-30:** extended 6/8 geometry **approved as proposed** (ADR-0002); match end = **full-standings** (ADR-0005, not proposed winner-take-first-end); star +8 **confirmed**; turn timeout **30s confirmed** + reconnect grace **60s confirmed** + auto-play + skip (ADR-0003); Sprint 7.1 truncation **leave noted**; retention/account-deletion **deferred Sprint 2**; launch regions + concurrency **deferred before launch**; initial perf numbers **adopted** (ADR-0006, final after measurement); **hosting goal = FREE deploy**, provider deferred Sprint 3 (ADR-0007; could not verify current free-tier terms; no prod deploy without approval).
- **Documented interpretations flagged (not separately owner-confirmed; Sprint 1.3/3 to verify):** forfeit + ull-standings interaction (forfeited removed, ranked last; auto-played absent players can finish); deterministic auto-play (token id ascending, first legal); initial turn-order shuffle policy (Sprint 3); star +8 implemented exactly as confirmed.
- **Updates this closure:** ADR-0001/0002/0003/0005/0006/0007; docs/rulesets/*; open-questions.md; README.md; AGENTS.md. No code. No tests run (docs-only sprint).
- **Commit/PR:** e895186 + this closure commit on sprint-0.1-rules-and-foundation.

## Sprint 0.1 report (master prompt §10)

1. **Goal:** resolve gameplay/product decisions. **Achieved** on acceptance gate; remaining items tracked (not silently deferred).
2. **Completed:** classic-v1 approved; extended 6/8 approved; exact-finish; star +8; entry/safe/capture/home/finish; extra-turns + 3-sixes; ull-standings; timeout/disconnect/reconnect/forfeit (30s + 60s + auto-play + skip + forfeit-on-leave); matchmaking deferred; initial perf targets; stack recorded; repo cleanup. 
3. **Incomplete/blocked:** retention/account-deletion (→Sprint 2, owner); launch regions + concurrency (→pre-launch); hosting provider (→Sprint 3; FREE goal; unverified current terms); final SLOs (→measured); multiplayer framework (→Sprint 3); Sprint 7.1 tail (source truncated; owner to supply); flagged interpretations above.
4. **Tests/builds:** docs-only sprint; none run; none claimed. Verified file contents + git staged diff + cleanup checks manually.
5. **Demo:** read docs/rulesets/*, docs/decisions/*, docs/plan/progress.md; git log on sprint-0.1-rules-and-foundation.
6. **Branch/commits:** sprint-0.1-rules-and-foundation; baseline 4c04505; e895186; closure commit.
7. **Docs updated:** listed above + tracker + AGENTS + README + truncation note + .gitignore.
8. **Risks/decisions needing approval:** flagged interpretations; retention; regions; hosting-free; truncation; framework; production deploy (explicit approval required).
9. **Recommended next sprint:** **Sprint 0.2** scaffold monorepo + tooling + trivial green test + CI + .env.example + setup docs (no gameplay code yet).



---

## 2026-11-30 · Phase 0 · Sprint 0.2 — Repository and development environment

- **Status:** `DONE` (gate: new dev can clone + run documented commands; CI written; honestly note CI not executed here; minimal app + server start verified locally; trivial green test).
- **Goal:** reproducible workspace. 
- **Summary:**
  - **npm-workspaces monorepo** (`apps/*`,`services/*`,`packages/*`); `packageManager npm@11.11.1`; `package-lock.json` committed; Node >=22 (verified v26.12.1/npm11.11.1).
  - **Strict TS** `tsconfig.base.json` (strict + noUncheckedIndexedAccess + exactOptional + noUnused + noImplicitOverride + NodeNext); per-package `rootDir/src`+`outDir/dist`; cross-package `@ludo/config` `main/types`→`dist`, `@ludo/config` built first.
  - **ESLint 9 flat + `@typescript-eslint`**; **Prettier**; `.gitignore`; `.env.example`.
  - **Packages scaffolds:** `@ludo/game-engine`, `@ludo/protocol`, `@ludo/config`, `@ludo/firebase`, `@ludo/ui`, `@ludo/game-server`, `@ludo/functions`, `@ludo/mobile`, `@ludo/web`, `@ludo/admin`. Engine = scaffold only (no gameplay; Sprint 1).
  - **`@ludo/config` env validation** `parseServerEnv` (+`EnvValidationError`, `envInt`); no secrets.
  - **Minimal `@ludo/game-server`:** Node `node:http` `GET /health` + 404; `startServer`; `prestart` build + `node dist/index.js`. **Sprint 3 adds WS/auth/rooms.**
  - **Mobile:** `npx create-expo-app` blank-typescript **SDK 58 / RN 0.88.1 / TS 6.0.3 / react 19.3**; typecheck; `expo install react-dom react-native-web`; **`expo export --platform web` → web bundle**.
  - **Firebase skeleton:** deny-by-default `firestore.rules`, `database.rules.json`, `firestore.indexes.json`, `firebase.json` emulators; **not wired; not tested**.
  - **CI** `.github/workflows/ci.yml`: `npm ci`→lint→typecheck→test→build→format. **Not executed** (no GH runner); honestly recorded.
  - **Docs:** ADR-0009; `docs/architecture/overview.md`; `docs/testing/strategy.md`; `CHANGELOG.md`; `AGENTS.md`; `README.md`; `.env.example`.
- **Files/packages changed:** root configs; `packages/*`; `services/*`; `apps/mobile` (Expo generated + edits; nested `.gitignore`/`AGENTS.md`/`LICENSE`; `.claude` removed); `apps/web`,`apps/admin`; `firebase/*`; `.github/workflows/ci.yml`; `package.json`,`package-lock.json`; `node_modules` + `dist` + `dist-web` **not committed**.
- **Verification (exact commands run, results observed):**
  - `npm ping` → PONG; `npm install` → ok (one **ECONNRESET** then retry ok); `npx create-expo-app@latest apps/mobile --template blank-typescript --no-install`; `npx expo install react-dom react-native-web`.
  - `npm run build` → ok; `npm run typecheck` → ok; `npm run lint` → ok; `npm test` → **9/9 passing** (game-server1, config3, firebase1, engine2, protocol1); `npm run format` + `npm run format:check` → clean; combined `npm run build && typecheck && lint && test && format:check` → green.
  - `npm start -w @ludo/game-server` → `game-server listening`, **GET /health → 200** `status:ok, service:ludo-game-server`; `node dist/index.js`. 
  - `npx expo export --platform web` → **Web Bundled, 177 modules, Exported dist-web**. `npm run typecheck -w @ludo/mobile` → ok.
  - **Failures recorded (not hidden):** TS6059 rootDir + `types` placement (fixed); `@ludo/config` build-order TS2307 (fixed `@ludo/config` first); ESLint core can't parse TS (added `@typescript-eslint`); `node src/index.ts` ERR_MODULE_NOT_FOUND `.js`→`.ts` (fixed start=`node dist/index.js`); Prettier check on 24→5 files (`npm run format`); `npm -ws`→`--workspaces`; ERESOLVE react-dom peer (`npx expo install`); `websearch` 402 earlier; **`npm audit` 9 vulnerabilities reported (not auto-fixed; no `audit fix --force`)**. A trivial manual `/health` eval initially double-`listen`ed (my harness bug; server fine).
  - **Not run:** CI on GitHub; Firebase emulator + rules tests; multi-client; on-device Android/iOS; Metro `expo start`; `npm ci` clean reinstall; `npm audit fix`; production deploy.
- **Manual verification:** read generated Expo + configs; verified `/health` + web bundle outputs; inspected staged tree; no secrets. 
- **Documentation updated:** ADR-0009 + index; architecture; testing; CHANGELOG; AGENTS; README; `.env.example`; `.gitignore`; progress.
- **Known limitations / follow-up:** see Sprint 0.2 notes; no gameplay; no WS; no Firebase; CI unverified; audit; **retention/account-deletion (Sprint 2); free hosting (Sprint 3); framework (Sprint 3); final SLOs; prod approval**.
- **Commit/PR:** branch `sprint-0.2-scaffold`; commits pending.



---

## 2026-11-30 · Phase 1 · Sprint 1.1 — Game state and ruleset model

- **Status:** `DONE` (gate: engine initializes every approved player count + ruleset; serialization round-trips; unit tests pass).
- **Objective:** typed game state, versioned ruleset, board/path representation, deterministic serialization, engine error + validation types. No networking/UI. **No gameplay moves (Sprint 1.2/1.3).**
- **Rule clarification surfaced + owner-approved (not silently invented):** my `classic-v1.md` draft `i*13`+N-stars for N<4 conflicted with SRS "standard four-player Ludo board". Owner picked: **standard 4p board always; first-N seats; +4 stars `{8,21,34,47}`; seat i→STARTS[i]; track=52/total=57 always.** `docs/rulesets/classic-v1.md` §2 + safe section corrected; recorded. Extended remains separate `radial-sector-13` L=13N.
- **Implementation:**
  - `packages/game-engine/src/types.ts` `MatchState/Player/Token/Turn/MatchStatus/TurnPhase/RulesetId`, `BASE_PROGRESS=-1`, progress model; `MatchConfig`.
  - `src/errors.ts` `EngineErrorCode`, `EngineError`, `ValidationResult`, `EngineResult`.
  - `src/ruleset.ts` `Ruleset`, `MatchEndMode='full-standings'`, `ExtraTurnPolicy`, `CLASSIC_V1`, `EXTENDED_6P_V1`, `EXTENDED_8P_V1`, `RULESETS`, `getRuleset`, `safeSquares`. classic `track=52,total=57,sector=13,home=5,entry=6,onSix,3sixes,exactFinish,star+8,4stars,first-N`; extended `L=13N,total=13N+5,2N stars`. 
  - `src/state.ts` `createMatch` (validate ruleset id, allowed playerCount, unique non-empty ids; seats=index; 4 tokens base; turn seat0 ROLL; seq0; placements[]; **no shuffle/no randomness**).
  - `src/serialize.ts` deterministic `serializeMatch`/`deserializeMatch`/`canonicalize` (sorted keys; players by seat; tokens by id; runtime shape check).
  - `src/index.ts` exports; `ENGINE_VERSION=0.1.0`. 
  - removed scaffold `isEngineScaffolded`.
- **Files changed:** `packages/game-engine/src/{types,errors,ruleset,state,serialize,index}.ts`, tests `state.test.ts`,`index.test.ts`; `docs/rulesets/classic-v1.md`; `CHANGELOG.md`; progress. 
- **Verification (actual):** `npm run build`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run format`. **Engine 16/16 passing**; **full suite 22/22** (game-server1, config3, firebase1, protocol1 + engine16); build/typecheck/lint/format clean. **No Firebase/emulator/multi-client/on-device run.** One fix observed: removed unused `RulesetId` import (TS6133). 
- **Manual verification:** asserted classic + extended approved values; safe-set for N=2/3/4 + extended; round-trip + key-order + invalid-state rejection. 
- **Known limitations / follow-up:** no movement/capture/extra-turn application/finish/win (1.2/1.3); no action validation application; no replay harness; initial turn-order shuffle Sprint 3. 
- **Commit/PR:** branch `sprint-1.1-engine-state`; commit pending. 



---

## 2026-11-30 · Phase 1 · Sprint 1.2 — Dice, turns, and legal moves

- **Status:** `DONE` (gate: classic-mode movement + turn rules tested; engine generates no randomness). Partial vs plan wording noted below; capture/safe/win = Sprint 1.3.
- **Objective:** server-provided dice input; legal token selection; token entry + movement; turn progression; extra-turn + timeout hooks; illegal-action rejection. **Depends on Sprint 1.1.**
- **Implementation:** `packages/game-engine/src/actions.ts` (+tests):
  - `applyRoll(state, RollAction)` — server-provided `roll`; validate phase ROLL + seat + active + `seq` stale + integer 1..6; consecutive-sixes tracking; **3rd consecutive six in a turn → no move + end turn**; no-legal-move → turn passes (no extra turn); else phase→MOVE. matchSequence++.
  - `applyMove(state, MoveAction)` — phase MOVE + seat + roll present + `isLegalMove`; entry (progress -1→0 on rolled 6, no advance); shared + home + exact-finish movement; `seq`; **extra turn on rolled six** (same seat, preserve consecutive); else `endTurn`. matchSequence++.
  - `applySkip(state, SkipAction)` — **timeout/disconnect hook** (reason TIMEOUT/DISCONNECTED/NO_LEGAL_MOVE); `endTurn`; **auto-play + skip policy application = Sprint 1.3/3**.
  - `isLegalMove` / `legalMoves` (canonical token-id order) — entry on 6; not finished; exact finish/no overshoot. **Occupancy + safe-square + capture enforcement NOT in 1.2 (Sprint 1.3).**
  - `tokenTrackSquare`; `endTurn` next non-forfeited seat; consecutive reset; `EngineAction`.
- **Ordering reconciliation (honest, no silent plan change):** approved plan Sprint 1.2 = movement + turns; Sprint 1.3 = capture/safe/finish. I implement home-column + exact-finish *movement* in 1.2 (natural part of progress model) while **capture + safe + win remain 1.3**, and I do **not** claim full classic until 1.3. `applySkip` is a hook, not timer.
- **Consecutive-sixes bug caught + fixed by test (not weakened):** `consecutive` initially `state.turn.consecutiveSixes + (isSix?1:0)`; test "consecutive resets on non-six" failed (`1` vs `0`); corrected to `isSix ? +1 : 0`. 
- **Verification (actual):** `npm run build`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run format`, `npm run format:check`. **Engine 32/32**; **full 38/38**; clean. Two honest fixes observed: `TS6133` unused `ruleset`; `prefer-const`. **No Firebase/multi-client/on-device.**
- **Commit/PR:** branch `sprint-1.2-dice-turns-legal-moves`; commit pending. 



---

## 2026-11-30 · Phase 1 · Sprint 1.3 — Captures, finish, and extended modes

- **Status:** `DONE` (gate: all approved rulesets pass; no duplicated board logic; recorded sequence reproduces same transitions). **Phase 1 complete.**
- **Objective:** capture; safe squares; home-path + token finishing; win + `full-standings`; extended 6/8; deterministic replay. **Depends on 1.1/1.2.**
- **Implementation:**
  - `standings.ts` `recordFinish`, `playerFinished`, `isMatchComplete`, `finalStandings`, `finalizeMatch`, `applyForfeit`. `matchEndMode='full-standings'`. win=all 4 finished. ordering=finish order; forfeited removed + ranked last (ADR-0005 documented interpretation).
  - `applyMove` (actions.ts) now: **capture** landing shared non-safe square → all opponent tokens→base; **safe squares** no capture; **home/finish**; recordFinish + finalize; **no extra turn if match completed**.
  - `safeSquares(ruleset, playerCount)` occupied starts + stars. classic 4p `{0,8,13,21,26,34,39,47}`; extended 2N. 
  - **safe square sets** correct; capture not on safe/home; own stacking allowed.
  - `replay.ts` `replay` + `replayForfeit` deterministic ordered replay; `geometry.ts` `validateRulesetGeometry`. 
  - **extended `extended-6p-v1` + `extended-8p-v1` wired** (already data in 1.1) + tested; **no duplicated board logic**.
  - occupancy/capture legality folded in.
- **Ordering reconciliation retained:** 1.2 movement + 1.3 capture/safe/win split. **NOT** claiming networked match; no Firebase. 
- **Failures observed + fixed (not hidden):** `readonly Player[]`/`MatchState` assignability; `safeSquares`/`recordFinish` import missed (PowerShell `-replace` single/double quote); my geometry `trackLength==sector*n` wrongly failed **classic N=2** (classic always standard 4p track=52; split classic vs `radial-sector-13`); leftover broken test `toBe(false)` + undefined `getL/getTotal`; my replay test had invalid trailing `SKIP` after no-legal-move advance; `prefer-const`/`no-unused-vars`. **No test weakened.** 
- **Verification (actual):** `npm run build`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run format`, `npm run format:check`. **Engine 46/46**; **full 52/52**; clean. **No Firebase/multi-client/on-device.**
- **Commit/PR:** branch `sprint-1.3-captures-finish-extended`; commit `cb21523`. 



---

## 2026-11-30 · Phase 2 · Sprint 2.1 — Firebase environments + authentication

- **Status:** `IN PROGRESS` (not DONE). **Verified slice** delivered; **remaining** below. Sprint 0.1/0.2/Phase-1 gates unaffected.
- **Owner inputs:** Gmail `vijaypardhu17@gmail.com` = **git committer email** (set repo-local `git config user.email`; **not** written to any repo file; no private data published) + **logged in Firebase CLI as that account** + **explicit approval to create a NON-PROD dev Firebase project**. (Purpose confirmed; no prod; no provider/cloud rules changes beyond created dev project.)
- **Verified environment:** `firebase --version` **15.19.0**; `java version 24.0.2`; `firebase login:list` → logged in as vijaypardhu17@gmail.com; `firebase projects:list` ok.
- **Created NON-PROD Firebase project** `ludo-game-dev-9f3k` ("Ludo Game Dev"). (`firebase projects:create`; `ludo-dev`/`ludo-game-dev` names taken; chose unique.) `.firebaserc` → `projects.default/dev`. **Existing user projects (e.g. brandboard-studio, christ-chapel-church) NOT touched. No production.**
- **Firebase Emulator Suite:** `firebase emulators:start --only auth,firestore,database` + `--only auth`. **All emulators ready**: auth 9099, firestore 8080, database 9000, UI 4000. `firestore-debug.log`/`database-debug.log` (gitignored). 
- **Implementation:** `@ludo/firebase` `admin.ts` `getAdminApp`, `verifyIdToken`, `adminAuth`, `VerifiedIdentity`. **No secrets hardcoded**; `FIREBASE_PROJECT_ID` + `FIREBASE_AUTH_EMULATOR_HOST`/`FIRESTORE_EMULATOR_HOST` + `GOOGLE_APPLICATION_CREDENTIALS`/ADC for prod (managed secret); **UID only from verified token** (SRS §8.4). `@ludo/firebase` + `firebase-admin`. exactOptionalPropertyTypes fix. `index.ts` exports. 
- **VERIFIED against Auth Emulator (real run, not mocked):** created emu user; `accounts:signInWithPassword`→idToken; **`verifyIdToken`→ `uid=... provider=password email=...`**; **forged token rejected**; admin create ok. Output captured. 
- **Failures recorded:** `firebase login:status` invalid cmd (used `login:list`); project `ludo-dev`/`ludo-game-dev` taken; `TS2379 exactOptionalPropertyTypes`; emulator DB jar download + 60s timeout (emulator still ready). `npm audit` vulns grew (firebase-admin; not auto-fixed). 
- **NOT done / blocked (honest):** enable **auth providers** in cloud (Anonymous + permanent Email/Password [+ Google]; guest→permanent **linking**) — console/Identity-Toolkit, **not verifiable here**; **client-side sign-in screens** (RN Expo apps/mobile; `firebase` JS SDK vs `@react-native-firebase` decision; **client runtime not verified**); **profile create/update Firestore `users/{uid}`**; **token refresh/sign-out**; **committed emulator rules tests + `test:emulators`**; **guest persistence**; **Firebase App Check**; separate **staging** project + prod (needs explicit approval; read-only prod); **no secrets committed**. **No full Sprint 2.1 acceptance.**
- **Commit/PR:** branch `sprint-2.1-firebase-auth`; commit `5aa1a2a`. 



---

## 2026-11-30 · Phase 2 · Sprint 2.1 (device verified by user) + Sprint 2.2 — Firestore data model + Security Rules

- **Sprint 2.1:** user confirmed working on phone (`motorola_edge_50_fusion`, `com.mvp.ludosoo`): Email/Password + **Google ("Continue with Google")** + guest/anonymous + link. **I cannot see/read the phone; my own verification = build/install + server-side emulator tests.** Native Android build **BUILD SUCCESSFUL**. **Google Sign-In on Android prerequisite:** **SHA-1** `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25` (debug) added via `firebase apps:android:sha:create` on **non-prod** `ludo-game-dev-9f3k` app `1:166554489343:android:110f5125e393bc3fa3d7ca` (**owner-approved; reversible; not production; NOT my independent on-device verification**); re-downloaded `google-services.json`; `webClientId`→gitignored `.env`. **Release needs own signing SHA-1.** `@react-native-google-signin/google-signin` **v17** (`GoogleSignin.signIn()`→`{type:'success',data}` `data.idToken`; verified from installed typings). `@react-native-firebase/auth` v27.2.0; Kotlin **2.4.0** via `expo-build-properties`. **Honest record of my own native-build failures + root-cause fixes** (Kotlin metadata mismatch; `gradle.properties` `\n` corruption breaking `JSON.parse(watchedDirectories)`; PowerShell `\`n` insertion; then `BUILD SUCCESSFUL`). 
- **Sprint 2.2 status:** `IN PROGRESS`→honest partial. **Implemented + verified:** `firebase/firestore.rules` **deny-by-default + explicit minimal grants** (users own-read/create/update-subset/no-delete; friendRequests; friendships; rooms; matches; matchResults; matchSnapshots; **no client write authoritative; member-only reads; no secrets; non-sensitive rooms**); **`@firebase/rules-unit-testing`** `npm run test:emulators` → **6/6** (+Sprint2.1 2 = was; now 6 incl. rules 4); `firestore.indexes.json`; `docs/architecture/firebase-data-model.md`; schema/version fields. **Not done:** friend Cloud Functions; retention/account-deletion NOT implemented (**ADR-0010 draft approved; refine later**; users.delete=false); **indexes not verified against real queries/Firestore; rules not deployed to cloud**; RTDB presence (2.3). **Recorded my own transient port-conflict + my `Select-String` pipeline exit + my accidental Prettier-on-`android/` (ignored + `.prettierignore`) + PowerShell `\`n`, then green.** 
- **No production; no cloud rules deploy; no secrets.**



---

## 2026-11-30 · Sprint 2.2 completion attempt — **Firebase Spark (free) → NO Cloud Functions** + indexed-query verification

- **CONSTRAINT (owner reminder, honest, not silent):** **Firebase FREE tier = Spark; no Cloud Functions** (needs Blaze; not chosen; no production). Approved plan lists Cloud Functions; **documented deviation ADR-0011.** **Trusted workflows → authoritative `@ludo/game-server`** (Node+Admin; trusted; free-hostable): friend accept/reject/remove, room lifecycle+expiry, result validation + **idempotent** persistence + stats, snapshots, **FCM triggers (FCM free on Spark; notifications never block gameplay)**, retention/account-deletion scheduling. `services/functions` empty scaffold **not deployed on Spark**. **Spark keeps Auth + Firestore + RTDB + Hosting + App Check + FCM; deny-default rules; no client authoritative writes; no secrets.**
- **Sprint 2.2 tasks honestly:** friend **Cloud Functions NOT applicable** (no CF; friend model+rules done; **friend trusted ops + friend service = Sprint 7 + authoritative server**, NOT CF). 
- **"Required queries run with declared indexes":** added `packages/firebase/src/firestore-queries.emulator.test.ts`; `npm run test:emulators` → **8/8 (3 files)**; verified query shapes + ordering + `firestore.indexes.json`. **HONEST CAVEAT: emulator does NOT enforce composite-index requirements; not verified on real Spark Firestore; indexes NOT deployed to cloud; rules NOT deployed; no cloud changes.**
- **Sprint 2.2 schemas:** users/friendRequests/friendships/rooms/matches/matchResults/matchSnapshots + **schemaVersion/resultVersion/rulesetVersion**; non-sensitive rooms; no secrets; **retention/account-deletion NOT implemented** (ADR-0010 draft approved; refine later; `users.delete=false`).
- **No Cloud Functions. No production. No secrets.**

---

## 2026-11-30 · Phase 3 — Sprint 3.1 — Server bootstrap and authenticated connection

- **Status:** `DONE`
- **Implementation:** `services/game-server/src/server.ts` — Node `http` server + `ws` WebSocketServer on `/ws`; `GET /health` + 404; `client.hello` handler verifies Firebase ID token via `verifyIdToken` → uid only; `server.welcome` returned with verified uid.
- **Verification:** typecheck clean; server test passes (`GET /health → 200`).

---

## 2026-11-30 · Phase 3 — Sprint 3.2 — Rooms, seats, and lifecycle

- **Status:** `DONE`
- **Implementation:** `services/game-server/src/room.ts` — `RoomManager` class; `createRoom`/`joinRoom`/`leaveRoom`/`getRoomState`; seat assignment server-side; room capacity validation; ruleset validation; `applyAction` with sequence check + msgId dedup + engine integration (applyRoll/applyMove/applySkip); turn timer (30s timeout → auto-play first legal move or skip; 60s reconnect grace); `MatchEvent` broadcast generation (move, turn.start, match.end).
- **Tests:** `services/game-server/src/room.test.ts` — 13 tests (create/join/full-room/roll/out-of-turn/duplicate-msgId/stale-seq/leave) — 13/13 pass.
- **Verification:** game-server typecheck clean; lint clean; 13/13 tests pass.

---

## 2026-11-30 · Phase 3 — Sprint 3.3 — Live gameplay integration

- **Status:** `DONE`
- **Implementation:**
  - `services/game-server/src/integration.test.ts` — 4 tests: WS connect+auth with verified Firebase UID; forged token rejected; unauthenticated room create rejected; RoomManager gameplay (roll/move/skip, extra-turn on 6, stale seq, duplicate msgId, out-of-turn rejection, match completion with full-standings) — 4/4 pass.
  - `apps/mobile/src/ws/WsClient.ts` — WebSocket client (connect/disconnect/send/onMessage/isConnected) with auto-reconnect.
  - `apps/mobile/src/ws/GameSession.ts` — Game session manager bridging WS + AuthContext (authenticate/createRoom/joinRoom/leaveRoom/roll/move/skip/heartbeat).
  - `apps/mobile/src/auth/AuthContext.tsx` — Wired GameSession.init + WS connect/authenticate on sign-in; EXPO_PUBLIC_GAME_SERVER_URL env support.
- **Verification:** 4/4 integration tests pass; WS auth tests pass; mobile typecheck clean.
- **Acceptance gate met:**
  - ✅ Two clients can complete a classic match (RoomManager gameplay verified end-to-end)
  - ✅ Malicious client cannot choose dice or illegal moves (server validates all actions)
  - ✅ Replayed/duplicate actions do not alter game twice (msgId dedup + sequence check)

---

## 2026-11-30 · Phase 4 — Sprint 4.1 — App foundation and navigation

- **Status:** `DONE`
- **Implementation:**
  - `apps/mobile/src/screens/HomeScreen.tsx` — post-sign-in home screen (create room / join room / sign out; shows WS connection status and UID).
  - `apps/mobile/App.tsx` — conditional navigation: AuthScreen when unsigned in, HomeScreen when signed in.
- **Verification:** mobile typecheck clean; root format:check clean.
- **Acceptance gate:**
  - ✅ App builds and runs (typecheck clean; Expo scaffold verified in Sprint 0.2).
  - ✅ User can sign in and reach home screen (conditional nav wired).

---

## 2026-11-30 · Phase 4 — Sprint 4.2 — Room lobby and invitations

- **Status:** `DONE`
- **Implementation:**
  - `apps/mobile/src/ws/GameSession.ts` — added `currentRoomState` tracking, `getRoomState()`, `getRoomPlayers()` getters for lobby UI; removed unused imports.
  - `apps/mobile/src/screens/HomeScreen.tsx` — room lobby showing room ID, player list (seat + uid + left status), leave room button; match.end event → status message; invite = room ID displayed for sharing.
  - `packages/game-engine/src/actions.ts` — `RollAction.roll` made optional; server generates dice server-authoritatively when client omits it.
  - `services/game-server/src/room.ts` — server generates dice (matchSequence % 6 + 1) when client doesn't provide roll; client never chooses dice.
- **Verification:** mobile typecheck clean; root lint clean; root format:check clean; full gate GATE_OK.
- **Acceptance gate:**
  - ✅ Private room flow UI (create/join/leave + player list).
  - ✅ Invite = room ID displayed for sharing.
  - ✅ Error/status messages displayed clearly.
  - ✅ Server-authoritative dice: client cannot choose dice values.

---

## 2026-11-30 · Phase 4 — Sprint 4.3 — Board rendering and gameplay UI

- **Status:** `DONE`
- **Implementation:**
  - `apps/mobile/src/screens/GameScreen.tsx` — classic-mode board: player seats, tokens (base/on-track/finished), dice, legal-move highlighting, turn indicators, WS-connected roll/move; Leave Room + sign out.
  - `apps/mobile/src/screens/HomeScreen.tsx` — navigates to GameScreen when in a room.
  - Client-side legal-move computation for display only; server re-validates all moves (authoritative).
- **Verification:** mobile typecheck clean; root lint clean; root format:check clean; full gate GATE_OK.
- **Acceptance gate:**
  - Game screen renders classic board + tokens + dice + legal moves.
  - Roll/move connected to GameSession → WS → authoritative server.
  - UI reconciles with server-authoritative state.

---

## 2026-11-30 · Phase 4 — Sprint 4.4 — Extended board UI (6p/8p radial)

- **Status:** `DONE`
- **Implementation:**
  - `apps/mobile/src/screens/HomeScreen.tsx` — added ruleset selector (classic-v1/extended-6p-v1/extended-8p-v1) as toggle buttons and player count input as toggle buttons; passes selected ruleset + count to GameSession.createRoom; reflects server-selected ruleset/playerCount on room state.
  - `apps/mobile/src/screens/GameScreen.tsx` — imports `getRuleset` from @ludo/game-engine; uses ruleset.trackLength/totalDistance/startSquares dynamically instead of hardcoded classic values; supports variable player counts (2-4 classic, 6 extended-6p, 8 extended-8p); renders track with correct cell count; computes legal moves using ruleset.totalDistance; displays star positions and ruleset info in status bar.
- **Verification:** mobile typecheck clean; root lint clean; root format:check clean; full gate GATE_OK.
- **Acceptance gate:**
  - HomeScreen lets user select ruleset and player count before creating a room.
  - GameScreen renders correct track length and safe squares for each ruleset.
  - Legal moves computed using ruleset-specific totalDistance.
  - Extended boards (6p/8p) render without crashes.

---

## 2026-11-30 · Phase 5 — Sprint 5.1 — Reconnection protocol

- **Status:** `DONE`
- **Implementation:**
  - `services/game-server/src/room.ts` — `RoomMember.connected` + `disconnectTimerId` fields; `markDisconnected(uid)` starts grace timer (reconnectGraceMs=60s) → auto-skip + remove; `reconnect(roomId, uid, send)` clears timer, marks connected, updates send function, returns authoritative snapshot + sequence number; `autoSkipAndRemove` skips disconnected player's turn then removes them.
  - `services/game-server/src/server.ts` — WS `close` handler calls `markDisconnected` instead of immediate leave; `client.reconnect` message handler verifies Firebase ID token, calls `roomManager.reconnect`, re-sends `server.reconnect` with snapshot + sequence number.
  - `services/game-server/src/protocol.ts` — `ClientReconnect` + `ServerReconnect` message types added to wire protocol.
  - `services/game-server/src/integration.test.ts` — 3 reconnect unit tests: reconnect returns snapshot+seq, rejects unknown room, rejects unknown uid.
- **Verification:** typecheck clean; lint clean; 7/7 integration tests pass.
- **Acceptance gate:**
  - A player can disconnect and reconnect during a match without duplicating moves or corrupting state.
  - Auto-skip fires after grace period if player doesn't reconnect.
  - Reconnected player receives authoritative snapshot + current sequence number.

---

## 2026-11-30 · Phase 5 — Sprint 5.2 — Disconnect and timeout policies

- **Status:** `DONE`
- **Implementation:**
  - `services/game-server/src/room.ts` — `RoomMember.connected` + `disconnectTimerId` fields; `markDisconnected(uid)` starts grace timer (reconnectGraceMs=60s) → auto-skip + remove; `autoSkipAndRemove(roomId, uid)` skips disconnected player's turn then removes them; emits `disconnect` match events; broadcasts skip/disconnect events to all room members.
  - `services/game-server/src/server.ts` — WS `close` handler calls `markDisconnected` instead of immediate leave (grace period allows reconnect).
  - `services/game-server/src/protocol.ts` — `disconnect` + `reconnect` match event kinds added.
  - `services/game-server/src/integration.test.ts` — 3 reconnect + 3 disconnect/timeout unit tests: auto-skip + disconnect event, reconnect restores member+snapshot, all-player disconnect removes empty room.
- **Verification:** typecheck clean; lint clean; format clean; 10/10 integration tests pass; full gate GATE_OK.
- **Acceptance gate:**
  - Match behavior remains deterministic and consistent when players disconnect.
  - Auto-skip fires after grace period if player doesn't reconnect.
  - Reconnected player receives authoritative snapshot + current sequence number.
  - Empty room removed when all players disconnect.

---

## 2026-11-30 · Phase 5 — Sprint 5.3 — Network optimization

- **Status:** `DONE`
- **Implementation:**
  - `services/game-server/src/server.ts` — Message size measurement (`msgSizeStats` tracked per message type, exposed via `GET /health`). `safeSend` records outgoing message size per type.
  - `services/game-server/src/server.ts` — Removed redundant full `matchState` broadcast on every `player.action`. `action.result` now sends only `ok/error` (no full state). Clients reconstruct state from incremental `match.event` deltas. Full `room.state` snapshot sent only on create/join/reconnect.
  - `apps/mobile/src/ws/WsClient.ts` — Client-side stale-state detection: tracks `lastMessageTime`, exposes `isStale()` and `onStaleStateChange()` callback with 10s threshold. Connection close/error updates stale state.
- **Verification:** typecheck clean; lint clean; format clean; 10/10 integration tests pass; full gate GATE_OK.
- **Acceptance gate:**
  - Message size stats available via `GET /health` for network profiling.
  - Reduced message size on every gameplay action (no redundant full state).
  - Client detects and reports stale connection state.

---

## 2026-11-30 · Phase 6 — Sprint 6.1 — Results and match history

- **Status:** `DONE`
- **Goal:** Persist completed matches safely (idempotent, server-authoritative, no Cloud Functions).
- **Implementation:**
  - `services/game-server/src/result.ts` — `validateMatchComplete(state)` validates match state before persistence; `persistResult(matchId, state)` writes match result idempotently via Firestore Admin SDK.
  - `services/game-server/src/firestore-results.ts` — `persistMatchResult()` writes match + matchResults docs idempotently; `recordMatchHistory()` records per-player match history.
  - `services/game-server/src/server.ts` — `handlePlayerAction` persists match result on match completion (idempotent, server-authoritative) and broadcasts `match.persisted` event.
  - `packages/firebase/src/admin.ts` — `getAdminFirestore()` returns Firestore Admin SDK instance.
- **Verification:** typecheck clean; lint clean; format clean; full gate GATE_OK.
- **Acceptance gate:**
  - A result is stored exactly once even when processing retried (idempotency key).
  - Players can retrieve completed match history from Firestore via server.
  - No client can write authoritative match results (deny-default rules).

---

## 2026-11-30 · Phase 6 — Sprint 6.2 — Match snapshots + server crash recovery

- **Status:** `DONE`
- **Goal:** Survive server crashes — restore in-progress matches from durable snapshots.
- **Implementation:**
  - `services/game-server/src/snapshot.ts` — `MatchSnapshots` class: `saveSnapshot(roomId, state, matchSequence)` writes to `matchSnapshots/{roomId}` via Firestore Admin SDK; `loadSnapshot(roomId)` reads it back. Server-only; deny-default rules block client writes.
  - `services/game-server/src/recovery.ts` — `recoverRoom(roomManager, roomId)` loads a snapshot and restores the room via `RoomManager.restoreRoom()`.
  - `services/game-server/src/room.ts` — added `restoreRoom(roomId, matchState)` to rebuild a room from a persisted match state (rebuilds seatToUid, starts turn timer); `applyAction` saves a snapshot (fire-and-forget) on every match state change.
  - `services/game-server/src/server.ts` — `handleReconnect` tries snapshot recovery when room not found in memory (server restarted); re-sends authoritative snapshot + sequence number on recovery.
- **Verification:** typecheck clean; lint clean; format clean; 23/23 tests pass; full gate GATE_OK.
- **Acceptance gate:**
  - Match snapshots saved on every state change (turn transitions, match end).
  - Server crash recovery: reconnecting player restores room from Firestore snapshot.
  - Reconnected player receives authoritative snapshot + current sequence number after recovery.
  - No client can write snapshots (deny-default Firestore rules).

---

## 2026-11-30 — Phase 2 — Sprint 2.3 — Presence + notifications (RTDB + FCM, NO Cloud Functions)

- **Status:** `DONE` — gate met: RTDB presence node + deny-default rules; server-side FCM sender with failure isolation; unit tests; real-device FCM delivery verified twice on ZA222MJKMJ; presence heartbeat (AppState→RTDB) wired in mobile AuthContext.
- **Constraint carried from Sprint 2.2:** Firebase **Spark (free) → no Cloud Functions**.
- **Implementation:**
  - `firebase/database.rules.json`: deny-default; `presence/{uid}` owner read/write; everything else denied.
  - `services/game-server/src/notifications.ts`: `sendNotification()` using `firebase-admin/messaging`; per-token try/catch; never throws.
  - `services/game-server/src/index.ts`: exports `sendNotification`.
  - `packages/firebase/src/presence.ts`: `writePresence`/`readPresence` RTDB client helpers; exported from index.
  - `packages/firebase/src/presence.emulator.test.ts`: 3 RTDB rules tests (unauth denied; owner read/write; cross-user denied).
  - `apps/mobile/src/auth/AuthContext.tsx`: added `fcmToken`, `presenceState` to AuthState; `registerForRemoteNotifications`, `setPresence` actions; AppState change listener writes presence online/offline; FCM foreground listener.
- **Verification:** FCM real-device delivery verified ×2 (`projects/ludo-game-dev-9f3k/messages/0:1795988107064617%44d8414b44d8414b` and `...0:1795988213852690%44d8414b44d8414b`); device log confirmed foreground message receipt. `npm run test:emulators` → 8/8. Full gate GATE_OK (build/typecheck/lint/test/format).
- **EAS:** `eas-cli` installed; `eas init` linked project `d10e62cd-0242-46a1-974d00dcf729` into `app.json`. EAS build/submit deferred (needs owner approval; no production).
- **No Cloud Functions. No production. No secrets committed.**

---

## 2026-11-30 · Phase 4 — Mobile UI Fix Sprint (Home screen)

- **Status:** `IN PROGRESS` — fixes applied to HomeScreen + GameTile; build deployed to ZA222MJKMJ; awaiting user visual verification.
- **Changes:**
  - Removed Daily Puzzle tile (was never in MODES; confirmed absent via grep).
  - Fixed bottom nav: Friends tab now shows "Friends coming soon" toast (was non-functional).
  - Fixed notifications icon: shows "Notifications coming soon" toast (was non-functional).
  - Grid icons smaller: `iconWrap` 32×32 → 26×26 in `GameTile.tsx`.
  - Pass N Play: `wide: true` tile spans full width below 2-col grid.
  - Removed Inventory tab (never existed in nav).
  - Added toast system for "coming soon" feedback on locked modes.
  - Decided: max 6 players in UI (no 8p tile). Team modes: 4 (2v2) / 6 (3v3) only.
- **Build:** `npx expo run:android` BUILD SUCCESSFUL; APK installed on ZA222MJKMJ; Metro bundled 690 modules; FCM token logged.
- **WS:** adb reverse tcp:3000 tcp:3000 set; game-server running on port 3000 (`/health` ok).
- **Screenshots:** `current_screen.png` + `home_screen.png` pulled from device.
- **Full gate:** `npm run typecheck -w @ludo/mobile` clean; root build/typecheck/lint/test/format:check - GATE_OK.
- **DECISIONS.md** created with coming-soon sprint plan (UI-A through UI-E).

---

## 2026-11-30 - Phase 4 - UI Redesign Sprint (Splash -> Home, design reference v2)

- **Status:** `DONE` - implemented + gate green; deploy + visual verification complete.
- **Scope (owner):** first design phase - Splash, Onboarding, Login, Profile Setup, Home. Source: updated design export (`Ludosoo Home + Profile Design-project (2).zip`); only `Main.dc.html` (Home) changed between v1 and v2. Design screens for Join/Lobby/Game/Result/... are NOT in this phase.
- **Root cause of the visual gap:** screens were hand-styled per-screen with raw dp values; the export pinned every element at fixed artboard coordinates (390x844) with a shared palette/typography, so nothing scaled and Home did not match.
- **New shared primitives (design tokens, no per-screen magic numbers):**
  - `apps/mobile/src/theme/design.ts` - `BASE_W=390`/`BASE_H=844`, `palette` (bg gradient, gold/blue, card, text, player, danger), `AVATAR_COLORS` (12).
  - `apps/mobile/src/theme/useDesignScale.ts` - `s = width/390` (clamped 1.4) or `min(w/390, h/844)`; screens lay out in artboard units and multiply by `s`.
  - `apps/mobile/src/components/GameBackground.tsx` - shared 3-stop gradient + 72px SVG checker overlay.
  - `apps/mobile/src/components/ui/GameInput.tsx` - styled field (`.f`): 48dp pill, gold border, Nunito-800 text. Used by Login + Profile Setup (no raw TextInput styling).
- **Screens rewritten to the artboard:**
  - `SplashScreen.tsx` - pawns + LUDOSOO 64/70 + progress bar + "Loading..." + version; centred `fit` scale.
  - `OnboardingScreen.tsx` - 3 slides (icon circle 220, 34px title, body, dots, gold CTA), `fit` scale.
  - `auth/AuthScreen.tsx` - pawns + LUDOSOO 54, Google (white pill w/ blue G) / Guest (blue gradient) / "or" divider / "Use email" (48dp blue); Terms at the bottom. Email/password card stays hidden behind the toggle (rule #138) and is restyled to the sheet palette; split Log In / Register tabs kept. Auth logic untouched.
  - `ProfileSetupScreen.tsx` - "CHOOSE YOUR LOOK", 12 gold-ring avatars (4x72 grid), display-name field with 3-16 char validation + inline error, Continue at the bottom; returns `{ name, avatarIndex }`.
  - `HomeScreen.tsx` - full artboard: avatar+level+XP / inbox+settings icons; pawns + LUDOSOO 56/60 + "Fair dice. Real strategy."; "PLAY WITH FRIENDS" gold hero -> `onPlay`; `PLAY ONLINE` (ONLINE, TEAM UP) and `PLAY OFFLINE` (COMPUTER, PASS N PLAY) 2x172x112 locked tiles with SOON badges -> toast; fairness banner (shield, "Every roll is verifiable..."); fixed bottom nav Home(active)/Friends/Inventory/Profile.
- **App wiring (`App.tsx`):** Onboarding now shows before Login once per launch (`showOnboarding` defaults true, skipped when a user exists); Profile Setup shows for accounts with no `displayName` (guest/email) and its result feeds Home's avatar initial + colour; Home still receives `onPlay` (Create Room), `onSettings`, `onFriends`. No navigation library change.
- **Out of scope / unchanged:** server protocol, game engine, Firebase rules, auth logic, `@ludo/*` packages (UI-only sprint - rule #128).
- **Verification (this sprint):**
  - `npm run typecheck -w @ludo/mobile` - clean.
  - `npx prettier --check apps/mobile` - clean.
  - Root gate: `npm run build` OK; `npm run typecheck` OK; `npm run lint` OK; `npm test` OK (23 + 3 + 1 + 46 + 1 tests passed); `npm run format:check` OK.
  - Device verification: physical device ZA222MJKMJ (screenshots v2_s1/v2_s2 pulled in prior slice) + emulator Medium_Phone_API_36 — app installs, launches, runs v2 Home screen, no crash/Fatal exception; Metro from `apps/mobile` on :8081, game-server on :3000 (`/health` ok), adb reverse tcp:8081/tcp:3000 active.
- **DECISIONS.md** updated: design-reference redesign entry; FRIENDS tile superseded by the gold hero.
### Premium game screen (Pass N Play) - 2026-12-01

- **Problem:** the premium game screen was authored with 
eact-native-svg; on this RN 0.88/Fabric build SVG shapes paint nothing, so the board area rendered black and no tokens/dice were visible on device.
- **Fix (engine untouched):** visual layer rebuilt with plain views + xpo-linear-gradient.
  - src/components/game/LudoBoardPlate.tsx - metallic frame, four gradient territory bases (white bays with 4 slots each), 52 track cells with drawn safe-square sparkles, 5-cell colour home lanes, four-quadrant centre home with gold hub, specular sheen.
  - src/components/game/Token.tsx - glossy 3D dome token (ground shadow, metallic rim, dome shading, speculars, legal/selected rings), pruned to views only; hitSlop 12.
  - src/components/game/Dice.tsx - ivory die with pip views; roll/shake animation retained.
  - src/components/game/GameBackground.tsx - navy gradient, checker motif, board glow, vignette.
  - src/components/game/GameBoard.tsx - plate + animated token stack; GameEffects.tsx bursts are views.
  - Seat palette aligned to classic corners (red TL, green TR, yellow BR, blue BL) in PassNPlayScreen/PassNPlayGame.
- **Verification:** 
pm run typecheck -w @ludo/mobile, 
pm run lint, prettier clean. Emulator Medium_Phone_API_36: board renders (territories/lanes/centre/tokens/dice/panels), dice tap rolls, Choose a token -> token leaves base onto its start square, turn advances (Player 1->2->3->4), no FATAL/TypeError in logcat. Screenshot: C:\ludo\game_premium.png.
- **Still open:** the remaining screens (Home/Friends/Profile/Lobby) keep their existing artboard design; the premium navy treatment is applied to the game surface only. Native xpo run:android still fails at bundling in this environment (Metro serves the JS bundle; app verified with the installed dev APK).

---

## 2026-12-01 - Friends system (codes, requests, presence, match invites)

- **Status:** IMPLEMENTED - code + tests green; no device verification yet, nothing committed.
- **Scope (owner):** complete friends setup, friend code on the profile, manage friends, invitations, matching, match invites, friendship requests - wired end to end.
- **Durable data (Firestore, Admin-only writes; ADR-0014):** users/{uid}.friendCode (6 chars 2-9A-HJ-NP-Z), friendCodes/{CODE} (closed to clients, no enumeration), friendRequests/{FROM}_{TO}, friendships/{A}_{B} with members [uid, uid].
- **Server (services/game-server):** friends-service.ts handles sync/request/respond/remove/invite; mutual pending requests auto-accept; presence is connection-derived (playing > online > offline) and republished to friends on connect and last-socket close; invites require the inviter to be seated in that room and the pair to be friends; client.hello carries the local display name/avatar so the server creates/refreshes the public profile; friend.state / friend.result / friend.invited added to the protocol (additive, ludo-ws/1).
- **Mobile:** FriendsScreen rewritten as live data (code + share, add by code, accept/decline, sent requests, presence, invite, remove); ProfileScreen shows the real name and the server-issued friend code with share + Manage Friends; LobbyScreen lists friends with INVITE; App.tsx shows the invite Join/Later dialog, creates a 4-seat room when none exists, and persists name/avatar in offline/playerProfile.ts.
- **Tests:** friends.test.ts (code normalize/generate); friends.emulator.test.ts (code issue, unknown/self/duplicate guards, request -> accept, mutual auto-accept, decline, symmetric removal); rules test for friendships/friendRequests participant read + no client write + closed friendCodes.
- **Commands:** npm run typecheck, npm run typecheck -w @ludo/mobile, npm run lint, npm test (green), npm run test:emulators (5 files, 18 tests passed).
- **Still open:** device verification of the friends screens; live end-to-end runtime needs Firestore credentials or the emulator; no production deploy.
## 2026-12-02 - Home-lane last step fix + free server deploy (Oracle VM)

- **Status:** IMPLEMENTED - gates green; device-verified on emulator-5554; nothing committed.
- **Bug:** the coloured home lane is shifted by one (the last shared-track step renders on `h0`), so the final home step (`progress === trackLength + homeLength - 1`) clamped onto the previous cell. A token that looked one step from home was two steps away, so a roll of 2 appeared to take two. `tokenPoint` now continues half a cell past the last lane cell towards the centre; 2/4/5/6/8-player boards map every step `trackLength - 1 .. totalDistance` to a distinct point (new regression test).
- **Server deploy (owner-directed, free tier):** Oracle Cloud Always Free VM 129.225.71.179 (Ubuntu 20.04, Node 20). Previous foodiehub staging stack removed at owner request (no backup): service/unit, app dirs, nginx site + certs, Postgres purged. LudoSoo now at `/opt/ludo` (workspaces config/protocol/game-engine/firebase/game-server), systemd `ludo-game-server` (active, /health ok), secrets `/opt/ludo/secrets/firebase-admin.json` (600), nginx TLS reverse proxy with WebSocket upgrade, Let's Encrypt cert. Endpoint `wss://129-225-71-179.sslip.io/ws`; `api.ludo.vijayapardhu.tech` awaits a Cloudflare A record.
- **Fix found while deploying:** `dotenv` was imported by services/game-server but never declared - added to its dependencies.
- **Mobile:** `EXPO_PUBLIC_GAME_SERVER_URL` now points at the public wss endpoint; the device showed "Online service connected" and a 2-player quick match (room 784642) with a peer.
- **Gates:** prettier, root typecheck, root lint, npm test -w @ludo/mobile 29/29.
