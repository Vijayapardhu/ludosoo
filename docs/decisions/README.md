# Architecture / Product Decision Records (ADRs)

One file per decision: `ADR-NNNN-short-title.md`. Template sections: **Context & problem · Options considered · Decision · Reasoning & trade-offs · Consequences · Date · Status**. Statuses: `Proposed` / `Approved` / `Rejected` / `Superseded`. No material architecture change without an ADR. Plan changes recorded in `docs/plan/progress.md` + here.

## Index

- ADR-0001 — classic-v1 ruleset baseline — **Approved**
- ADR-0002 — extended 6/8-player geometry — **Approved**
- ADR-0003 — timeout & disconnect policy — **Approved** (+ proposed defaults flagged)
- ADR-0004 — public matchmaking originally deferred to Phase 7 — **Superseded by ADR-0013**
- ADR-0005 — match end & placement — **Approved `full-standings`**
- ADR-0006 — initial performance & availability targets — **Approved as initial; final SLOs pending**
- ADR-0007 — stack & architecture boundaries per approved plan; framework choice deferred to Phase 3 — **Approved (stack) / Deferred (framework)**
- ADR-0008 — source markdown cleanup + truncation handling (no content invention) — **Approved**
- ADR-0009 — Sprint 0.2 scaffolding & tooling (npm workspaces, TS, Vitest, ESLint, Prettier, Expo, CI) — **Approved**
- ADR-0012 — capture grants an extra roll in classic-v1 — **Accepted**
- ADR-0013 — private rooms + public quick-match — **Approved by owner for implementation; no production deployment**
- ADR-0014 — friends system (share codes, requests, server-derived presence, match invites) — **Approved**

Unresolved items: `open-questions.md`.
