# ADR-0011 — Firebase Spark (free) → NO Cloud Functions; trusted workflows move to authoritative server

**Date:** 2026-11-30 · **Status:** Approved (owner reminder; documented, not silently changing approved plan)

## Context & problem
Approved plan (SRS §8.1, Agile §2) lists **Firebase Cloud Functions** for trusted workflows: room coordination, result processing, notifications, room lifecycle. **Owner uses Firebase FREE tier (Spark).** **Spark does NOT support Cloud Functions** (requires Blaze pay-as-you-go). Conflict. Sprint 2.2 completion would otherwise require CF. 

## Options considered
1. Upgrade Firebase to Blaze — **violates owner's free requirement; not chosen; needs explicit approval; cost risk.**
2. **Keep Spark; no Cloud Functions; move trusted workflows to authoritative `services/game-server` (Node + Admin SDK; persistent; can host free)** — chosen.
3. External free triggers — complexity; not chosen.

## Decision
- **No Firebase Cloud Functions.** `services/functions` package remains an empty scaffold but **is NOT used/deployed on Spark**. 
- **Trusted workflows run in `services/game-server`** (server-authoritative anyway): friend request accept/reject/remove, room lifecycle + expiry, match result validation + **idempotent durable persistence** + statistics, match snapshot recovery, **FCM notification triggers (Admin SDK; FCM itself is free on Spark; notification failure must not affect gameplay)**, **retention cleanup + account-deletion workflow** (scheduled on server; ADR-0010 policy when approved). 
- **Firebase on Spark provides identity + durable data + presence + free services; NOT gameplay transport; NOT Cloud Functions.** Security Rules deny-default; **no client authoritative writes; server Admin SDK validates app logic.** 

## Reasoning & trade-offs
Owner-driven + honest; server-authoritative design already requires a persistent server; no cost increase; **documented deviation from approved-plan Cloud Functions for free-tier** (not a silent architecture change). Free hosting for `services/game-server` (owner free-hosting goal; ADR-0007; verify current terms; no production without approval). 

## Consequences
Sprint 2.2 not blocked on CF. Sprint 2.3 notifications **without CF** (send from authoritative server). Sprint 6 results without CF. `docs/architecture`, `AGENTS`, `services/functions` note updated. 

## Hard line
**No production deployment without explicit approval; production read-only default; no secrets.** 
