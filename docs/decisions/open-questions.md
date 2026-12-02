# Unresolved decisions / open questions

Sprint 0.1 status. (SRS §14 "Decisions Required Before Implementation" + Sprint 0.1 tasks.) Do not invent; resolve before dependent implementation.

## Resolved Sprint 0.1
- Classic-v1 baseline — **approved** (ADR-0001); exact finish — **approved**.
- Disconnect/reconnect policy — **approved** 60s grace + auto-play + skip + forfeit-on-leave (ADR-0003).
- Public matchmaking — **approved for implementation with private rooms** by owner 2026-12-01; exact-size queues 2/4/5/6 (ADR-0013). Team play remains deferred pending approved team rules.
- Stack/boundaries — **approved plan followed** (ADR-0007); framework/hosting deferred.
- Source markdown cleanup + truncation — **approved** (ADR-0008).
- Initial perf targets — **adopt SRS suggested** (ADR-0006).
- Git init + feature branch + clean markdown — **approved**.

## Resolved Sprint 0.1 (cont., 2026-11-30 owner answers)
- **Extended geometry** APPROVED (ADR-0002): `extended-6p-v1` + `extended-8p-v1`; L=78/104, total 83/109, 12/16 safe, SECTOR=13, home=5, star +8, 4 tokens; rendering→Sprint 4.4.
- **Match end & placement** APPROVED `full-standings` (ADR-0005); forfeit→last (documented interpretation).
- **Star safe-square offset +8** CONFIRMED.
- **Turn timeout** CONFIRMED `turnTimeoutMs=30000` + `reconnectGraceMs=60000` + auto-play + skip (ADR-0003).
- **Sprint 7.1 source truncation** remains noted; no missing Agile-plan text is invented (ADR-0008). Public matchmaking was separately approved for this implementation in ADR-0013.
- **Data retention & account-deletion** DEFER to Sprint 2 (owner); tracked below.

## Unresolved (non-blocking for engine; needs input before later phases)
- **Initial turn-order shuffle policy** (FR-GAME-02); Sprint 3; seeded RNG recorded.
- **Launch regions & initial concurrency** DEFERRED to before launch (owner 2026-11-30); measured Phase 5; no capacity claims.
- **Hosting platform** persistent WS; **owner goal FREE deploy**; provider deferred Sprint 3 (ADR-0007); re-verify current free-tier terms; no prod deploy without approval.
- **Multiplayer framework** Colyseus vs equivalent; Sprint 3 ADR.
- **Final SLOs & rate limits**; initial adopted (owner); final after measurement before launch (ADR-0006).
- **Data retention & account-deletion policy**; privacy; DEFER to Sprint 2 (owner); record then.
- **Firebase project structure** dev/staging/prod; App Check; secrets; Sprint 2. (No secrets committed.)
- **Friend matching identifier** (FR-FRIEND-01); Sprint 7.
- **Presence/invitation specifics**; Sprint 2.3/7.
