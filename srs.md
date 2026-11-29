

\# Software Requirements Specification (SRS)

\## Multiplayer Ludo Game — Classic and Extended Modes



\*\*Version:\*\* 2.0  

\*\*Status:\*\* Proposed  

\*\*Product type:\*\* Mobile-first multiplayer board game  

\*\*Backend platform:\*\* Firebase services + authoritative real-time game server



\---



\## 1. Purpose



This document defines the functional, non-functional, technical, security, and operational requirements for a Ludo game inspired by familiar digital Ludo experiences.



The game will let friends create private rooms, invite others, and play together online. It will support both:



\- \*\*Classic Ludo:\*\* 2–4 players.

\- \*\*Extended Ludo:\*\* configurable 6- and 8-player variants, subject to final board design and playtesting.



The system must remain responsive on unstable or low-bandwidth connections, prevent clients from manipulating game outcomes, and recover gracefully from disconnects and server interruptions.



This is a product requirements specification, not a guarantee of a particular maximum concurrent-user count. Capacity must be established through load testing.



\## 2. Scope



\### 2.1 In scope



\- Guest and registered accounts.

\- Friend lists and invitations.

\- Private and public room creation.

\- Classic and extended game modes.

\- Server-authoritative dice rolls and moves.

\- Turn timers, reconnects, and temporary disconnections.

\- Match results, statistics, and match history.

\- Firebase-based identity, persistence, presence, and notifications.

\- Real-time game communication through WebSockets.

\- Abuse prevention, monitoring, testing, and deployment requirements.



\### 2.2 Out of scope for the initial release



\- Real-money wagering, cash prizes, or purchasable gameplay advantages.

\- Voice or video chat.

\- Tournaments and ranked leagues.

\- Spectator mode.

\- User-created board layouts.

\- Cross-platform console releases.



These may be considered in later versions.



\## 3. User Classes



| User | Description |

|---|---|

| Guest player | Plays using a temporary account; may later link a permanent sign-in method. |

| Registered player | Uses a persistent account and can retain friends, statistics, and history. |

| Room host | Creates and configures a room; does not receive authority over game outcomes. |

| Moderator/admin | Handles reports, abuse, and operational issues through restricted tools. |

| System operator | Monitors services, deployments, incidents, and capacity. |



\## 4. Product Overview



\### 4.1 Platforms



\- Android and iOS mobile applications.

\- Optional web client.

\- Responsive room and account web pages, if a web client is included.



The initial implementation should prioritize mobile usability and low-network behavior.



\### 4.2 Core gameplay



A match consists of a room, a set of seated players, a selected ruleset, and a server-controlled game state.



The server is the source of truth for:



\- Whose turn it is.

\- Dice outcomes.

\- Legal moves.

\- Token positions.

\- Captures and safe squares.

\- Turn progression.

\- Match completion and results.



Clients render the state and submit player intentions. They must never decide or authoritatively submit the result of a dice roll or move.



\## 5. Game Modes and Rules



\### 5.1 Classic mode



\- Supports 2, 3, or 4 players.

\- Uses a standard four-player Ludo board.

\- Each player has four tokens.

\- A token enters the board according to the configured entry rule, normally a six.

\- Dice and extra-turn rules must be configurable.

\- A player wins when all their tokens reach the finish.



\### 5.2 Extended mode



\- Supports 6- and 8-player variants.

\- Each player has a distinct starting area and token color.

\- Each player has four tokens unless a future ruleset specifies otherwise.

\- Board geometry, shared-track length, home paths, safe squares, and collision rules must be explicitly defined for each variant.

\- The implementation must not assume that extended modes are simply extra colors on a classic board.



The exact 6- and 8-player board layouts and rules must be approved before implementation. They should be represented as versioned configuration data, not hard-coded throughout the game engine.



\### 5.3 Rules configuration



Each ruleset must define:



\- Player count.

\- Token count.

\- Board and path layout.

\- Entry roll requirement.

\- Extra-turn behavior.

