# ADR-0013 — Private rooms and public quick-match

**Date:** 2026-12-01 · **Status:** Approved by owner for implementation · **Supersedes:** ADR-0004's matchmaking deferral for this scope only

## Context & problem

The Home screen's Online tile is disabled, while the separate private-room entry currently routes into placeholder lobby/game screens. The owner asked to complete online play and chose **both** public quick-match and private rooms. The game server already verifies Firebase ID tokens and owns room membership, actions, dice, and match state; Firebase is not live gameplay transport.

## Options considered

- Keep public matchmaking deferred and only finish private rooms.
- **Complete private rooms and public quick-match now.**
- Add team matchmaking and other social modes as part of this work.

## Decision

1. Finish private code rooms and public quick-match over the existing authenticated WebSocket protocol. Clients send intents only; the server remains authoritative.
2. Private rooms support the existing 2–6 player setup (2/3/4 use `classic-v1`; 5 uses the already-registered `extended-5p-on-6p`; 6 uses `extended-6p-v1`). A private lobby starts automatically when every requested seat is occupied; the creator can share its six-digit code.
3. Public quick-match offers exact-size queues for 2, 4, 5, or 6 players. The server derives the ruleset from the requested count and creates a match only when that queue has enough authenticated players. Players can cancel while waiting. Different sizes are never mixed.
4. Queues and active rooms remain in-memory on one server process, matching the current room-manager architecture. A process restart drops waiters; durable multi-instance matchmaking is not claimed.
5. Team play, bots, ratings, cross-region matching, and production deployment are not part of this approval. Team Up remains unavailable until its engine rules are approved and implemented. No production service/configuration is changed.

## Reasoning & trade-offs

This fulfills the owner's explicit choice while reusing the authoritative room and engine contracts. Exact-size queues avoid inventing rules for undersized matches; starting only when rooms are full prevents placeholder seats from taking turns. In-memory queues are an intentional development-stage limitation, not a launch availability guarantee.

## Consequences

- Public matchmaking is no longer deferred for this implementation; ADR-0004 remains as the historical initial decision and is superseded here.
- The wire protocol needs authenticated queue join/cancel/status messages, and the mobile app needs real waiting-room, lobby, and networked gameplay state.
- Public matching is not production-ready until persistence, multi-instance coordination, rate limits, launch capacity, and operational SLOs are addressed and separately approved.
- The source Agile plan remains truncated at Sprint 7.1; this ADR records the owner's scope decision without inventing the missing source text.
