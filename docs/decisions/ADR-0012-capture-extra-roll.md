# ADR-0012: Capture grants an extra roll (all rulesets)

- **Status:** Accepted
- **Date:** 2026-12-01
- **Decision owner:** project owner

## Context

The existing `classic-v1` baseline did not award another roll for a capture. The owner explicitly requested that capturing an opponent grant another roll and, after checking public Ludo rules, directed that this behavior be applied to `classic-v1`. Public descriptions document differing house/regional variants; capture bonuses are not universal.

## Decision

For `classic-v1`, a successful capture on a non-safe shared square grants the capturing player one additional roll. This is combined with the existing six bonus: one extra roll is granted if either enabled condition applies. A completed match still ends immediately and grants no extra roll.

**Amended 2026-12-01 (owner direction):** the capture bonus is not classic-only. The owner reported the reward missing during play and directed that it apply "in all rules", so every shipped ruleset now sets `extraTurn.onCapture = true` (`extended-6p-v1`, `extended-8p-v1`, and the 5-on-6 / 7-on-8 variants that inherit from them). This is still recorded as an owner house rule, not a claim about universal Ludo rules.

## Consequences

- `CLASSIC_V1.extraTurn.onCapture` is true and the engine's authoritative `applyMove` retains the active seat in `ROLL` after capturing; the extended rulesets now behave identically.
- The game screen shows a short "Captured — roll again!" banner when the engine keeps the turn after a capture, so the reward is visible rather than implicit.
- Existing match serialization still carries `rulesetId`; this is an in-place owner-requested rule update per ruleset, so matches using the prior behavior must be treated as incompatible if loaded from older app/server versions.
- Safe-square landings do not capture and therefore do not earn this bonus.

## Reference

- [Ludo (board game), rules and variants](https://en.wikipedia.org/wiki/Ludo_(board_game)#Rules) — rules vary by region; used as evidence that capture-bonus behavior is not universal, not as the source of the owner's chosen rule.