\- Three-consecutive-sixes behavior, if applicable.

\- Capture rules.

\- Safe-square locations.

\- Home-path and finish rules.

\- Turn timeout and timeout consequence.

\- Win and tie handling.

\- Ruleset version.



A match must retain the ruleset version with which it started, even if game rules are updated later.



\## 6. Functional Requirements



\### 6.1 Authentication and profiles



\*\*FR-AUTH-01:\*\* The system shall support guest authentication and at least one permanent sign-in method.



\*\*FR-AUTH-02:\*\* A guest shall be able to link a permanent sign-in method without losing their profile, friends, or eligible statistics.



\*\*FR-AUTH-03:\*\* The system shall store a stable Firebase UID for each authenticated user.



\*\*FR-AUTH-04:\*\* Players shall be able to set a display name and avatar.



\*\*FR-AUTH-05:\*\* The system shall validate display names and prevent impersonation, abusive content, and unsupported characters.



\*\*FR-AUTH-06:\*\* Private account information shall not be exposed to other players.



\### 6.2 Friends and invitations



\*\*FR-FRIEND-01:\*\* Players shall be able to search for friends using a supported identifier.



\*\*FR-FRIEND-02:\*\* Players shall be able to send, accept, reject, and remove friend requests.



\*\*FR-FRIEND-03:\*\* Players shall be able to invite friends to a room.



\*\*FR-FRIEND-04:\*\* Invitations shall contain an opaque room/invitation identifier, not secret credentials or privileged server data.



\*\*FR-FRIEND-05:\*\* The system shall prevent unauthorized users from joining private rooms.



\### 6.3 Room management



\*\*FR-ROOM-01:\*\* A player shall be able to create a private room.



\*\*FR-ROOM-02:\*\* The room creator shall select the game mode, player count, and available rule options.



\*\*FR-ROOM-03:\*\* A room shall have a unique join code or invitation link.



\*\*FR-ROOM-04:\*\* The server shall validate room capacity and player eligibility before assigning a seat.



\*\*FR-ROOM-05:\*\* The host may configure the room before the match begins but shall not control dice outcomes, legal moves, or match results.



\*\*FR-ROOM-06:\*\* The room shall transition through defined states: `WAITING`, `STARTING`, `IN\_PROGRESS`, `COMPLETED`, `CANCELLED`, or `EXPIRED`.



\*\*FR-ROOM-07:\*\* The system shall reject joins after the room is full or the match has started, unless a supported reconnect flow applies.



\*\*FR-ROOM-08:\*\* Empty waiting rooms shall expire after a configurable period.



\### 6.4 Matchmaking



\*\*FR-MATCH-01:\*\* The system should support quick-play matchmaking for public games.



\*\*FR-MATCH-02:\*\* Matchmaking shall match players only with compatible game modes and rulesets.



\*\*FR-MATCH-03:\*\* Players shall be able to cancel matchmaking.



\*\*FR-MATCH-04:\*\* The system shall not expose private player information during matchmaking.



\### 6.5 Game start and turns



\*\*FR-GAME-01:\*\* A match shall start only when the configured minimum number of players is seated and ready.



\*\*FR-GAME-02:\*\* The server shall assign seats and determine the initial turn order.



\*\*FR-GAME-03:\*\* The server shall maintain one authoritative match state.



\*\*FR-GAME-04:\*\* The server shall accept actions only from the player whose turn it is.



\*\*FR-GAME-05:\*\* Every action shall be validated against the current state and ruleset.



\*\*FR-GAME-06:\*\* The server shall reject duplicate, stale, malformed, or out-of-turn actions.



\*\*FR-GAME-07:\*\* The server shall apply turn timers and configured timeout behavior.



\*\*FR-GAME-08:\*\* The client shall receive sufficient state to render the board and current turn without independently calculating game outcomes.



\### 6.6 Dice and move validation



\*\*FR-DICE-01:\*\* Dice values shall be generated by the authoritative server using a secure random source.



\*\*FR-DICE-02:\*\* The client shall request a roll; it shall not submit a desired dice value.



