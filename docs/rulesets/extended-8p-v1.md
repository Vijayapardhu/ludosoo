# Ruleset `extended-8p-v1` — 8-player Extended Ludo

**Status: DRAFT — PROPOSED for owner approval. NOT YET APPROVED.** Owner said extended 6/8-player modes are required in first release pending geometry approval. Do **not** implement engine support until approved. See `docs/decisions/ADR-0002-extended-mode-geometry.md`.
**Ruleset version string:** `extended-8p-v1` (match would retain version; reserved pending approval).
**Engine:** identical pure engine as `classic-v1`; only geometry parameters differ. **Explicitly NOT extra colors on a classic board** (SRS §5.2).

## 1. Player and token counts

- Players: **8**. Seats assigned server-side; seat order = turn order. Distinct starting area + color per player.
- Tokens per player: **4** (32 total).

## 2. Board and path model (proposed)

- `PLAYER_COUNT = 8`
- `SECTOR = 13` shared squares per player sector.
- `TRACK_LENGTH = 8 * 13 = 104`, indices `0..103`.
- `START_SQUARE[i] = i * 13` for seat `i ∈ 0..7` → `0,13,26,39,52,65,78,91`. Equally spaced (45° apart on an octagonal render; rendering separate).
- `HOME_COLUMN_LENGTH = 5`.
- `TOTAL_DISTANCE = 104 + 5 = 109`.
- Progress model identical to `classic-v1` §2 (`-1` base; `0..103` shared; `104..108` home; `109` finished).
- Safe squares (proposed): all 8 starts + 8 stars at `(START_SQUARE[i] + 8) mod 104` = **16 safe squares**. Same rule as classic.
- **Visual board layout (rendering only, pending approval):** two adjacent classic-style squares back-to-back OR octagonal 8-arm render; engine does not depend on pixels. Rendering decision separate; geometry above is engine-level.

## 3–10. Rules (same as `classic-v1`)

Entry roll 6; extra turn on six; 3-sixes rule; exact finish; capture all opponents on non-safe shared square; own stacking; safe squares; home lane private; turn order seat order; timeout/disconnect = `classic-v1` §9; win = all 4 finished; match-end/placement = inherit approved `classic-v1` choice (ADR-0005); deterministic replay; versioned config.

## 11. Open approval items

1. Approve `TRACK_LENGTH=104`, `TOTAL_DISTANCE=109`, 16 safe squares, chosen rendering OR specify different geometry.
2. Confirm safe-square set.
3. Confirm SECTOR=13 vs shorter loop for extended (game-length trade-off; 8×13 is a long match).
4. Confirm rendering approach (octagonal vs twin-square) for Sprint 4.4.

## 12. Tests (on approval; Sprint 1.3)

Board-geometry validation, full ruleset suite same as classic, replay fixture. See `docs/testing/`.
