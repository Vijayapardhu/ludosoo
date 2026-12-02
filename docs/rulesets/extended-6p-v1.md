# Ruleset `extended-6p-v1` — 6-player Extended Ludo

**Status: APPROVED (owner, 2026-11-30).** Extended 6/8-player modes required in first release; geometry approved as proposed. See `docs/decisions/ADR-0002-extended-mode-geometry.md`.
**Ruleset version string:** `extended-6p-v1`.
**Engine:** identical pure engine as `classic-v1`; only geometry parameters differ. **Explicitly NOT extra colors on a classic board** (SRS §5.2).

## 1. Player and token counts

- Players: **6**. Seats assigned server-side; seat order = turn order. Distinct starting area + color per player.
- Tokens per player: **4** (24 total).

## 2. Board and path model (proposed)

- `PLAYER_COUNT = 6`
- `SECTOR = 13` shared squares per player sector.
- `TRACK_LENGTH = 6 * 13 = 78`, indices `0..77`.
- `START_SQUARE[i] = i * 13` for seat `i ∈ 0..5` → `0,13,26,39,52,65`. Equally spaced (60° apart on a hexagonal render; rendering separate).
- `HOME_COLUMN_LENGTH = 5`.
- `TOTAL_DISTANCE = 78 + 5 = 83`.
- Progress model identical to `classic-v1` §2 (`-1` base; `0..77` shared; `78..82` home; `83` finished).
- Safe squares (proposed): all 6 starts + 6 stars at `(START_SQUARE[i] + 8) mod 78` = **12 safe squares**. Same rule as classic.
- **Visual board layout (rendering only; engine-level geometry approved; rendering approach deferred Sprint 4.4):** hexagonal board with 6 arms, each 13 cells wide; engine does not depend on pixels. SRS §5.2 says must not assume extended = extra colors on classic board; hexagonal rendering is a separate concern.

## 3–10. Rules (same as `classic-v1`)

Entry roll 6; extra turn on six and on capture (owner rule: a capture always earns another roll); 3-sixes rule; exact finish; capture all opponents on non-safe shared square; own stacking; safe squares; home lane private; turn order seat order; timeout/disconnect = `classic-v1` §9; win = all 4 finished; match-end/placement = inherit approved `classic-v1` choice (ADR-0005); deterministic replay; versioned config.

## 11. Approval

Approved (owner, 2026-11-30): TRACK_LENGTH=78, TOTAL_DISTANCE=83, 12 safe, SECTOR=13, home=5, star +8, 4 tokens, same rules. Rendering approach deferred Sprint 4.4.

## 12. Tests (on approval; Sprint 1.3)

Board-geometry validation (equal sector, unique starts, home-lane non-overlap, equal path length), full ruleset suite same as classic, replay fixture. See `docs/testing/`.