\*\*FR-DICE-03:\*\* The server shall determine which tokens, if any, can legally move after a roll.



\*\*FR-DICE-04:\*\* The server shall reject moves that are illegal under the active ruleset.



\*\*FR-DICE-05:\*\* Dice rolls and accepted moves shall be associated with a match sequence number or equivalent ordering mechanism.



\*\*FR-DICE-06:\*\* The system shall define and test behavior for special rules, including extra turns, captures, safe squares, and consecutive sixes.



\### 6.7 Match completion and history



\*\*FR-RESULT-01:\*\* The server shall determine winners and final standings.



\*\*FR-RESULT-02:\*\* A result shall be persisted before the server reports the match as durably completed.



\*\*FR-RESULT-03:\*\* Results shall include match ID, ruleset version, participants, placements, completion time, and relevant statistics.



\*\*FR-RESULT-04:\*\* The system shall prevent duplicate result processing.



\*\*FR-RESULT-05:\*\* Players shall be able to view their match history and statistics.



\### 6.8 Reconnection and disconnection



\*\*FR-RECONNECT-01:\*\* A player who disconnects temporarily shall be allowed to reconnect to the same match while the reconnect window remains open.



\*\*FR-RECONNECT-02:\*\* Reconnection shall authenticate the player and verify their match membership.



\*\*FR-RECONNECT-03:\*\* The server shall send a current authoritative snapshot and the sequence number from which the client can resume.



\*\*FR-RECONNECT-04:\*\* A reconnecting client shall not be allowed to replay previously accepted actions.



\*\*FR-RECONNECT-05:\*\* The system shall define a grace period for disconnected players.



\*\*FR-RECONNECT-06:\*\* After the grace period, the configured policy shall apply, such as auto-play, skip-turn, or forfeit. The policy must be consistent and visible to players.



\*\*FR-RECONNECT-07:\*\* The server shall distinguish temporary connection loss from a player intentionally leaving the match.



\### 6.9 Notifications



\*\*FR-NOTIFY-01:\*\* The system may send push notifications for friend requests, invitations, and relevant match events.



\*\*FR-NOTIFY-02:\*\* Notifications shall not be required for real-time gameplay correctness.



\*\*FR-NOTIFY-03:\*\* Notification delivery failure shall not prevent a match from starting, progressing, or completing.



\## 7. Non-Functional Requirements



\### 7.1 Performance



\- The game should feel responsive on typical mobile connections.

\- The server should process accepted gameplay actions promptly under normal load.

\- Client animations may be smooth and locally predicted, but displayed outcomes must reconcile with server state.

\- Payloads shall be compact and avoid sending full match state when a small event or delta is sufficient.

\- Performance targets must be verified through load testing and real-device testing.



Suggested initial targets:



| Metric | Initial target |

|---|---|

| Server action processing | p95 below 100 ms, excluding network latency |

| Game message size | Prefer small event payloads; establish a measured budget |

| Reconnect snapshot delivery | p95 below 2 seconds under normal load |

| API availability | Define an operational SLO before public launch |



These are engineering targets, not guarantees. They must be revised based on testing and hosting characteristics.



\### 7.2 Reliability



\- A single client disconnect shall not crash or invalidate the match.

\- The server shall detect stale connections and recover or expire them.

\- Critical match state shall be recoverable after a game-server process failure.

\- Result persistence shall be idempotent.

\- The system shall monitor error rates, latency, reconnect frequency, and failed persistence operations.



\### 7.3 Low-network support



\- Gameplay messages shall be compact.

\- The client shall avoid unnecessary polling.

\- The client shall show connection status and reconnect progress.

\- The client shall disable or clearly mark actions while state is stale.

\- The client shall reconcile with the server after reconnecting.

\- Nonessential assets shall be cached where platform capabilities permit.

\- The game shall tolerate brief packet loss and network changes.

\- The game shall not rely on continuous high-bandwidth media streams.



\### 7.4 Scalability



