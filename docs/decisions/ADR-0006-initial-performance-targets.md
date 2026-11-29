# ADR-0006 — Initial performance & availability targets

**Date:** 2026-11-29 · **Status:** Approved as initial; final SLOs pending (SRS §14)

## Context & problem
Sprint 0.1 deliverable "Initial performance and availability targets"; SRS §7.1 suggested numbers are "engineering targets, not guarantees... revised based on testing"; final SLOs listed in SRS §14 as to-be-defined. Capacity must be established by load testing (SRS §13.10), not claimed.

## Options considered
Adopt SRS suggested table as initial vs invent numbers vs defer entirely. Adopt SRS suggestions; no capacity claims until load tests.

## Decision
Initial targets (not guarantees; no published capacity yet):

| Metric | Initial target | Source |
|---|---|---|
| Server action processing | p95 < 100 ms excl. network | SRS §7.1 suggested |
| Reconnect snapshot delivery | p95 < 2 s under normal load | SRS §7.1 suggested |
| Game message size | compact; measured budget established in Sprint 5.3 | SRS §7.1 |
| API availability / SLO | **deferred**; define before public launch | SRS §7.1/§14 |
| Max concurrent matches / players / msg rate | **deferred**; set from load test Sprint 5.3/Phase 5 + runbooks | SRS §7.4 |
| Launch regions & concurrency | **unresolved** owner input | Sprint 0.1 task |
| Reconnect grace 60s / turn 30s (proposed) | see ADR-0003 | — |

## Reasoning & trade-offs
Avoid inventing capacity; anchor to SRS suggestions; honesty requirement (no unverified claims). Final SLOs + limits after measurements.

## Consequences
Sprint 5.3 load tests + measured baselines; Sprint 6.2 recovery objectives; runbooks; `docs/testing`. 

## Open
Final SLOs; launch regions; initial concurrency; hosting platform (ADR-0007); rate limits. `docs/decisions/open-questions.md`.
