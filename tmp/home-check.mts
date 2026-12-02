import { createMatch, applyRoll, legalMoves, applyMove, BASE_PROGRESS } from "../packages/game-engine/src/index.js";

let s = createMatch({ rulesetId: "classic-v1", playerIds: ["p0", "p1"] });
// seat 0 roll 6 to enter, then walk token 0 to totalDistance - 1
const total = 57;
const c0: any = s; if (!c0.ok) { console.log("create err", c0.error); process.exit(1); } s = c0.state;\ns = applyRoll(s, { seat: 0, roll: 6 }) as any;\nif (s.ok) s = applyMove(s, { seat: 0, tokenId: 0 }) as any;
let guard = 0;
while (guard++ < 200) {
  const t = (s as any).state.tokens.find((x: any) => x.seat === 0 && x.id === 0);
  if (!t || t.progress >= total - 1) break;
  const r = applyRoll(s, { seat: 0, roll: 1 }) as any;
  if (!r.ok) { console.log("roll err", r.error); break; }
  s = r.state;
  const lm = legalMoves(s, 0, 1);
  const mv = lm.find((m: any) => m.tokenId === 0);
  if (!mv) { console.log("no move at progress", (s as any).tokens ?? "?", lm); break; }
  s = applyMove(s, { seat: 0, tokenId: 0 }) as any;
}
const t = (s as any).state?.tokens?.find((x: any) => x.seat === 0 && x.id === 0) ?? (s as any).tokens?.find((x: any) => x.seat === 0 && x.id === 0);
console.log("progress before final roll:", t?.progress, "totalDistance", total);
const r2 = applyRoll(s, { seat: 0, roll: 2 }) as any;
console.log("roll 2 ok:", r2.ok, r2.ok ? "" : JSON.stringify(r2.error));
if (r2.ok) {
  const lm = legalMoves(r2.state, 0, 2);
  console.log("legal moves for token0 with roll 2:", JSON.stringify(lm));
  const mv = lm.find((m: any) => m.tokenId === 0);
  if (mv) {
    const res = applyMove(r2.state, { seat: 0, tokenId: 0 }) as any;
    console.log("applyMove ok:", res.ok, res.ok ? "" : JSON.stringify(res.error));
    if (res.ok) {
      const tt = (res.state as any).tokens.find((x: any) => x.seat === 0 && x.id === 0);
      console.log("progress after:", tt?.progress);
    }
  }
}
console.log("BASE_PROGRESS", BASE_PROGRESS);