\- The game server shall support multiple independent matches concurrently.

\- Match instances shall be distributed across server processes or instances.

\- The system shall support horizontal scaling, subject to the hosting platform’s WebSocket and lifecycle constraints.

\- Capacity claims shall be based on load tests using representative match sizes, message rates, reconnect patterns, and geographic locations.

\- The system shall define limits for rooms, players per match, active matches per process, and message rates.



\### 7.5 Maintainability



\- The game engine shall be separate from transport, persistence, and UI code.

\- Rules shall be versioned and testable independently.

\- The system shall use structured logs, metrics, and traceable match IDs.

\- Configuration shall be externalized where practical.

\- Production secrets shall not be embedded in client applications or source control.



\## 8. Proposed Technical Architecture



\### 8.1 Architecture overview



\*\*Client applications\*\*

\- React Native with Expo for Android/iOS.

\- Optional Next.js web client.

\- Firebase client SDK for authentication and selected user-facing data.

\- WebSocket connection to the authoritative game server for live gameplay.



\*\*Firebase\*\*

\- Firebase Authentication: identity and sign-in.

\- Cloud Firestore: profiles, friends, room metadata, match history, results, and selected durable records.

\- Firebase Realtime Database: online presence and connection status where appropriate.

\- Cloud Functions: trusted backend workflows, room coordination, result processing, and notifications.

\- Firebase Cloud Messaging: push notifications.

\- Firebase App Check: app attestation and abuse reduction.

\- Firebase Security Rules: client access control.



\*\*Authoritative game server\*\*

\- Node.js + TypeScript.

\- WebSocket transport.

\- Colyseus or an equivalent room-oriented multiplayer framework.

\- Server-side game engine and state validation.

\- Firebase Admin SDK for token verification and trusted persistence.



The game server may be hosted on Cloud Run or another suitable persistent server platform. The selected platform must be validated for WebSocket duration, connection limits, scaling behavior, shutdown handling, and reconnect requirements.



\### 8.2 Data flow



1\. The client signs in through Firebase Authentication.

2\. The client obtains a Firebase ID token.

3\. The client connects to the game server using a secure WebSocket connection.

4\. The server verifies the token with Firebase Admin SDK.

5\. The server verifies room membership and assigns the player to a seat.

6\. The client sends gameplay intents, such as roll or move.

7\. The server validates the intent and updates authoritative in-memory state.

8\. The server broadcasts the accepted state/event to players.

9\. Important transitions and snapshots are persisted as required.

10\. At match completion, the server durably writes the result before confirming completion.



\### 8.3 Firebase usage boundaries



Firebase shall \*\*not\*\* be used as the real-time gameplay event bus for every dice roll, token movement, or state update.



Firestore and Realtime Database are intended for durable application data and presence—not as substitutes for the authoritative game server.



Use Firestore for:

\- User profiles.

\- Friend relationships.

\- Room metadata and invitations.

\- Match history and final results.

\- Selected durable snapshots and recovery records.



Use Realtime Database for:

\- Online presence.

\- Connection state using supported presence and disconnect mechanisms.



Use Cloud Functions for:

\- Trusted workflows that do not require a persistent low-latency game connection.

\- Notifications and result-related processing.

\- Room lifecycle tasks where appropriate.



Use the game server for:

\- Live game state.

\- Dice generation.

\- Move validation.

\- Turn progression.

\- Match authority and reconnect coordination.



\### 8.4 Server authentication and authorization



\- The server shall verify Firebase ID tokens using the Admin SDK.

\- The server shall use the UID from the verified token as the player identity.

\- The server shall not trust a client-supplied UID, role, seat, score, dice result, or match result.

\- The server shall verify room membership and action permissions for every gameplay action.

\- Admin SDK access bypasses Firebase Security Rules; therefore, all server-side writes and reads must be validated by application logic.

\- App Check shall be enabled where supported, but it shall not replace authentication or authorization.



\## 9. Data Model



The following is a logical model. Exact document paths and indexes shall be finalized during implementation.



