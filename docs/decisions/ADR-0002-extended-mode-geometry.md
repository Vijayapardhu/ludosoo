# ADR-0002 — Extended 6- and 8-player geometry

**Date:** 2026-11-29 (proposed) · **2026-11-30 (approved by owner)** · **Status:** Approved

## Context & problem
Owner: extended 6/8-player modes **required in first release**, pending approval of geometry. SRS §5.2: exact 6/8 layouts must be approved before implementation; must not assume extra colors on classic board; shared-track length, home paths, safe squares, collision rules must be explicit. No geometry existed.

## Options considered
1. **Symmetric sector scaling, SECTOR=13 (chosen proposal):** `L=13N`, `TOTAL=13N+5`, starts `i*13`, star `+8`, safe=2N, home=5; same rules as classic. Engine reuse; rendering separate (hexagonal 6p / octagonal-or-twin-square 8p).
2. Fixed track length for all N (e.g. 52) with N sectors of 52/N — uneven for N=6/8 (52 not divisible by 8).
3. Compact extended with shorter sector for extended only — faster games but diverges from classic; deferred.
4. Hand-drawn bespoke 6/8 boards — max fidelity, more work; engine model unaffected; can layer on later.

## Decision
Option 1 adopted as **approved** `extended-6p-v1` / `extended-8p-v1`. Owner approved as proposed (2026-11-30): L=78/104, total=83/109, 12/16 safe, SECTOR=13, home=5, 4 tokens, same rules, star +8. Rendering choice flagged separate (Sprint 4.4).

## Reasoning & trade-offs
Symmetric 13-per-sector generalizes classic provably; equal path lengths; safe-set pattern consistent; single engine. Trade-off: longer matches at N=6/8; compact variant noted. No claim these are any official Ludo King layouts; clearly a proposed internally-consistent geometry.

## Consequences
On approval: Sprint 1.3 extended rulesets + replay fixtures; Sprint 4.4 extended rendering. Docs `docs/rulesets/extended-{6,8}p-v1.md`. If owner specifies geometry, revise before implementation.

## Open
Approve or replace geometry; confirm safe set; confirm SECTOR=13 vs compact; rendering approach.
