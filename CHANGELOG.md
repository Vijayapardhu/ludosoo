# Changelog

All notable changes. Semantic-ish versioning per package later. `Unreleased` until first release.

## Unreleased

### Home-lane final step no longer overlaps; free server deploy on Oracle VM (2026-12-02)
- `tokenPoint` gave the last home step no cell of its own: the lane is shifted by one (the last track step already renders on `h0`), so `progress === trackLength + homeLength - 1` clamped onto the previous cell. A token drawn one step from home was in fact two steps away, so a roll of 2 looked like it "took two instead of one". The final home step now continues half a cell past the last lane cell towards the centre, and every step from `trackLength - 1` to `totalDistance` maps to a distinct point on 2/4/5/6/8-player boards (regression test in `boardGeom.test.ts`).
- Authoritative game server deployed (free tier, no cost): Oracle Cloud Always Free VM `129.225.71.179` (Ubuntu 20.04, Node 20). Old foodiehub staging stack removed at owner request (no backup). `/opt/ludo` holds `@ludo/config|protocol|game-engine|firebase|game-server`, systemd unit `ludo-game-server`, secrets at `/opt/ludo/secrets/firebase-admin.json` (mode 600), nginx reverse proxy with WebSocket upgrade, Let's Encrypt TLS. Public endpoint: `wss://129-225-71-179.sslip.io/ws` (`api.ludo.vijayapardhu.tech` pending a DNS A record). `dotenv` was used but undeclared — now a real dependency of `@ludo/game-server`.
- Mobile now targets the public server via `EXPO_PUBLIC_GAME_SERVER_URL` (`apps/mobile/.env`, example updated). Device evidence on emulator-5554: "Online service connected", quick-match 2 players formed room 784642 with a peer, board rendered with both seats.
- Gates: prettier, root typecheck, root lint, `npm test -w @ludo/mobile` 29/29 green. No production deploy beyond the owner-requested VM.

### Token home-lane entry, active-only dice, symmetric board panels (2026-12-02)
- Token route turns into the middle of the coloured arm three steps after the entry star: `tokenPoint` maps the last track step and final home step onto the inner lane, so the path runs `… (0.5,8.5) → (0.5,7.5) → (1.5,7.5) …` instead of detouring through the cell before the start square and jumping in diagonally.
- `PlayerCard` renders the die only on the active player's panel; inactive seats show avatar + name, departed seats keep the `LEFT` label.
- Home lanes are divided into visible cells: every coloured home-lane box is outlined in white (`strokeOpacity` 0.78) instead of one solid colour bar with no separators.
- `PassNPlayGame` and `GameScreen` size the board with a two-pass solve (`bottomPanelGap === boardGap`) so the panel gap above and below the board is identical at every screen size.
- Device evidence on emulator-5554: one `Roll dice` node (active panel) and a plain `Player panel` for the inactive seat; measured 84 px gaps above and below the board, both cards 360 px wide. Gates: prettier, mobile typecheck, mobile tests 28/28, root lint/typecheck green. No production deploy.

### Custom in-app dialogs and top-anchored game banners (2026-12-02)
- Replaced both platform `Alert.alert` calls in App.tsx (match invite and exit confirmation) with `GameDialog`: an in-app animated bottom sheet with a dimmed backdrop, a drag handle, themed buttons, backdrop-tap dismissal and Android back dismissal. The exit prompt now overlays the screen instead of blanking it.
- Game alerts moved out of the footer status strip into `TopBanner`: a non-blocking, top-anchored banner below the top app bar with tone colours (info/success/warn/error), slide-in/out and tap to dismiss. Both Online GameScreen and Pass N Play use it; the footer keeps only the persistent turn instruction.
- New components: `apps/mobile/src/components/ui/GameDialog.tsx`, `apps/mobile/src/components/ui/TopBanner.tsx`.
- Gates: prettier, mobile typecheck, root lint and `npm test -w @ludo/mobile` (28 tests) green. Embedded dual-ABI debug bundle built from C:\ludo; no production deploy.