\### 9.1 Firestore collections



\*\*`users/{uid}`\*\*

\- `displayName`

\- `avatarId` or approved avatar reference

\- `createdAt`

\- `lastSeenAt`

\- `accountStatus`

\- public profile fields only



\*\*`friendRequests/{requestId}`\*\*

\- `senderUid`

\- `receiverUid`

\- `status`

\- `createdAt`

\- `updatedAt`



\*\*`friendships/{relationshipId}`\*\*

\- participant UIDs

\- creation timestamp

\- relationship status



\*\*`rooms/{roomId}`\*\*

\- `hostUid`

\- `mode`

\- `playerLimit`

\- `rulesetVersion`

\- `status`

\- `createdAt`

\- `expiresAt`

\- non-sensitive room metadata



\*\*`matches/{matchId}`\*\*

\- `roomId`

\- `rulesetVersion`

\- participant UIDs and seats

\- status

\- start and completion timestamps

\- result reference



\*\*`matchResults/{matchId}`\*\*

\- final placements

\- participant statistics

\- result version

\- completion timestamp

\- idempotency key or equivalent uniqueness control



\*\*`matchSnapshots/{matchId}/snapshots/{snapshotId}`\*\*

\- versioned authoritative snapshot

\- sequence number

\- creation timestamp



Snapshots must not be written for every minor animation or client render update. Snapshot frequency should be chosen based on recovery requirements and write cost.



\### 9.2 Realtime Database presence



Presence records should be minimal and should not be treated as proof of match membership.



A presence record may include:

\- authenticated UID

\- connection state

\- last activity timestamp

\- supported disconnect cleanup metadata



The game server remains authoritative for active match seats and player connection state within a match.



\### 9.3 Data retention



\- Define retention periods for match history, snapshots, logs, and operational records.

\- Expire abandoned rooms and temporary invitation data.

\- Avoid storing unnecessary personal data.

\- Provide a process for account deletion and associated data handling.



\## 10. Security and Abuse Prevention



\- All network traffic shall use TLS.

\- Gameplay connections shall use secure WebSockets (`wss`).

\- Firebase Security Rules shall deny access by default and grant only required access.

\- Clients shall not be allowed to write authoritative match state or results.

\- The server shall validate payload size, message type, action rate, and match state.

\- The system shall prevent replayed actions using sequence numbers, action IDs, or equivalent controls.

\- The system shall rate-limit room creation, invitations, and repeated invalid actions.

\- The system shall protect against room-code guessing and unauthorized joining.

\- The system shall log security-relevant events without exposing tokens or secrets.

\- Administrative tools shall require restricted authorization and audit logging.

\- App Check shall be used as an additional abuse-reduction control.



\## 11. Operational Requirements



\### 11.1 Monitoring



Monitor at minimum:

\- Active WebSocket connections.

\- Active rooms and matches.

\- Action processing latency.

\- Message and disconnect rates.

\- Reconnect success and failure rates.

\- Server CPU, memory, and event-loop delay.

\- Firestore and RTDB errors and latency.

\- Result persistence failures.

\- Authentication failures and invalid gameplay actions.



\### 11.2 Deployment



\- Separate development, staging, and production Firebase projects.

\- Use managed secrets and environment-specific configuration.

\- Deploy game-server versions with compatibility for active matches.

\- Support graceful shutdown and match recovery during deployments.

\- Define rollback procedures.

\- Avoid deploying incompatible ruleset or protocol changes to active matches without version handling.



\### 11.3 Backup and recovery



\- Define backup and restore procedures for durable Firebase data.

\- Persist sufficient match state to recover from a game-server failure.

\- Test restoration and recovery, not merely backup creation.

\- Define acceptable recovery point and recovery time objectives before launch.



\## 12. Testing Requirements



\### 12.1 Game engine tests



\- Legal and illegal moves.

\- Dice and entry rules.

\- Captures and safe squares.

\- Home paths and finishing.

\- Extra turns and consecutive-six rules.

\- Every supported player count and ruleset.

