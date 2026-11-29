# Progress Tracker

Per master prompt §7. Statuses: `NOT STARTED` / `IN PROGRESS` / `BLOCKED` / `IMPLEMENTED` / `VERIFIED` / `DONE`. **DONE only when acceptance + DoD satisfied.** Source plan: `agileplan.md` (v1.0, SRS v2.0). Plan changes recorded in `docs/decisions/` + here. Approved-plan content not rewritten; git history preserves originals.

---

## 2026-11-29 · Phase 0 · Sprint 0.1 — Resolve gameplay & product decisions

- **Status:** `IN PROGRESS`
- **Objective:** Remove ambiguities invalidating engine/board; satisfy gate "no unresolved movement/match-completion rule; every supported player count documented."
- **Summary:**
  - Read `srs.md` (SRS v2.0 Proposed, 1262 lines) + `agileplan.md` (v1.0, 1280 lines). Verified empty repo (no git, no code). Reported status; asked owner 6 clarifying questions; received answers.
  - **Owner decisions recorded:** classic-v1 approved; exact finish; **extended 6/8 required pending geometry approval**; disconnect 60s grace + auto-play + skip + forfeit-on-leave; private rooms only; matchmaking deferred Phase 7; git init + branch + markdown cleanup approved. See ADR-0001/0003/0004/0008.
  - **Repo housekeeping:** `git init -b main`; branch `sprint-0.1-rules-and-foundation`; baseline commit of unmodified source; mechanical un-escape of markdown in `srs.md` + `agileplan.md` (no requirement text changed; originals in git); appended truncation note to `agileplan.md` EOF (no invention); added `.gitignore`.
  - **Docs created:** `docs/rulesets/classic-v1.md` (APPROVED classic-v1, full geometry/progress/safe/capture/finish/timeout/version), `docs/rulesets/extended-6p-v1.md` + `extended-8p-v1.md` (**DRAFT proposed** geometry pending approval), `docs/rulesets/README.md`, `docs/decisions/` ADR-0001..0008 + `README` + `open-questions.md`, `docs/plan/progress.md`.
  - **Remaining blockers this sprint:** extended geometry approval (ADR-0002); match-end/placement (ADR-0005); star +8 confirm; turn-timeout 30s confirm; Sprint 7.1 truncation; data retention/account-deletion; launch regions/concurrency; hosting; final SLOs.
