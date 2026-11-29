

# Agile Development Plan

## Multiplayer Ludo Game — Classic and Extended Modes



**Plan version:** 1.0  

**Based on:** SRS v2.0  

**Delivery approach:** Agile, vertical slices, test-driven development  

**Target outcome:** A working mobile app, authoritative multiplayer server, Firebase backend, deployable infrastructure, and tested release candidate.



---



# 1. Mission and Delivery Rules



Build a production-oriented multiplayer Ludo game supporting:



- Classic mode for 2–4 players.

- Extended modes for 6 and 8 players.

- Private rooms and friend invitations.

- Optional public matchmaking.

- Firebase Authentication and durable data.

- A dedicated authoritative WebSocket game server.

- Reconnection and low-network resilience.

- Match results, history, monitoring, and deployment.



The AI developer must deliver working, tested software at the end of every phase. Do not postpone integration until the end.



## 1.1 Non-negotiable engineering principles



1. **The server is authoritative.** Clients never choose dice values, legal moves, token positions, winners, or match results.

2. **Firebase is not the live gameplay transport.** Use the WebSocket game server for rolls, moves, and state synchronization.

3. **Build one vertical slice at a time.** Every phase must connect UI, server, and persistence where relevant.

4. **Keep the game engine independent.** Rules and state transitions must be testable without Firebase, WebSockets, or UI.

5. **Use versioned rulesets.** A running match must retain its original ruleset version.

6. **Do not claim a feature is complete without evidence.** Run tests, build the app, start the server, and document the result.

7. **Do not silently invent game rules.** Record unresolved rules as decisions and ask for approval before implementing them.

8. **Keep the repository runnable.** Maintain setup instructions, environment examples, migrations/index definitions, and repeatable commands.

9. **Never commit secrets.** Use environment variables and managed secrets.

10. **Do not optimize prematurely.** Establish baseline measurements, then optimize proven bottlenecks.



---



# 2. Recommended Technology Stack



Use the following unless a documented technical constraint requires a change.



| Area | Technology |

|---|---|

| Mobile app | React Native + Expo + TypeScript |

| Optional web client | Next.js + TypeScript |

| Game server | Node.js + TypeScript |

| Real-time transport | Secure WebSockets |

| Multiplayer framework | Colyseus or an equivalent room-based framework |

| Game engine | Pure TypeScript package, independent of server framework |

| Identity | Firebase Authentication |

| Durable application data | Cloud Firestore |

| Presence | Firebase Realtime Database |

| Trusted workflows | Firebase Cloud Functions |

| Push notifications | Firebase Cloud Messaging |

| Abuse reduction | Firebase App Check |

| Server-side Firebase access | Firebase Admin SDK |

| Testing | Vitest/Jest, React Native testing tools, Firebase Emulator Suite, Playwright where applicable |

| CI | GitHub Actions |

| Hosting | A persistent WebSocket-capable host; evaluate Cloud Run against connection duration, shutdown, and scaling requirements |

| Monitoring | Structured logs, metrics, alerts, and error reporting |



The AI must verify current package APIs and hosting constraints before implementation. Do not assume a platform supports unlimited WebSocket duration or uninterrupted instances.



---



# 3. Repository Structure



Use a monorepo so the client, server, shared protocol, and game engine stay compatible.



```text

ludo-game/

├── apps/

│   ├── mobile/                 # Expo mobile application

│   ├── web/                    # Optional Next.js client

│   └── admin/                  # Optional restricted admin tools

├── services/

│   ├── game-server/             # Authoritative WebSocket server

│   └── functions/               # Firebase Cloud Functions

├── packages/

│   ├── game-engine/             # Pure game rules and state transitions

│   ├── protocol/                # Client/server message schemas

│   ├── firebase/                # Firebase client configuration/helpers

│   ├── config/                  # Shared lint, TypeScript, and tooling config

│   └── ui/                      # Shared UI components, if useful

├── firebase/

│   ├── firestore.rules

│   ├── firestore.indexes.json

│   ├── database.rules.json

│   └── firebase.json

├── docs/

│   ├── architecture/

│   ├── decisions/

│   ├── rulesets/

│   ├── runbooks/

│   └── testing/

├── scripts/

├── .github/workflows/

├── .env.example

├── package.json

└── README.md

```



The AI may adjust the structure, but it must preserve clear separation between client, protocol, game engine, server, and Firebase integration.



---



# 4. Agile Operating Model



## 4.1 Sprint length



Use **one-week sprints** for an individual AI-assisted developer. If tasks prove larger, split them into smaller deliverable slices rather than extending a sprint indefinitely.



Each sprint must contain:



- Sprint goal.

- User stories.

- Implementation tasks.

- Test tasks.

- Demoable output.

- Acceptance criteria.

- Risks and unresolved decisions.



## 4.2 Definition of Ready



