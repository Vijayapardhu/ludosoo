# ADR-0010 — Data retention & account-deletion policy (DRAFT — pending owner approval)

**Date:** 2026-11-30 · **Status:** Draft approved (owner, 2026-11-30: "approve draft; refine later"); NOT implemented; exact periods + deletion details refined later. Sprint 2.2 task; owner deferred earlier; **not inventing policy.**

## Context & problem
SRS §9.3 requires retention periods + account-deletion process; privacy; "avoid storing unnecessary personal data." Sprint 0.1 deferred; Sprint 2.2 task "Define deletion and retention workflows." No owner values given. Currently `users.delete=false`; no deletion workflow; no retention automation.

## Options considered (not chosen)
- Retain forever (not compliant).
- Specific periods (e.g. match history N years; snapshots shorter; logs 30/90d; rooms expire) + delete-on-request — needs owner numbers + legal review.
- Soft-delete + purge.

## Decision
**DRAFT only; blocked on owner.** No retention automation; no account-deletion; no policy asserted. `users.delete=false`. 

## Proposed draft (needs approval; not a requirement)
- **match history/results:** retain N years or indefinitely-anonymized; placements kept, no private data. 
- **matchSnapshots:** short retention for recovery; expire old. 
- **rooms/invitations:** expire abandoned (FR-ROOM-08 `expiresAt`); cleanup. 
- **logs/operational:** short. 
- **account deletion:** trusted server workflow removing/anonymizing user + private data + friend links; **honest scope**; `accountStatus=DELETED`. 

## Reasoning & trade-offs
Don't invent policy (SRS §14). 

## Consequences / Open
**Owner must approve** retention periods + deletion scope + legal/compliance before Sprint 2.2/2.3 completion. **`users` rules already deny client delete.**
