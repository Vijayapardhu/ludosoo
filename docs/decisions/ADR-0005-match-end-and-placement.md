# ADR-0005 — Match end & final placement

**Date:** 2026-11-29 · **Status:** Proposed — awaiting owner approval

## Context & problem
Approved `classic-v1` says "win = all 4 tokens finished". SRS FR-RESULT-01 requires server-determined final standings; Sprint 0.1 requires documented win + placement; placement mechanics not specified.

## Options considered
A. **`winner-take-first-end` (proposed):** match ends immediately when first player finishes all 4 → 1st; others ranked (tokens finished desc, total progress desc, tie→seat order); no further play.
B. `full-standings`: play continues until all finish; ordering by when each finishes last token; last ranked last. Longer match.
C. `first-to-finish-wins-only`: report winner + unranked others. Conflicts with "final standings".

## Decision
Propose **A** as DRAFT `matchEndMode=winner-take-first-end`. Not approved. 

## Reasoning & trade-offs
Matches classic Ludo ending + minimal play while producing full ordered standings. B is thorough but long; C insufficient.

## Consequences
Sprint 1.3 placement + match-completion logic + tests; Sprint 3.3 server completion; Sprint 6 result persistence. Inherited by extended modes.

## Open
Approve A vs B vs C. Tie-break details. 