A story is ready when:



- Its expected behavior is clear.

- Dependencies are complete or explicitly identified.

- Relevant game rules are known.

- Acceptance criteria are testable.

- Required API or data changes are described.



## 4.3 Definition of Done



A story is done only when:



- Code is implemented and reviewed.

- Relevant automated tests pass.

- Type checking and linting pass.

- The affected app or server builds.

- The feature is tested through its actual integration path.

- Errors and edge cases are handled.

- Documentation and configuration are updated.

- No secrets are committed.

- The AI reports commands run and results observed.



A passing unit test alone does not prove a multiplayer feature works.



## 4.4 AI work protocol



For every task, the AI must:



1. Inspect the repository and existing code before editing.

2. Identify the exact files and dependencies involved.

3. Propose a small implementation plan.

4. Implement the smallest complete slice.

5. Run relevant tests and builds.

6. Fix failures rather than suppressing them.

7. Update documentation and the task checklist.

8. Report changed files, commands, test results, and remaining issues.

9. Stop and request a decision if a requirement is ambiguous or conflicts with existing architecture.



The AI must not rewrite the entire project when a focused change is sufficient.



---



# 5. Product Backlog and Phased Sprints



## Phase 0 — Product Decisions and Technical Foundation



### Sprint 0.1 — Resolve gameplay and product decisions



**Goal:** Remove ambiguities that could invalidate the game engine or board.



Tasks:

- Confirm classic rules.

- Define exact 6-player and 8-player board geometry.

- Define token count and starting positions for each mode.

- Define entry-roll, capture, safe-square, extra-turn, and finish rules.

- Define timeout, disconnect, reconnect, and forfeit behavior.

- Decide whether public matchmaking is part of the first release.

- Define launch regions and initial expected concurrency.

- Define privacy, account deletion, and data retention expectations.



**Deliverables:**

- Approved ruleset documents.

- Board diagrams or coordinate/path definitions.

- Rules decision log.

- Initial performance and availability targets.



**Acceptance gate:**

- No unresolved rule that affects token movement or match completion.

- Every supported player count has a documented board and ruleset.



### Sprint 0.2 — Repository and development environment



**Goal:** Create a reproducible development workspace.



Tasks:

- Create monorepo and package manager configuration.

- Configure TypeScript, formatting, linting, and test runners.

- Create empty app, server, engine, protocol, and Firebase packages.

- Add environment variable validation.

- Add `.env.example`.

- Add CI for install, lint, typecheck, tests, and builds.

- Add local development instructions.



**Deliverables:**

- Clean repository.

- CI pipeline.

- Local setup guide.

- Minimal app and server that start successfully.



**Acceptance gate:**

- A new developer can clone the repository and run the documented commands.

- CI passes on the initial branch.



---



## Phase 1 — Pure Game Engine



### Sprint 1.1 — Game state and ruleset model



**Goal:** Implement the game engine without networking or UI.



Tasks:

- Define typed game state, player, seat, token, dice, turn, and match status.

- Define versioned ruleset configuration.

- Define board path and home-path representations.

- Define deterministic state serialization.

- Define engine error types and action validation results.



**Deliverables:**

- `game-engine` package.

- Documented state model.

- Unit tests for initialization and serialization.



**Acceptance gate:**

- Engine can initialize every approved player count and ruleset.

- State serialization round-trips correctly.



### Sprint 1.2 — Dice, turns, and legal moves



**Goal:** Implement the core turn loop.



Tasks:

- Implement server-provided dice input to the pure engine.

- Implement legal token selection.

- Implement token entry and movement.

- Implement turn progression.

- Implement extra-turn and timeout-related rule hooks.

- Implement illegal-action rejection.



**Deliverables:**

- Complete classic-mode turn loop.

- Unit tests for legal and illegal actions.

- State transition documentation.



**Acceptance gate:**

- Test cases cover all classic-mode movement and turn rules.

- Engine does not generate randomness itself.



### Sprint 1.3 — Captures, finish, and extended modes



**Goal:** Complete all approved rulesets.



Tasks:

- Implement capture behavior.

- Implement safe squares.

- Implement home paths and token finishing.

- Implement win and placement detection.

- Add 6-player and 8-player rulesets.

- Add deterministic replay fixtures for representative matches.



**Deliverables:**

- Classic and extended engine support.

- Ruleset-specific test suites.

- Replay fixtures.



**Acceptance gate:**

- All approved rulesets pass their test suites.

- No board logic is duplicated unnecessarily between modes.

- A recorded sequence of actions reproduces the same state transitions.



---



## Phase 2 — Firebase Foundation



### Sprint 2.1 — Firebase environments and authentication



**Goal:** Establish secure identity.



Tasks:

- Create development and staging Firebase projects.

- Configure Firebase Authentication providers.

- Implement guest sign-in.