\- Deterministic replay of recorded action sequences.



\### 12.2 Multiplayer tests



\- Simultaneous actions.

\- Duplicate and stale messages.

\- Out-of-turn actions.

\- Room capacity and join races.

\- Disconnect and reconnect.

\- Reconnect during turn transitions.

\- Server restart during a match.

\- Duplicate result processing.



\### 12.3 Network tests



Test under:

\- High latency.

\- Jitter.

\- Packet loss.

\- Temporary offline periods.

\- Wi-Fi-to-mobile-data transitions.

\- Slow or constrained bandwidth.



\### 12.4 Security tests



\- Invalid and expired Firebase tokens.

\- Forged UIDs.

\- Unauthorized room joins.

\- Malformed and oversized messages.

\- Action replay.

\- Rate-limit bypass attempts.

\- Direct client attempts to modify results or authoritative state.

\- Firebase Security Rules tests using the emulator suite.



\### 12.5 Load tests



Load tests shall model realistic match behavior, not only open WebSocket connections.



Measure:

\- Maximum stable concurrent matches.

\- Players per process.

\- CPU and memory per match.

\- Message throughput.

\- Latency under load.

\- Reconnect storms.

\- Firestore write volume and cost.

\- Recovery behavior when instances are terminated.



\## 13. Acceptance Criteria



The initial release is acceptable when:



1\. Players can create and join private rooms.

2\. Classic mode works for 2–4 players.

3\. Approved extended modes work for their configured player counts.

4\. The server validates every dice roll and move.

5\. Clients cannot dictate dice outcomes or match results.

6\. Players can reconnect within the configured grace period.

7\. A completed result is persisted once and can be retrieved.

8\. Firebase Security Rules and server authorization tests pass.

9\. Gameplay remains usable under the agreed low-network test profile.

10\. Load tests demonstrate the agreed launch capacity and latency targets.

11\. Monitoring, backups, deployment, and recovery procedures are documented and tested.



\## 14. Decisions Required Before Implementation



The following must be finalized before the game engine and board renderer are considered production-ready:



\- Exact 6-player and 8-player board layouts.

\- Whether extended modes use shared tracks, dedicated paths, or another defined geometry.

\- Exact rules for captures, safe squares, extra turns, and consecutive sixes.

\- Whether the first release includes public matchmaking.

\- Reconnect grace period and disconnected-player policy.

\- Target launch regions and expected concurrency.

\- Hosting platform for persistent WebSocket sessions.

\- Data retention and account deletion policy.

\- Final performance and availability SLOs.



\## 15. Recommended Implementation Phases



\*\*Phase 1 — Rules and engine\*\*

\- Finalize rulesets and board geometry.

\- Implement a pure, testable game engine.

\- Add deterministic tests and replay support.



\*\*Phase 2 — Firebase foundation\*\*

\- Configure Authentication, Firestore, RTDB, App Check, and Security Rules.

\- Implement profiles, friends, and room metadata.



\*\*Phase 3 — Real-time server\*\*

\- Implement authenticated WebSocket sessions.

\- Add authoritative rooms, turns, dice, moves, and state broadcasts.

\- Add reconnect and recovery support.



\*\*Phase 4 — Client\*\*

\- Build board rendering, animations, room flows, and connection indicators.

\- Reconcile client presentation with authoritative server state.



\*\*Phase 5 — Results and reliability\*\*

\- Implement durable results, match history, snapshots, and idempotent processing.

\- Add monitoring, load tests, security tests, and recovery exercises.



\*\*Phase 6 — Launch readiness\*\*

\- Complete extended-mode playtesting.

\- Validate low-network behavior.

\- Establish capacity, cost, and operational targets.

\- Run staged rollout and monitor production performance.



\---



\## Final Architecture Principle



\*\*Firebase provides identity, durable application data, presence, and notifications. A dedicated authoritative game server handles live gameplay.\*\* This separation is essential for fair dice rolls, reliable turn processing, low-latency play, and protection against client-side cheating.



