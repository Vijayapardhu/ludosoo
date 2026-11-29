# ADR-0008 — Source markdown cleanup + truncation handling (no content invention)

**Date:** 2026-11-29 · **Status:** Approved (owner, Sprint 0.1)

## Context & problem
Source `srs.md` + `agileplan.md` contained mechanical markdown escaping (`\# \- \* \_ \.` etc.) and `agileplan.md` source is truncated mid-item at Sprint 7.1 ("Players can invite friends", EOF line 1280). Owner approved clean markdown + address truncated tail. Must not silently alter approved requirement content or invent sprints.

## Options considered
Leave as-is; mechanical un-escape only; un-escape + invent missing tail (rejected); un-escape + annotate truncation (chosen).

## Decision
- **Mechanical un-escape only** (backslash before ASCII punctuation removed); no requirement text changed. Original untouched source preserved in git baseline commit (4c04505).
- **Truncation:** append clearly-marked note at EOF; **do not invent** Sprint 7.1 remaining criteria / Sprint 7.2 / later content; flag needs owner input. Record public-matchmaking deferral (ADR-0004).
- **SRS left otherwise unmodified** (still "Proposed"; approvals recorded in ADRs/docs, not by editing SRS body). 

## Consequences
Docs readable; honesty preserved; truncated tail owner-fillable. Progress in `docs/plan/progress.md`.