- Implement permanent sign-in.

- Implement guest account linking.

- Add profile creation and profile updates.

- Add token refresh and sign-out handling.

- Configure Firebase Emulator Suite for local tests.



**Deliverables:**

- Working sign-in and sign-out in the app.

- User profile records.

- Authentication tests.



**Acceptance gate:**

- Guest can sign in, restart the app, and retain the account.

- Guest can link a permanent method without losing their UID or profile.

- Invalid or expired tokens are handled safely.



### Sprint 2.2 — Firestore data model and security



**Goal:** Create secure durable application data.



Tasks:

- Implement profile, friend, room metadata, match, result, and history schemas.

- Add Firestore indexes.

- Write Security Rules with deny-by-default behavior.

- Add rules tests.

- Add data validation and schema version fields.

- Define deletion and retention workflows.



**Deliverables:**

- Firestore schema documentation.

- Rules and indexes.

- Emulator-based security tests.



**Acceptance gate:**

- Unauthorized clients cannot modify protected records.

- Clients cannot write authoritative match state or results.

- Required queries run with declared indexes.



### Sprint 2.3 — Presence and notifications



**Goal:** Implement non-gameplay presence and notifications.



Tasks:

- Implement RTDB presence and disconnect cleanup.

- Distinguish app presence from active match membership.

- Configure FCM.

- Implement notification workflows for supported events.

- Add permission handling and notification preferences.



**Deliverables:**

- Presence indicator.

- Push notification test flow.

- RTDB rules and tests.



**Acceptance gate:**

- Presence cleans up after disconnects.

- Notification failure does not affect gameplay.

- Presence is not accepted as proof of room membership.



---



## Phase 3 — Authoritative Multiplayer Server



### Sprint 3.1 — Server bootstrap and authenticated connection



**Goal:** Establish secure real-time connectivity.



Tasks:

- Create game-server process and health endpoint.

- Implement secure WebSocket connection.

- Verify Firebase ID tokens using Admin SDK.

- Derive player identity from verified token UID.

- Define protocol versioning and message schemas.

- Add connection limits and payload validation.

- Add structured logs and correlation IDs.



**Deliverables:**

- Running server.

- Authenticated client connection.

- Protocol documentation.



**Acceptance gate:**

- Valid client connects.

- Invalid, expired, and forged identity attempts are rejected.

- Server does not trust client-supplied UID or role.



### Sprint 3.2 — Rooms, seats, and lifecycle



**Goal:** Create multiplayer rooms.



Tasks:

- Implement room creation and joining.

- Validate room capacity and ruleset.

- Assign seats on the server.

- Implement room states and expiry.

- Implement host permissions limited to room configuration.

- Add join race and duplicate-join protection.

- Add private room authorization.



**Deliverables:**

- Working private room flow.

- Room lifecycle tests.

- Room API documentation.



**Acceptance gate:**

- Players can create and join a room.

- Full, expired, or unauthorized joins are rejected.

- Concurrent join attempts cannot overfill a room.



### Sprint 3.3 — Live gameplay integration



**Goal:** Connect the pure engine to the real-time server.



Tasks:

- Route roll and move intents to the engine.

- Generate dice values on the server.

- Validate all actions.

- Broadcast accepted state updates.

- Add sequence numbers and action IDs.

- Reject duplicate, stale, and out-of-turn actions.

- Add turn timers.

- Add server-side match completion.



**Deliverables:**

- Server-authoritative live match.

- Protocol and integration tests.

- Basic server-side match logs.



**Acceptance gate:**

- At least two real clients can complete a classic match.

- A malicious client cannot choose dice values or illegal moves.

- Replayed or duplicate actions do not alter the game twice.



---



## Phase 4 — Mobile App and First Playable Slice



### Sprint 4.1 — App foundation and navigation



**Goal:** Create the mobile application shell.



Tasks:

- Configure Expo app and TypeScript.

- Implement navigation and app loading states.

- Add authentication screens.

- Add profile setup.

- Add connection and error states.

- Establish app theme and reusable UI components.



**Deliverables:**

- Installable development build.

- Authentication and profile screens.



**Acceptance gate:**

- App builds and runs on target Android devices.

- User can sign in and reach the home screen.



### Sprint 4.2 — Room lobby and invitations



**Goal:** Make private games accessible from the app.



Tasks:

- Implement create-room UI.

- Implement room code entry.

- Implement player list and ready state.

- Implement invite sharing.

- Implement room status and error messages.

- Connect UI to room APIs and server sessions.



**Deliverables:**

- End-to-end private room flow.



**Acceptance gate:**

- Two or more devices can create/join the same room and see consistent player lists.

- Unauthorized and full-room errors are displayed clearly.



### Sprint 4.3 — Board rendering and gameplay UI



**Goal:** Deliver the first complete playable mobile match.



