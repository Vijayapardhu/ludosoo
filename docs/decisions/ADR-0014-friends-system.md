# ADR-0014 — Friends system (share codes, requests, presence, match invitations)

## Context & problem

Friendships need to work on the Firebase **Spark** plan, where Cloud Functions
do not exist (ADR-0011). The SRS asks for friend codes, friend requests,
accept/decline/remove, presence, and inviting a friend into a match. Firestore
already carried draft `friendRequests` / `friendships` rules, but no collections
existed, no code was generated, the mobile `FriendsScreen` was mock data, and
there was no protocol path to send or receive a request.

Constraints that shape the design:

- Trusted workflows run on `@ludo/game-server` (Admin SDK), not the client.
- Friend codes must be shareable but **not enumerable**: a client that can list
  codes could add strangers in bulk.
- Presence must be live, but Firebase RTDB presence is not linked in the dev
  build (memory #126), so presence cannot come from RTDB.
- Client-supplied identity is never trusted; the UID always comes from the
  verified ID token.

## Options considered

1. **Client-writable friendships** (rules allow participants to create/accept).
   Simple, no server work. Rejected: a client could forge a request from another
   UID, spam requests, and skip the code check.
2. **Cloud Functions triggers** for accept/remove/presence. Rejected: Spark plan,
   no functions (ADR-0011).
3. **Server-trusted workflows over the existing gameplay WebSocket + Firestore
   durable state.** Chosen.

## Decision

- **Durable state (Firestore, Admin-only writes):**
  - `users/{uid}` gains `friendCode` (6 chars, unambiguous alphabet
    `2-9A-HJ-NP-Z`, no `0/1/O/I`).
  - `friendCodes/{CODE}` → `{ uid }` lookup table; rules deny all client access.
  - `friendRequests/{FROM}_{TO}` → `{ fromUid, toUid, status, createdAt }`.
  - `friendships/{A}_{B}` (sorted ids) → `{ members: [uid, uid], createdAt }`.
- **Friend codes** are issued lazily by the server on first authenticated hello
  (`ensureFriendCode`, idempotent, collision-checked, 5 attempts).
- **Workflows** live in `services/game-server/src/friends-service.ts` and are
  driven by new protocol messages: `friend.sync`, `friend.request`,
  `friend.respond`, `friend.remove`, `friend.invite` (intents) answered with
  `friend.result`, plus server-pushed `friend.state` and `friend.invited`.
- **Mutual requests auto-accept**: if B already has a pending request to A,
  A's request immediately produces a friendship (both sides are told).
- **Presence** is derived from the live connection table:
  `playing` (socket holds a room) > `online` (socket, no room) > `offline`.
  Because it is connection-derived it needs no RTDB module and is republished
  to a user's friends when they connect and when their last socket closes.
- **Match invitations** are accepted only if the inviter is a **member of the
  room** at invite time (`roomManager.getRoomState`) and the two users are
  friends. The invite carries `roomId`, `rulesetId`, `playerCount`; the client
  shows a Join dialog and joins with the normal `room.join` flow.
- **Public profile row**: `client.hello` now carries the optional
  `displayName`/`avatarId` the player picked locally, so the server can create
  and refresh the public profile without trusting anything else from the client.

## Reasoning & trade-offs

- Keeping every write on the server means rules stay deny-by-default, and the
  code path is covered by emulator tests instead of client rules.
- Deriving presence from sockets costs nothing and is exactly as accurate as the
  game connection; the trade-off is that "online in the app but disconnected
  from WS" reads as offline. Acceptable for invitations, which need the socket
  anyway.
- `friendCodes` as a separate collection keeps the 6-char lookup O(1) and keeps
  codes out of any client-readable document.
- Auto-accepting mutual requests removes the most common friend-adding friction
  (both players type each other's code).

## Consequences

- New protocol messages are additive (`ludo-ws/1`); older clients ignore them.
- Firestore rules tighten: `friendRequests` and `friendships` are now
  server-write-only, and `friendCodes` is fully closed.
- Emulator coverage: `friends.emulator.test.ts` (code issue/guard, request →
  accept, mutual auto-accept, decline, duplicate, symmetric removal) and a rules
  test asserting participants can read but nobody can write or enumerate codes.
- Friend data is PII-adjacent (display name, presence). It is only readable by
  the two participants; no endpoint exposes another user's code list.

## Date

2026-12-01

## Status

Approved (implementation of the owner's "complete the friends system" request;
no production deployment).