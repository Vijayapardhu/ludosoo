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
