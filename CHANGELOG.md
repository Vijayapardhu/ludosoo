# Changelog

All notable changes. Semantic-ish versioning per package later. `Unreleased` until first release.

## Unreleased

### Ludo capture, movement feedback, and dice polish (2026-12-01)
- `classic-v1` capture on a non-safe shared square now grants one additional roll, as the owner-selected house rule recorded in ADR-0012; public rule sources describe this as variant-specific, not universal.
- Captured tokens animate backwards along their board route to base. Each route step gets a contained cell-wave, soft tick sound, and haptic; token entry now gets a stepped animation too.
- Added a pulsing active-yard border, stronger dice-roll/landing haptics, and a delayed pass after a no-move roll so the die shows the result before the next player becomes active.
- Dice now tumbles across three axes with a brief landing bounce; the initial face remains one. Slot centers are pure white.

### Premium game screen rebuilt without SVG (2026-12-01)
- `react-native-svg` shapes painted nothing on this RN/Fabric build, so the premium Pass N Play screen rendered a black board. The visual layer is now plain React Native views + `expo-linear-gradient`:
  - `components/game/LudoBoardPlate.tsx` - 15x15 plate: metallic frame, gradient territory bases with white token bays, 52-cell track, drawn safe-square sparkles, 5-cell colour home lanes, four-quadrant centre home with gold hub and plate sheen.
  - `components/game/Token.tsx` - glossy 3D dome token (ground shadow, metallic rim, dome shading, speculars) replacing the SVG pin; `hitSlop` 12 for tap tolerance.
  - `components/game/Dice.tsx` - ivory die with pips as views, roll/shake animation kept.
  - `components/game/GameBackground.tsx` - navy gradient, checker motif, board glow, vignette.
  - `components/game/GameBoard.tsx` stacks plate + animated tokens; `GameEffects.tsx` bursts are views.
- Seat palette order aligned to the classic board corners: red TL, green TR, yellow BR, blue BL.
- Verified on emulator-5554: bases/lanes/centre/tokens/dice/panels render; dice tap rolls, `choose a token` -> token leaves base onto its start square, turn advances.

### Pass N Play bottom drawer + offline mode entry (2026-12-01)
- Home `PASS N PLAY` tile now opens a bottom drawer styled like the Play-with-Friends sheet (Quick default / Team Up; players 2–6, Team Up limited to 4 or 6) and no longer shows a `SOON` badge.
- `CONTINUE` goes straight to the lobby step (names + seat colours → `START` → board); `Resume saved game` keeps the saved-games step reachable.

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


### Sprint 1.1 — pure engine: state + versioned ruleset + deterministic serialization (2026-11-30)
- @ludo/game-engine .1.0: 	ypes (MatchState/Player/Token/Turn/MatchStatus/RulesetId, BASE=-1, progress model), rrors (EngineError/ValidationResult/EngineResult), versioned Ruleset + classic-v1/xtended-6p-v1/xtended-8p-v1 data + safeSquares, createMatch (all approved player counts; validation; no randomness), deterministic serializeMatch/deserializeMatch/canonicalize. 16 engine tests. **No movement/capture yet (1.2/1.3).**
- Rule clarification (owner-approved, no silent invention): classic 2-3 on **standard 4-player board**, first-N seats, START={0,13,26,39}, **4 stars {8,21,34,47} always safe**; classic-v1 always track=52/total=57. docs/rulesets/classic-v1.md §2 corrected.
### Sprint 1.2 — dice, turns, legal moves (2026-11-30)
- pplyRoll/pplyMove/pplySkip, isLegalMove/legalMoves, consecutive-sixes, extra-turn-on-six, matchSequence + seq stale rejection, illegal rejection, timeout hook. No randomness. Capture/safe/win = Sprint 1.3. Engine 32 tests; full 38. Fixed consecutive-reset bug (test), TS6133, prefer-const.

### Sprint 1.3 — captures, safe squares, finishing, win/full-standings, extended 6/8, replay (2026-11-30)
- capture-on-non-safe; safe squares; home + exact finish; ull-standings; pplyForfeit; xtended-6p-v1/xtended-8p-v1 wired; alidateRulesetGeometry; eplay. Phase 1 complete. Engine 46; full 52. Fixed readonly/assignability, import, geometry-classic-N<4, test, lint.

### UI Redesign Sprint - Splash -> Home (design reference v2) (2026-11-30)
- Mobile UI re-implemented against the updated design export (390x844 artboard): shared `palette`/`useDesignScale`/`GameBackground`/`GameInput` primitives; SplashScreen, OnboardingScreen, LoginScreen (auth/AuthScreen.tsx), ProfileSetupScreen and HomeScreen rewritten to the reference layout.
- Artboard scale (`s = width/390`, or `min(w/390, h/844)` for fixed full-screen artboards) replaces per-screen dp magic numbers; all screens were checked for the 360x640 / 390x844 / 412x915 portrait targets.
- App flow: onboarding is shown before login once per launch; Profile Setup collects avatar + display name for accounts without a `displayName` and feeds the Home avatar chip.
- UI-only: no changes to the game engine, server protocol, Firebase rules or auth logic. Auth/login behaviour (Google/guest prominent, email behind a toggle, split Log In/Register) is unchanged.
- Verified: mobile `tsc` clean; root build/typecheck/lint/test/format:check green.
