# ADR-0012: Capture grants an extra roll in classic-v1

- **Status:** Accepted
- **Date:** 2026-12-01
- **Decision owner:** project owner

## Context

The existing `classic-v1` baseline did not award another roll for a capture. The owner explicitly requested that capturing an opponent grant another roll and, after checking public Ludo rules, directed that this behavior be applied to `classic-v1`. Public descriptions document differing house/regional variants; capture bonuses are not universal.

## Decision

For `classic-v1`, a successful capture on a non-safe shared square grants the capturing player one additional roll. This is combined with the existing six bonus: one extra roll is granted if either enabled condition applies. A completed match still ends immediately and grants no extra roll. Other rulesets remain unchanged.

## Consequences

- `CLASSIC_V1.extraTurn.onCapture` is true and the engine's authoritative `applyMove` retains the active seat in `ROLL` after capturing.
- Existing match serialization still carries `rulesetId: classic-v1`; this is an in-place owner-requested rule update, so matches using the prior behavior must be treated as incompatible if loaded from older app/server versions.
- Safe-square landings do not capture and therefore do not earn this bonus.

## Reference

- [Ludo (board game), rules and variants](https://en.wikipedia.org/wiki/Ludo_(board_game)#Rules) — rules vary by region; used as evidence that capture-bonus behavior is not universal, not as the source of the owner's chosen rule.