Tasks:

- Implement board rendering for classic mode.

- Render player seats, tokens, dice, legal moves, and turn indicators.

- Add accessible token selection.

- Add animations that do not control game outcomes.

- Connect roll and move actions to the server.

- Reconcile UI with authoritative state.



**Deliverables:**

- Playable classic mode on physical devices.



**Acceptance gate:**

- A complete classic match can be played by multiple devices.

- All displayed moves match server state.

- App remains usable after backgrounding and returning.



### Sprint 4.4 — Extended-mode board UI



**Goal:** Add 6- and 8-player board presentation.



Tasks:

- Implement board rendering from ruleset/path configuration.

- Add layouts for all approved extended modes.

- Validate token hit targets and readability on supported screen sizes.

- Test seat orientation and player colors.



**Deliverables:**

- Playable extended modes.



**Acceptance gate:**

- Every supported extended mode can be completed on real devices.

- Board layout matches the approved ruleset and engine paths.



---



## Phase 5 — Reconnection and Low-Network Reliability



### Sprint 5.1 — Reconnection protocol



**Goal:** Recover a player session after temporary network loss.



Tasks:

- Implement connection-state machine in client.

- Implement reconnect authentication.

- Add server-side match membership validation.

- Send authoritative snapshot and sequence number.

- Resume only from the latest accepted state.

- Reject replayed actions.

- Handle reconnect during turn transitions.



**Deliverables:**

- Reconnect flow and automated tests.



**Acceptance gate:**

- A player can disconnect and reconnect during a match without duplicating moves or corrupting state.



### Sprint 5.2 — Disconnect and timeout policies



**Goal:** Handle players who do not return.



Tasks:

- Implement grace period.

- Implement configured auto-play, skip, or forfeit behavior.

- Show disconnect and timeout status to other players.

- Handle host disconnect without giving the host game authority.

- Handle all-player disconnect and empty-room cases.



**Deliverables:**

- Documented and tested disconnect behavior.



**Acceptance gate:**

- Match behavior remains deterministic and consistent when players disconnect.



### Sprint 5.3 — Network optimization



**Goal:** Improve performance on constrained connections.



Tasks:

- Measure message sizes and action frequency.

- Remove redundant state broadcasts.

- Use compact events/deltas where appropriate.

- Add snapshot fallback.

- Add client-side stale-state detection.

- Test latency, jitter, packet loss, and network switching.

- Avoid polling for gameplay state.



**Deliverables:**

- Network test report.

- Measured payload and latency baselines.



**Acceptance gate:**

- The game meets the agreed low-network test profile.

- The client clearly communicates stale or disconnected state.



---



## Phase 6 — Durable Results and Recovery



### Sprint 6.1 — Results and match history



**Goal:** Persist completed matches safely.



Tasks:

- Implement server-side result validation.

- Persist results with idempotency protection.

- Update statistics through trusted code.

- Add match history UI.

- Handle retry after persistence failure.

- Ensure result is durable before reporting completion.



**Deliverables:**

- Match result pipeline.

- Match history screen.

- Persistence tests.



**Acceptance gate:**

- A result is stored exactly once even when processing is retried.

- Players can retrieve completed match history.



### Sprint 6.2 — Snapshots and server recovery



**Goal:** Recover active matches after process failure.



Tasks:

- Define snapshot schema and versioning.

- Choose snapshot frequency based on recovery and cost requirements.

- Persist snapshots at safe transitions.

- Restore and validate snapshots.

- Handle server shutdown and deployment interruption.

- Add recovery tests.



**Deliverables:**

- Snapshot and recovery implementation.

- Recovery runbook.



**Acceptance gate:**

- A test can terminate a game-server process and recover an active match within the agreed recovery objectives.

- Inconsistent or incompatible snapshots fail safely.



---



## Phase 7 — Friends, Matchmaking, and Product Completion



### Sprint 7.1 — Friends and invitations



**Goal:** Complete social play.



Tasks:

- Friend search.

- Friend requests and acceptance.

- Friend list and removal.

- Room invitations.

- Notification integration.

- Abuse controls and rate limits.



**Deliverables:**

- Social features integrated into the app.



**Acceptance gate:**

- Players can invite friends


---

## Note on source truncation

The source gileplan.md (v1.0) ends mid-item at Sprint 7.1 acceptance gate ("Players can invite friends", last line of the original file). No further content existed in the source; nothing has been invented to complete it. Sprint 7.1's remaining acceptance criteria, any Sprint 7.2 matchmaking sprint, and subsequent phases require owner input. For Sprint 0.1 owner decision: public matchmaking is deferred to Phase 7 (private rooms + invites first); see docs/decisions/.

Separately, the original source markdown was escaped (e.g. \#, \-, \*\*, \_, \.); escaping was removed mechanically. See git history (baseline commit) for the untouched source.