### Settings, Notifications, FCM push, and invite-join fix (2026-12-02)
- Settings and Notifications are working full-screen pages with persisted preferences, a live notification inbox, mark-read/clear and join-room actions; the Home top bar places a proper cog icon and bell on the right.
- FCM: the client registers its token and sends it to the authoritative game server; the server pushes friend requests, accepted friends and match invites through Firebase Admin, with send failures isolated from gameplay.
- Match-invite Join now resolves the matching invite rows before joining the room, so the row becomes `JOINED - see you on the board` instead of offering Join again. `joinOnlineRoom` is a hoisted function because the invite handler is registered on the first render, which returns early before an arrow-function binding would exist.
- Device-verified on emulator-5554 with the embedded dual-ABI APK: Charlie's live invite produced the Join dialog; tapping Join entered the 2-player board with real names and no React Native exception, and the inbox shows both invites as joined with no Join button. Gates: prettier, mobile typecheck, lint and all package tests green. No production deploy.

### Online board parity, real names, leaver standings, profile stats (2026-12-02)
- The online game now animates exactly like Pass N Play: the board tracks server snapshots and animates the engine path (per-cell reach, landing hop, capture ghost glide, per-cell wave highlight and sounds) whenever a `room.state` / `action.result` snapshot advances `matchSequence`; a client that missed a turn snaps straight to the new positions instead of replaying the whole path.
- Real names everywhere: `room.state.players` and the lobby seat list carry each seat's display name (no more "Player 1/2/3"); departed seats show "<name> left", the online player cards and the board hub show seat names, and the friends list shows the friend's actual name.
- Leaver standings: when a player leaves a live match the seat is marked forfeited and finishes **last** while the rest keep playing (1v1: the survivor wins immediately); the server now derives its final standings from engine standings including forfeited seats, so placements are always complete (ADR-0015).
- Profile is real: new `profile.stats` server message returns matches played / wins / win rate / best placement / tokens captured / tokens home from the existing match history plus friend counts, avatars are pickable from the profile, and the screen has no placeholder rows.
- Server: `services/game-server/src/stats-service.ts` (match-history aggregation), seat names threaded through `room.state`, `matchmaking.found` and reconnect payloads.
- Verified: root `typecheck`, `lint`, engine/server/mobile test suites green; online match exercised on device.

### Friends system: codes, requests, presence, match invites (2026-12-01)
- Friend codes are issued per account (6 chars, `2-9A-HJ-NP-Z`) and shown on Profile; tapping the code opens the share sheet. Codes live in a `friendCodes/{CODE}` lookup table that no client can read, so codes can be shared but not enumerated.
- Friends screen is live data: add by code, accept/decline incoming requests, see sent requests, friends with online / in-a-match / offline presence, remove a friend, and invite a friend into a match. Mutual requests auto-accept.
- Presence is connection-derived on the game server (`playing` > `online` > `offline`) and pushed to a player's friends on connect and last-socket close; RTDB presence is not required.
- Match invites: a friend receives a Join dialog and joins the inviter's room; invites are rejected unless the inviter is actually seated in that room and the two are friends.
- Server: new trusted friend workflows in `services/game-server/src/friends-service.ts` plus protocol messages `friend.sync`, `friend.request`, `friend.respond`, `friend.remove`, `friend.invite` → `friend.result`, and pushed `friend.state` / `friend.invited` (ADR-0014).
- `client.hello` now carries the locally chosen display name/avatar so the server can create and refresh the public profile; the name is persisted on the device (`offline/playerProfile.ts`) so setup is not repeated.
- Lobby (private rooms) lists friends with an invite button; Firestore rules keep friendships and requests server-write-only and close `friendCodes` entirely.

