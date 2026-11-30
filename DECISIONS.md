# DECISIONS.md — UI Coming-Soon Sprint Plan

## Status: NOT STARTED

### Context
The current Home screen has been rebuilt (theme, components, tiles, bottom nav). Remaining "coming soon" modes (ONLINE, TEAM UP, COMPUTER, PASS N PLAY) are not implemented backends. They show "SOON" badges and toasts when tapped. Per plan rule 7, do not invent game rules or backends without approval.

### Sprint plan (one screen / one mode at a time)

| Sprint | Mode | Backend | UI work | Status |
|--------|------|---------|---------|--------|
| UI-A | ONLINE (2-4-5-6p matchmaking) | Not built — public matchmaking deferred to Phase 7 | SOON badge + toast "Coming soon" | NOT STARTED |
| UI-B | TEAM UP (2v2/3v3/4v4) | Not built | SOON badge + toast "Coming soon" | NOT STARTED |
| UI-C | COMPUTER (offline vs bots) | Not built | SOON badge + toast "Coming soon" | NOT STARTED |
| UI-D | PASS N PLAY (local hotseat) | Not built | SOON badge + toast "Coming soon" | NOT STARTED |
| UI-E | DAILY PUZZLE | Not built | **Removed** from Home (no tile) | DONE |

### Decision: Max 6 players everywhere in UI
No 8p tile. Extended-8p-v1 exists in docs/rulesets but the UI only offers Classic (2-4), 5 Players, 6 Players in Create Room. Team modes allow only 4 (2v2) and 6 (3v3).

### Decision: Coming-soon behavior
Tap on any locked mode → toast "{MODE} coming soon". No fake counters, no ads, no purchase banners. No WebView. No HTML embedding.

### Files currently modified (this UI fix sprint)
- `apps/mobile/src/screens/HomeScreen.tsx` — removed Daily Puzzle, fixed Friends tab handler, notifications handler, smaller grid icons (26x26), Pass N Play wide tile full-width, toast system, no Inventory tab.
- `apps/mobile/src/components/ui/GameTile.tsx` — iconWrap reduced 32→26px.
- `apps/mobile/src/components/ui/Toast.tsx` — already existed, now used by HomeScreen.
- Build: BUILD SUCCESSFUL on ZA222MJKMJ; adb reverse tcp:3000 tcp:3000 set; WS server running on port 3000.

### Next verification step
User checks phone ZA222MJKMJ: Home screen shows 5 tiles (ONLINE, TEAM UP, FRIENDS, COMPUTER, PASS N PLAY), bottom nav Home/Friends/Profile, no Daily Puzzle, smaller icons, Pass N Play full-width, FRIENDS opens create room, locked modes show toast.

---

## Design Reference v2 redesign - Splash -> Home (2026-11-30)

### Context
The owner supplied an updated design export (`Ludosoo Home + Profile Design-project (2).zip`). Comparing v1 vs v2 exports showed only `Main.dc.html` (Home) had changed. The delivered mobile screens did not match the reference: they were styled per-screen with raw dp values and no shared artboard scale.

### Decision: implement the reference at its artboard scale
Design screens are authored at a fixed 390x844 artboard with shared classes (`.bg`, `.d`, `.g`, `.b`, `.t`, `.f`, `.tb`). The app now mirrors this: a `palette` + `useDesignScale` layer converts artboard units to dp (`s = width/390`, or `min(w/390, h/844)` for fixed full-screen artboards such as Splash/Onboarding/Home). Screens specify artboard-unit coordinates; no per-screen magic numbers.

### Decision: Home hero replaces the FRIENDS tile
The reference Home has a full-width gold hero "PLAY WITH FRIENDS / Create or join a private room" plus two pairs of locked tiles: PLAY ONLINE (ONLINE, TEAM UP) and PLAY OFFLINE (COMPUTER, PASS N PLAY). The previous Home had a separate unlocked FRIENDS tile; that tile is removed because the hero performs the same action (create/join room) and the reference has no FRIENDS tile. `onPlay` from Home still routes to Create Room. This supersedes UI-C/UI-D placement but not the coming-soon policy (locked tiles keep SOON badges + toast).

### Decision: bottom nav tabs
Reference nav is Home / Friends / Inventory / Profile. `Inventory` has no backend, so it stays a visual-only tab (no handler beyond the toast pattern); Home/Friends/Profile keep their existing handlers. No tabs beyond the reference are added.

### Decision: onboarding + profile setup flow
Onboarding renders before Login once per app launch (not persisted); it never blocks an already-signed-in user. Profile Setup renders for any account whose `displayName` is empty (guest or email sign-up) and returns `{ name, avatarIndex }`, which Home uses for the avatar chip. Registered users with a display name skip it. The engine/server do not participate.

### Coming-soon sprint status (updated)
| Sprint | Mode | Status |
|--------|------|--------|
| UI-A | ONLINE | SOON badge + toast (locked tile in PLAY ONLINE) |
| UI-B | TEAM UP | SOON badge + toast (locked tile in PLAY ONLINE) |
| UI-C | COMPUTER | SOON badge + toast (locked tile in PLAY OFFLINE) |
| UI-D | PASS N PLAY | SOON badge + toast (locked tile in PLAY OFFLINE) |
| UI-E | DAILY PUZZLE | Removed from Home (still removed) |
| - | FRIENDS | Superseded by the gold hero tile (still routes to Create Room) |
