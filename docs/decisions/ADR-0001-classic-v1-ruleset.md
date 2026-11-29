# ADR-0001 — `classic-v1` classic ruleset baseline

**Date:** 2026-11-29 · **Status:** Approved (owner, Sprint 0.1)

## Context & problem
SRS leaves classic specifics configurable/unspecified ("entry normally six", extra-turn rules configurable, exact capture/safe/extra-turn/finish values require approval; finishing exactness not stated). Sprint 0.1 gate requires no unresolved rule affecting token movement or match completion. Need a single versioned baseline.

## Options considered
1. Ask owner to fully author every value — slow.
2. Adopt standard Ludo with my proposed baseline for approval — chosen.
3. Ship configurable-with-no-defaults — violates "no unresolved rule" gate.

## Decision
`classic-v1`, 2–4 players, 4 tokens, `TRACK_LENGTH=52`, `SECTOR=13`, home=5, total=57, entry roll 6, extra turn on six, 3-consecutive-sixes→no move + end turn, capture sends token(s) to base, safe = starts + star(+8), exact finish, win=all 4 finished. Full detail in `docs/rulesets/classic-v1.md`. Owner approved my proposed baseline ("Approve baseline (Recommended)") + exact finish ("Exact roll required"). Star offset +8 pinned per classic convention, flagged for confirmation. No extra turn for capture/entry beyond six-rule. 

## Reasoning & trade-offs
Matches familiar digital Ludo; pure engine + versioned config satisfies SRS §5.3; simpler than inventing novel rules. Approving my draft baseline rather than full authoring keeps Sprint 0.1 moving; reversible until engine built.

## Consequences
Sprint 1 can start; placement (ADR-0005 `full-standings`) + star-offset(+8) + turn-timeout(30s) confirmed. `classic-v1` immutable once a match starts; changes = `classic-v2`.

## Resolved
Match-end/placement APPROVED `full-standings` (ADR-0005); star +8 confirmed; turn-timeout 30s + grace 60s confirmed (ADR-0003); grace + auto-play + skip confirmed. Remaining open (non-blocking): initial turn-order shuffle (Sprint 3).
