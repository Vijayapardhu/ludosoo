# Rulesets

Versioned game-rule configuration. Engine reads ruleset data; no rules hard-coded in engine logic. A match retains its started ruleset version.

| Ruleset | Status | Players | Track | Home | Total |
|---|---|---|---|---|---|
| `classic-v1` | APPROVED | 2–4 | 52 | 5 | 57 |
| `extended-6p-v1` | APPROVED (geometry; rendering→Sprint 4.4) | 6 | 78 | 5 | 83 |
| `extended-8p-v1` | APPROVED (geometry; rendering→Sprint 4.4) | 8 | 104 | 5 | 109 |

- Classic baseline approved Sprint 0.1 (ADR-0001).
- Extended-mode geometry **approved** Sprint 0.1 (owner, 2026-11-30); first release requirement per owner. See ADR-0002.
- Per-ruleset docs list board geometry/paths, token counts, entry, movement, capture, safe squares, finish, turn/timeout, win/placement, version, corresponding tests.

## Unresolved in Sprint 0.1

See `docs/decisions/open-questions.md`.