- **Files/packages changed:** `.gitignore`, `srs.md`, `agileplan.md`, `docs/rulesets/*`, `docs/decisions/*`, `docs/plan/progress.md`. No code/packages yet (Sprint 0.2).
- **Tests & commands executed:** see below. No automated tests exist yet (no code). No builds.
  - `git init -b main`, `git checkout -b sprint-0.1-rules-and-foundation`
  - baseline commit `4c04505`
  - `node <tmp>/unescape-md.cjs srs.md agileplan.md` → verified no `\` before punctuation remains
  - `Select-String` verification of cleanup + `FILE MISSING` check + re-write of `extended-6p-v1.md`
  - tooling check `node --version` (v26.12.1), `npm --version` (11.11.1), `git --version` (2.56.1.windows.1)
- **Actual results incl. failures:** all listed commands succeeded. One `ls -la` failed on Windows (PowerShell, no `-la`); used `Get-ChildItem -Force`. One `write` for `extended-6p-v1.md` returned mismatched output and file was absent; re-issued write; verified on disk. No test failures (no tests).
- **Manual verification:** read `srs.md` + `agileplan.md` fully; inspected cleaned heads/tails; verified truncation note appended; confirmed no secrets.
- **Documentation updated:** listed above + AGENTS.md + README.md.
- **Known limitations / follow-up:** see blockers + `docs/decisions/open-questions.md`. Not `DONE`.
- **Commit/PR:** baseline `4c04505`; housekeeping + docs commit pending on `sprint-0.1-rules-and-foundation`.

---

## Sprint order reminder
Sprint 0.1 → 0.2 → Phase 1 (1.1/1.2/1.3; extended after ADR-0002) → Phase 2 → Phase 3 → Phase 4 → Phase 5 → Phase 6 → Phase 7. Do not skip acceptance gates.

## Next smallest task
Sprint 0.1 close-out after owner answers on open questions (ADR-0002 extended geometry; ADR-0005 placement; star +8; turn-timeout 30s; Sprint 7.1 tail; retention). Then **Sprint 0.2**: scaffold monorepo + tooling + trivial green test + CI + `.env.example` + setup docs. Do not start Phase 1 movement work until Sprint 0.1 gate met.


---

## Sprint 0.1 closure — 2026-11-30 (owner answers round 2)

- **Status:** DONE on acceptance gate; tracked follow-ups below. Gate: no unresolved rule affecting token movement or match completion (all movement/finish/safe/capture/extra-turns/timeout rules approved; extended geometry approved; placement ull-standings approved); every supported count documented (classic-v1 2-4; xtended-6p-v1 6; xtended-8p-v1 8).
- **Owner approvals 2026-11-30:** extended 6/8 geometry **approved as proposed** (ADR-0002); match end = **full-standings** (ADR-0005, not proposed winner-take-first-end); star +8 **confirmed**; turn timeout **30s confirmed** + reconnect grace **60s confirmed** + auto-play + skip (ADR-0003); Sprint 7.1 truncation **leave noted**; retention/account-deletion **deferred Sprint 2**; launch regions + concurrency **deferred before launch**; initial perf numbers **adopted** (ADR-0006, final after measurement); **hosting goal = FREE deploy**, provider deferred Sprint 3 (ADR-0007; could not verify current free-tier terms; no prod deploy without approval).
- **Documented interpretations flagged (not separately owner-confirmed; Sprint 1.3/3 to verify):** forfeit + ull-standings interaction (forfeited removed, ranked last; auto-played absent players can finish); deterministic auto-play (token id ascending, first legal); initial turn-order shuffle policy (Sprint 3); star +8 implemented exactly as confirmed.
- **Updates this closure:** ADR-0001/0002/0003/0005/0006/0007; docs/rulesets/*; open-questions.md; README.md; AGENTS.md. No code. No tests run (docs-only sprint).
- **Commit/PR:** e895186 + this closure commit on sprint-0.1-rules-and-foundation.

## Sprint 0.1 report (master prompt §10)

1. **Goal:** resolve gameplay/product decisions. **Achieved** on acceptance gate; remaining items tracked (not silently deferred).
2. **Completed:** classic-v1 approved; extended 6/8 approved; exact-finish; star +8; entry/safe/capture/home/finish; extra-turns + 3-sixes; ull-standings; timeout/disconnect/reconnect/forfeit (30s + 60s + auto-play + skip + forfeit-on-leave); matchmaking deferred; initial perf targets; stack recorded; repo cleanup. 
3. **Incomplete/blocked:** retention/account-deletion (→Sprint 2, owner); launch regions + concurrency (→pre-launch); hosting provider (→Sprint 3; FREE goal; unverified current terms); final SLOs (→measured); multiplayer framework (→Sprint 3); Sprint 7.1 tail (source truncated; owner to supply); flagged interpretations above.
4. **Tests/builds:** docs-only sprint; none run; none claimed. Verified file contents + git staged diff + cleanup checks manually.
5. **Demo:** read docs/rulesets/*, docs/decisions/*, docs/plan/progress.md; git log on sprint-0.1-rules-and-foundation.
6. **Branch/commits:** sprint-0.1-rules-and-foundation; baseline 4c04505; e895186; closure commit.
7. **Docs updated:** listed above + tracker + AGENTS + README + truncation note + .gitignore.
8. **Risks/decisions needing approval:** flagged interpretations; retention; regions; hosting-free; truncation; framework; production deploy (explicit approval required).
9. **Recommended next sprint:** **Sprint 0.2** scaffold monorepo + tooling + trivial green test + CI + .env.example + setup docs (no gameplay code yet).