### Online play: public quick match + private rooms (2026-12-01)
- Home `ONLINE` tile now opens a Quick match screen (2 / 4 / 5 / 6 seats, exact-size tables) that joins a server-owned public queue; the search screen and the waiting room share the lobby, which shows seats filling and cancels the search or leaves the room on back.
- Private room codes (create / join) now use the same lobby: the board opens automatically only when every seat holds a real player, matching the server's full-match gate.
- The online game screen is driven entirely by authoritative `room.state` snapshots (`packages/game-engine` `MatchState`), reusing the Pass N Play board and cards. Dice and token taps send intents only; leaving a live match forfaits the seat.
- Server: `matchmaking.join` / `matchmaking.cancel` with FIFO exact-size queues, `matchmaking.waiting` progress updates and `matchmaking.found` (room id, seat, full state); rooms start turns only once full (ADR-0013).
- Supersedes ADR-0004's public-matchmaking deferral; team play stays out of scope.

### Dice animation rework, full sound set, and capture reward in every ruleset (2026-12-01)
- The die is now a 2D roll: a tossing tumble (spin + hop + squash) while the roll is in flight, then an eased landing on the next upright face with a bounce, a squash on impact and a ground shadow that tracks the hop. The face is blank white before the first roll.
- Added sounds for the whole game loop: die roll start, die landing, token pickup, per-cell step ticks, star landing, capture, token home, turn change and victory — each with a per-effect volume and matching haptics. New `pickup.wav`, `tick.wav`, `star.wav`, `home.wav`, `diceLand.wav` assets.
- Capture bonus now applies to **every** ruleset: `extended-6p-v1`, `extended-8p-v1` and the 5-on-6 / 7-on-8 variants set `extraTurn.onCapture = true`, matching `classic-v1`. The game screen shows a "Captured — roll again!" banner when the engine keeps the turn after a capture (ADR-0012 amended).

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
- @ludo/game-engine v0.1.0: types (MatchState/Player/Token/Turn/MatchStatus/RulesetId, BASE=-1, progress model), errors (EngineError/ValidationResult/EngineResult), versioned Ruleset + classic-v1/extended-6p-v1/extended-8p-v1 data + safeSquares, createMatch (all approved player counts; validation; no randomness), deterministic serializeMatch/deserializeMatch/canonicalize. 16 engine tests. **No movement/capture yet (1.2/1.3).**
- Rule clarification (owner-approved, no silent invention): classic 2-3 on **standard 4-player board**, first-N seats, START={0,13,26,39}, **4 stars {8,21,34,47} always safe**; classic-v1 always track=52/total=57. docs/rulesets/classic-v1.md §2 corrected.
### Sprint 1.2 — dice, turns, legal moves (2026-11-30)
- applyRoll/applyMove/applySkip, isLegalMove/legalMoves, consecutive-sixes, extra-turn-on-six, matchSequence + seq stale rejection, illegal rejection, timeout hook. No randomness. Capture/safe/win = Sprint 1.3. Engine 32 tests; full 38. Fixed consecutive-reset bug (test), TS6133, prefer-const.

### Sprint 1.3 — captures, safe squares, finishing, win/full-standings, extended 6/8, replay (2026-11-30)
- capture-on-non-safe; safe squares; home + exact finish; full-standings; applyForfeit; extended-6p-v1/extended-8p-v1 wired; validateRulesetGeometry; replay. Phase 1 complete. Engine 46; full 52. Fixed readonly/assignability, import, geometry-classic-N<4, test, lint.

### UI Redesign Sprint - Splash -> Home (design reference v2) (2026-11-30)
- Mobile UI re-implemented against the updated design export (390x844 artboard): shared `palette`/`useDesignScale`/`GameBackground`/`GameInput` primitives; SplashScreen, OnboardingScreen, LoginScreen (auth/AuthScreen.tsx), ProfileSetupScreen and HomeScreen rewritten to the reference layout.
- Artboard scale (`s = width/390`, or `min(w/390, h/844)` for fixed full-screen artboards) replaces per-screen dp magic numbers; all screens were checked for the 360x640 / 390x844 / 412x915 portrait targets.
- App flow: onboarding is shown before login once per launch; Profile Setup collects avatar + display name for accounts without a `displayName` and feeds the Home avatar chip.
- UI-only: no changes to the game engine, server protocol, Firebase rules or auth logic. Auth/login behaviour (Google/guest prominent, email behind a toggle, split Log In/Register) is unchanged.
- Verified: mobile `tsc` clean; root build/typecheck/lint/test/format:check green.
