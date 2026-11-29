# Unresolved decisions / open questions

Sprint 0.1 status. (SRS §14 "Decisions Required Before Implementation" + Sprint 0.1 tasks.) Do not invent; resolve before dependent implementation.

## Resolved Sprint 0.1
- Classic-v1 baseline — **approved** (ADR-0001); exact finish — **approved**.
- Disconnect/reconnect policy — **approved** 60s grace + auto-play + skip + forfeit-on-leave (ADR-0003).
- Public matchmaking — **deferred Phase 7; private rooms first** (ADR-0004).
- Stack/boundaries — **approved plan followed** (ADR-0007); framework/hosting deferred.
- Source markdown cleanup + truncation — **approved** (ADR-0008).
- Initial perf targets — **adopt SRS suggested** (ADR-0006).
- Git init + feature branch + clean markdown — **approved**.

## Awaiting owner approval (blocks)
1. **Extended geometry** (ADR-0002): `extended-6p-v1` + `extended-8p-v1` DRAFT (L=78/104, total 83/109, 12/16 safe, SECTOR=13, home=5). Owner requires extended but approval pending. Rendering choice separate.
2. **Match end & placement** (ADR-0005): proposed `winner-take-first-end` vs `full-standings`.
3. **Star safe-square offset +8** confirmation (classic pinned; extended inherits).
4. **Turn timeout duration** `turnTimeoutMs=30000` confirmation (ADR-0003); "auto-play + skip" nuance.
5. **Sprint 7.1 truncation**: remaining acceptance criteria + Sprint 7.2 matchmaking content need owner input (source truncated). Public matchmaking already deferred.

## Unresolved (non-blocking for engine; needs input before later phases)
- **Initial turn-order shuffle policy** (FR-GAME-02); Sprint 3; seeded RNG recorded.
- **Launch regions & initial concurrency** (Sprint 0.1 task; ADR-0006).
- **Hosting platform** persistent WS (Cloud Run vs other; ADR-0007); Sprint 3 evaluate.
- **Multiplayer framework** Colyseus vs equivalent; Sprint 3 ADR.
- **Final SLOs & rate limits**; before launch; measured (ADR-0006).
- **Data retention & account-deletion policy**; privacy; Sprint 0.1 task needs owner; implement Sprint 2.
- **Firebase project structure** dev/staging/prod; App Check; secrets; Sprint 2. (No secrets committed.)
- **Friend matching identifier** (FR-FRIEND-01); Sprint 7.
- **Presence/invitation specifics**; Sprint 2.3/7.
