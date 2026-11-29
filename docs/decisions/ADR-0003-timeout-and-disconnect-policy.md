# ADR-0003 — Turn timeout & disconnect/reconnect policy

**Date:** 2026-11-29 · **Status:** Approved (owner, Sprint 0.1) + proposed defaults flagged

## Context & problem
SRS requires defined turn timeout + consequence; reconnect grace + after-grace policy; distinguish temporary loss vs intentional leave; visible consistent policy; disconnected player must not corrupt match. Sprint 0.1 requires these decisions.

## Options considered (after-grace)
- **Auto-play + skip** — server rolls + applies deterministic move, skip if none. (chosen)
- Skip-turn only.
- Forfeit after grace.
- Auto-play without skip.

## Decision
- **Reconnect grace `reconnectGraceMs = 60000`.** Within grace reconnect allowed: re-auth, membership verify, authoritative snapshot + sequence number, no replay of accepted actions (Sprint 5).
- **After grace:** **auto-play + skip.** Server rolls (authoritative) + applies deterministic auto-move (token id ascending; first legal; auto-played extra turns continue; 3-six cap), else skip. **Forfeit on explicit leave.** Policy visible to players. (Owner picked "Grace 60s, then auto-play + skip".)
- **Turn timeout `turnTimeoutMs = 30000` (PROPOSED default, pending owner confirmation):** consequence = auto-move if legal else skip (consistent with auto-play + skip). Owner approved the combined recommendation incl. ~30s auto-move; value re-confirmable.
- **Temporary disconnect vs intentional leave** distinguished; disconnected status broadcast; host disconnect grants no extra authority; all-disconnected + empty-room handling in Sprint 5.2.
- Deterministic auto-play recorded in match log; match stays deterministic on reconnect.

## Reasoning & trade-offs
Auto-play keeps match progressing without giving absent players advantage; skip fallback; forfeit only on intentional leave. 60s grace balances mobile network churn vs pace. 30s turn timeout proposed, not owner-restated.

## Consequences
Sprint 3.3 turn timers; Sprint 5.1 reconnect; Sprint 5.2 grace + after-grace + leave; docs `docs/rulesets/classic-v1.md` §9. Constants in ruleset config.

## Open
Confirm `turnTimeoutMs=30000`. Auto-play vs skip nuance ("auto-play + skip" read as combo: auto-play when possible, skip otherwise) — confirm.
