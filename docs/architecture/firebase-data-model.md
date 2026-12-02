# Firebase data model (Sprint 2.2) + Security Rules

Firebase = identity + durable data + presence + trusted workflows, **NOT live gameplay transport**. **Firestore** durable; **RTDB** presence; server-authoritative game; Admin SDK server writes. **Deny-by-default rules**; clients can't write authoritative match state/results; no secrets; private info not exposed. `firebase/firestore.rules`, `database.rules.json`, `firestore.indexes.json`. **Schema version fields** (`schemaVersion`, `resultVersion`, `rulesetVersion`, protocol version). 

## `users/{uid}` (public profile only; SRS §9.1)
`uid`, `displayName`, `avatarId|null`, `createdAt`, `lastSeenAt`, `accountStatus` (`ACTIVE`/`DISABLED`/`DELETED`), `schemaVersion`.
- read own; create own; update only `displayName`/`avatarId`/`lastSeenAt`; can't change `uid`/`accountStatus`; **delete=false** (account deletion via trusted server; policy TBD). FR-AUTH-04/05/06. No private fields. 

## `friendRequests/{FROM}_{TO}` (ADR-0014)
`fromUid`, `toUid`, `status` (`PENDING`/`ACCEPTED`/`DECLINED`), `createdAt`, `updatedAt`, `schemaVersion`.
- participants read; **all writes server-trusted** (`services/game-server/src/friends-service.ts`); a client can neither create nor accept a request directly.

## `friendships/{A}_{B}` (sorted uids; ADR-0014)
`members: [uid, uid]`, `createdAt`, `schemaVersion`. participants read; writes server-only. Mutual pending requests auto-accept into a friendship.

## `friendCodes/{CODE}` (ADR-0014)
`uid`, `createdAt`. Code = 6 chars from `2-9A-HJ-NP-Z`. **No client read or write** (prevents enumeration); the server resolves a code to a uid when creating a request. `users/{uid}` also carries the owner's `friendCode` (owner read only).

## Friend presence (ADR-0014)
Presence is **connection-derived**: `playing` (live socket holding a room) > `online` (live socket) > `offline`. The server republishes `friend.state` to a user's friends on connect and on last-socket close; RTDB presence is not used for friendships.

## `rooms/{roomId}` (SRS §9.1; non-sensitive)
`hostUid`, `mode`, `playerLimit`, `rulesetVersion`, `status` (`WAITING`/`STARTING`/`IN_PROGRESS`/`COMPLETED`/`CANCELLED`/`EXPIRED`), `createdAt`, `expiresAt`, `memberUids`, `schemaVersion`, non-sensitive metadata. **No secret credentials; join code/invitation opaque id (not secret key)** FR-FRIEND-04. member read; **no client write**; private-room authorization server. 

## `matches/{matchId}`
`roomId`, `rulesetVersion`, `participantUids`, `seats`, `status`, `startedAt`, `completedAt`, `resultReference`, `schemaVersion`. member read; **no client write.** 

## `matchResults/{matchId}` (idempotent; SRS §9.1; FR-RESULT)
`matchId`, `rulesetVersion`, `participantUids`, `placements`, `participantStats`, `resultVersion`, `completionTime`, `idempotencyKey`, `schemaVersion`. member read; **no client write; trusted server idempotent; durable before reporting completion; no duplicate result processing.** 

## `matchSnapshots/{matchId}/snapshots/{snapshotId}` (SRS §9.1; Sprint 6.2)
`versioned authoritative snapshot`, `sequenceNumber`, `createdAt`, `schemaVersion`. **server-only read+write; not every render; snapshot frequency per recovery/cost.** Inconsistent/incompatible snapshots fail safe. 

## Realtime Database presence (SRS §9.2; Sprint 2.3)
`presence/{uid}` minimal: uid, connection state, lastActivity, disconnect-cleanup; **not proof of match membership; server authoritative for seats/connection.** RTDB rules deny default + owner. 

## Security (SRS §10)
TLS/wss; deny-default; no client authoritative writes; validate payload/rate/membership/ordering server; anti-replay seq/actionIds; rate limits; App Check (additional, not replace auth); no secrets; audit security events. 

## Indexes
`firestore.indexes.json`. Known: `matches(participantUids array-contains, completedAt desc)`, `matchResults(participantUids array-contains, completionTime desc)`, `rooms(status, mode, createdAt)`, `friendRequests(receiverUid, status, createdAt)`, `friendRequests(senderUid, status, createdAt)`, `friendships(participantUids array-contains, status)`. 

## Retention & account deletion — TBD (not invented)
Sprint 2.2 task; **owner-deferred + unspecified.** DRAFT + approval needed; not implemented. See `docs/decisions/open-questions.md` + ADR (pending).
