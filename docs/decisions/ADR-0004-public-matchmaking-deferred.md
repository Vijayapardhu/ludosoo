# ADR-0004 — Public matchmaking originally deferred to Phase 7

**Date:** 2026-11-29 · **Status:** Superseded by ADR-0013 (owner approval, 2026-12-01)

## Context & problem
SRS FR-MATCH-01..04 "should support quick-play matchmaking"; Sprint 0.1 task "Decide whether public matchmaking is part of the first release." 

## Options considered
- Include public matchmaking first release (pull Phase 7 forward).
- **Private rooms + invitations only first release; defer matchmaking to Phase 7.** (chosen)
- No matchmaking at all.

## Decision
**Private rooms + friend invitations only** in initial release. Public quick-play matchmaking (FR-MATCH-*) deferred to **Phase 7** (owner picked "Private rooms only"). First-release acceptance = create + join private rooms (SRS §13.1–2).

## Reasoning & trade-offs
Smallest vertical slice; matchmaking needs mature room lifecycle + ruleset filtering + capacity; reduces scope/risk. Plan already places matchmaking at Phase 7; Sprint 0.1 records the decision. Also note `agileplan.md` source truncation at Sprint 7.1 (no Sprint 7.2 content in source).

## Consequences
Room APIs private-only initially; no matchmaking queue schema needed early; Phase 7 adds public matching with compatible ruleset filtering + no private-info exposure. Docs `agileplan.md` truncation note + `docs/decisions/open-questions.md`.
