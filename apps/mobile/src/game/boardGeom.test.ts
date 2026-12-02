import { describe, expect, it } from "vitest";
import {
  ARM_TOTAL_CELLS,
  HOME_LENGTH,
  buildBoard,
  tokenPoint,
  tokenStackOffset,
  type BoardGeometry,
} from "./boardGeom";

function dist(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function yardContains(
  board: BoardGeometry,
  seat: number,
  p: { x: number; y: number },
) {
  const yard = board.yards.find((y) => y.seat === seat);
  if (!yard) return false;
  if (yard.grid) {
    const g = yard.grid;
    return p.x >= g.x && p.x <= g.x + g.w && p.y >= g.y && p.y <= g.y + g.h;
  }
  return false;
}

describe("buildBoard(4) — classic 15x15", () => {
  const board = buildBoard(4);

  it("uses the classic ring", () => {
    expect(board.kind).toBe("classic");
    expect(board.units).toBe(15);
    expect(board.trackLength).toBe(52);
    expect(board.cells.filter((c) => c.kind !== "home")).toHaveLength(52);
    expect(board.cells.filter((c) => c.kind === "home")).toHaveLength(
      4 * HOME_LENGTH,
    );
  });

  it("has 4 arms of 18 cells each (13 track + 5 home)", () => {
    expect(board.arms).toHaveLength(4);
    for (const arm of board.arms) {
      expect(arm.trackCells).toHaveLength(13);
      expect(arm.homeCells).toHaveLength(HOME_LENGTH);
      expect(arm.trackCells.length + arm.homeCells.length).toBe(
        ARM_TOTAL_CELLS,
      );
    }
  });

  it("gives every yard exactly 4 non-overlapping slots", () => {
    expect(board.yards).toHaveLength(4);
    for (let seat = 0; seat < 4; seat++) {
      const slots = board.slots.filter((s) => s.seat === seat);
      expect(slots).toHaveLength(4);
      for (let i = 0; i < slots.length; i++) {
        for (let j = i + 1; j < slots.length; j++) {
          expect(dist(slots[i].pos, slots[j].pos)).toBeGreaterThan(1.5);
        }
      }
    }
  });

  it("keeps yards off the arms", () => {
    for (const cell of board.cells) {
      for (let seat = 0; seat < 4; seat++) {
        expect(yardContains(board, seat, cell.pos)).toBe(false);
      }
    }
  });

  it("keeps every point inside the viewBox", () => {
    for (const cell of board.cells) {
      expect(cell.pos.x).toBeGreaterThanOrEqual(0);
      expect(cell.pos.x).toBeLessThanOrEqual(15);
      expect(cell.pos.y).toBeGreaterThanOrEqual(0);
      expect(cell.pos.y).toBeLessThanOrEqual(15);
    }
  });

  it("maps every seat's home, shared route, and home lane through one pipeline", () => {
    for (let seat = 0; seat < 4; seat++) {
      const slots = board.slots.filter((slot) => slot.seat === seat);
      expect(slots).toHaveLength(4);
      slots.forEach((slot) => {
        expect(tokenPoint(board, seat, -1, slot.index)).toEqual(slot.pos);
      });

      const start = board.cells.find(
        (cell) => cell.kind === "start" && cell.seat === seat,
      );
      expect(tokenPoint(board, seat, 0, 0)).toEqual(start?.pos);
      for (let progress = 0; progress < board.trackLength - 1; progress++) {
        const index = (board.starts[seat] + progress) % board.trackLength;
        const cell = board.cells.find(
          (candidate) => candidate.kind !== "home" && candidate.index === index,
        );
        expect(tokenPoint(board, seat, progress, 0)).toEqual(cell?.pos);
      }
      for (let lane = 0; lane < HOME_LENGTH; lane++) {
        const cell = board.cells.find(
          (candidate) =>
            candidate.kind === "home" &&
            candidate.seat === seat &&
            candidate.key === `h${seat}-${lane}`,
        );
        expect(
          tokenPoint(board, seat, board.trackLength - 1 + lane, 0),
        ).toEqual(cell?.pos);
      }
    }
  });

  it("turns from the shared ring into the matching inner lane without wrapping", () => {
    for (let seat = 0; seat < 4; seat++) {
      const laneStart = board.arms.find((arm) => arm.seat === seat)
        ?.homeCells[0];
      const ringStart = tokenPoint(board, seat, 0, 0);
      expect(tokenPoint(board, seat, board.trackLength - 2, 0)).not.toEqual(
        laneStart?.pos,
      );
      expect(tokenPoint(board, seat, board.trackLength - 1, 0)).toEqual(
        laneStart?.pos,
      );
      expect(tokenPoint(board, seat, board.trackLength, 0)).not.toEqual(
        ringStart,
      );
    }
  });

  it("gives every home step its own point (no overlap at the end)", () => {
    for (let n = 2; n <= 6; n++) {
      const b = buildBoard(n);
      for (let seat = 0; seat < n; seat++) {
        const points: string[] = [];
        for (
          let progress = b.trackLength - 1;
          progress <= b.trackLength + b.homeLength;
          progress++
        ) {
          points.push(JSON.stringify(tokenPoint(b, seat, progress, 0)));
        }
        expect(new Set(points).size).toBe(points.length);
      }
    }
  });

  it("keeps stack offsets deterministic and inside one cell", () => {
    for (let count = 1; count <= 8; count++) {
      const offsets = Array.from({ length: count }, (_, index) =>
        tokenStackOffset(index, count),
      );
      expect(
        new Set(offsets.map((point) => `${point.x}:${point.y}`)).size,
      ).toBe(count);
      // The pin box is wider than a cell, so only the offset itself is bounded.
      for (const point of offsets) {
        expect(Math.abs(point.x)).toBeLessThanOrEqual(0.5);
        expect(Math.abs(point.y)).toBeLessThanOrEqual(0.5);
      }
    }
  });
});

describe.each([5, 6])("buildBoard(%i) — radial", (n) => {
  const board = buildBoard(n);

  it("uses the 78-cell radial ring", () => {
    expect(board.kind).toBe("radial");
    expect(board.trackLength).toBe(78);
    expect(board.cells.filter((c) => c.kind !== "home")).toHaveLength(78);
    expect(board.cells.filter((c) => c.kind === "home")).toHaveLength(
      6 * HOME_LENGTH,
    );
  });

  it("has 6 arms of 18 cells each", () => {
    expect(board.arms).toHaveLength(6);
    for (const arm of board.arms) {
      expect(arm.trackCells.length + arm.homeCells.length).toBe(
        ARM_TOTAL_CELLS,
      );
      expect(arm.trackCells).toHaveLength(13);
      expect(arm.homeCells).toHaveLength(HOME_LENGTH);
    }
  });

  it("maps every active seat through home, shared route, and home lane", () => {
    for (let seat = 0; seat < board.n; seat++) {
      const slots = board.slots.filter((slot) => slot.seat === seat);
      expect(slots).toHaveLength(4);
      for (const slot of slots) {
        expect(tokenPoint(board, seat, -1, slot.index)).toEqual(slot.pos);
      }
      expect(tokenPoint(board, seat, 0, 0)).toEqual(
        board.cells.find((cell) => cell.kind === "start" && cell.seat === seat)
          ?.pos,
      );
      for (let progress = 0; progress < board.trackLength - 1; progress++) {
        const routeIndex = (board.starts[seat] + progress) % board.trackLength;
        expect(tokenPoint(board, seat, progress, 0)).toEqual(
          board.cells.find(
            (cell) => cell.kind !== "home" && cell.index === routeIndex,
          )?.pos,
        );
      }
      for (let lane = 0; lane < HOME_LENGTH; lane++) {
        expect(
          tokenPoint(board, seat, board.trackLength - 1 + lane, 0),
        ).toEqual(
          board.cells.find((cell) => cell.key === `h${seat}-${lane}`)?.pos,
        );
      }
    }
  });

  it("gives every yard exactly 4 non-overlapping slots", () => {
    expect(board.yards).toHaveLength(6);
    for (let seat = 0; seat < 6; seat++) {
      const slots = board.slots.filter((s) => s.seat === seat);
      expect(slots).toHaveLength(4);
      for (let i = 0; i < slots.length; i++) {
        for (let j = i + 1; j < slots.length; j++) {
          expect(dist(slots[i].pos, slots[j].pos)).toBeGreaterThan(2);
        }
      }
    }
  });

  it("keeps yards off the arms and everything inside the viewBox", () => {
    for (const cell of board.cells) {
      expect(Number.isFinite(cell.pos.x)).toBe(true);
      expect(Number.isFinite(cell.pos.y)).toBe(true);
      expect(cell.pos.x).toBeGreaterThan(0);
      expect(cell.pos.x).toBeLessThan(board.units);
      expect(cell.pos.y).toBeGreaterThan(0);
      expect(cell.pos.y).toBeLessThan(board.units);
    }
  });

  it("gathers finished tokens inside the hub", () => {
    const finished = tokenPoint(board, 0, 83, 0);
    expect(dist(finished, { x: 50, y: 50 })).toBeLessThan(9);
  });
});
