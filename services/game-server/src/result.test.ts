/**
 * Result persistence rules: standings + completion validation, including
 * forfeits (a leaver is a loser and finishes last).
 */
import { describe, expect, it } from "vitest";
import { applyForfeit, createMatch } from "@ludo/game-engine";
import type { MatchState } from "@ludo/game-engine";
import { resultRows, validateMatchComplete } from "./result.js";

function startMatch(playerCount: number): MatchState {
  const result = createMatch({
    rulesetId: "classic-v1",
    playerIds: Array.from({ length: playerCount }, (_, i) => `uid-${i}`),
  });
  if (!result.ok) throw new Error(result.error.message);
  return result.value;
}

describe("result standings", () => {
  it("places a 1v1 leaver last and completes the match", () => {
    const start = startMatch(2);
    const left = applyForfeit(start, 1);
    if (!left.ok) throw new Error(left.error.message);
    const state = left.value;

    expect(state.status).toBe("COMPLETED");
    expect(resultRows(state)).toEqual([
      { uid: "uid-0", seat: 0, placement: 1, forfeited: false },
      { uid: "uid-1", seat: 1, placement: 2, forfeited: true },
    ]);
    expect(validateMatchComplete(state)).toBe(true);
  });

  it("keeps a 3-player match running and still ranks the leaver last", () => {
    const start = startMatch(3);
    const left = applyForfeit(start, 2);
    if (!left.ok) throw new Error(left.error.message);
    const state = left.value;

    expect(state.status).toBe("IN_PROGRESS");
    const rows = resultRows(state);
    expect(rows.map((r) => r.seat)).toEqual([0, 1, 2]);
    expect(rows.at(-1)).toEqual({
      uid: "uid-2",
      seat: 2,
      placement: 3,
      forfeited: true,
    });
    expect(validateMatchComplete(state)).toBe(false);
  });

  it("rejects a completed match with unfinished players and no forfeits", () => {
    const start = startMatch(2);
    const bogus: MatchState = { ...start, status: "COMPLETED" };
    expect(validateMatchComplete(bogus)).toBe(false);
  });

  it("rejects a match that is still in progress", () => {
    expect(validateMatchComplete(startMatch(2))).toBe(false);
  });

  it("treats leavers as losers once the rest of the table finishes", () => {
    const start = startMatch(3);
    const left = applyForfeit(start, 1);
    if (!left.ok) throw new Error(left.error.message);
    const finished: MatchState = {
      ...left.value,
      status: "COMPLETED",
      players: left.value.players.map((player) =>
        player.forfeited
          ? player
          : {
              ...player,
              tokens: player.tokens.map((token) => ({
                ...token,
                progress: 99,
              })),
            },
      ),
    };
    expect(validateMatchComplete(finished)).toBe(true);
    expect(resultRows(finished).map((r) => r.seat)).toEqual([0, 2, 1]);
    expect(resultRows(finished).at(-1)?.forfeited).toBe(true);
  });
});
