import { createMatch, applyRoll, legalMoves, applyMove } from "../packages/game-engine/dist/index.js";

const created = createMatch({ rulesetId: "classic-v1", playerIds: ["p0", "p1"] });
if (!created.ok) throw new Error("create failed");
const base = created.value;
const total = 57;

function atProgress(progress) {
  return {
    ...base,
    turn: { seat: 0, phase: "ROLL", consecutiveSixes: 0, roll: null },
    players: base.players.map((p, i) =>
      i === 0 ? { ...p, tokens: p.tokens.map((t) => (t.id === 0 ? { ...t, progress } : t)) } : p,
    ),
  };
}

for (const [label, progress, roll] of [
  ["one to win, roll 2", total - 1, 2],
  ["one to win, roll 1", total - 1, 1],
  ["two to win, roll 2", total - 2, 2],
  ["two to win, roll 3", total - 2, 3],
]) {
  const s = atProgress(progress);
  const r = applyRoll(s, { seat: 0, roll });
  if (!r.ok) {
    console.log(`${label}: roll rejected -> ${r.error.code}`);
    continue;
  }
  const lm = legalMoves(r.value, 0, roll);
  console.log(`${label}: legal tokenIds=${JSON.stringify(lm)}`);
  if (!lm.includes(0)) continue;
  const res = applyMove(r.value, { seat: 0, tokenId: 0 });
  console.log(`  applyMove ok=${res.ok}${res.ok ? "" : " err=" + res.error.code}`);
  if (res.ok) {
    const t = res.value.players[0].tokens.find((x) => x.id === 0);
    console.log(`  progress ${progress} -> ${t.progress} (finished=${t.progress >= total})`);
  }
}
