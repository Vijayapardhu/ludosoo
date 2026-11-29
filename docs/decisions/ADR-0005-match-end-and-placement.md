# ADR-0005 — Match end & final placement

**Date:** 2026-11-29 (proposed `winner-take-first-end`) · **2026-11-30 owner chose `full-standings`** · **Status:** Approved

## Context & problem
Approved `classic-v1` says "win = all 4 tokens finished". SRS FR-RESULT-01 requires server-determined final standings; Sprint 0.1 requires documented win + placement; placement mechanics not specified.

## Options considered
A. **`winner-take-first-end` (proposed):** match ends immediately when first player finishes all 4 → 1st; others ranked (tokens finished desc, total progress desc, tie→seat order); no further play.
B. `full-standings`: play continues until all finish; ordering by when each finishes last token; last ranked last. Longer match.
C. `first-to-finish-wins-only`: report winner + unranked others. Conflicts with "final standings".

## Decision
**Approved `matchEndMode=full-standings` (option B).** Win per `classic-v1` = a player winning by finishing all 4 first... match **continues until all (non-forfeited) players have finished all 4**; final ordering = order each player finishes last token (1st = first all-finished; last = final all-finished). Not my proposed A; not C.

**Forfeit interaction (documented interpretation; not separately owner-approved):** forfeited/explicitly-left players are removed from active play; match ends when all remaining players finish; forfeited players ranked last (ordered by tokens-finished-at-leave then leave order). With `auto-play + skip` after reconnect grace (ADR-0003), merely-absent players are auto-played to completion, so they can still reach full-standings unless they forfeit. 

**Win vs placement:** `classic-v1` "win = all 4 tokens finished" retained; under full-standings the 1st-place finisher is the winner; match continues for ordering of the rest.

## Reasoning & trade-offs
Owner prefers complete ordered standings; thorough; slightly longer match. Reconciles with disconnect policy via removal + last-ranked-forfeit.

## Consequences
Sprint 1.3 placement + match-completion + tests (incl. forfeit); Sprint 3.3 server completion; Sprint 6 results. Inherited by extended.

## Open
Confirm forfeit-interaction details (not separately asked).
