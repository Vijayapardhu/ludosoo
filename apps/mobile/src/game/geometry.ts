/**
 * Classic 15x15 Ludo board geometry (classic-v1: 52 track cells, 5-cell home
 * lanes, totalDistance 57). Rendering only — never used to decide rules.
 *
 * Coordinates are cell units (0..15); the renderer multiplies by cell size.
 */

export type Cell = { x: number; y: number };

export const GRID = 15;
export const TRACK_LENGTH = 52;
export const HOME_LANE = 5;
export const TOTAL_DISTANCE = TRACK_LENGTH + HOME_LANE + 1;

/** The 52 shared track cells, clockwise. Index 0 is seat 0's start square. */
export const TRACK: readonly Cell[] = (() => {
  const cells: Cell[] = [];
  const push = (x: number, y: number) => cells.push({ x, y });
  for (let x = 1; x <= 5; x++) push(x, 6);
  for (let y = 5; y >= 1; y--) push(6, y);
  push(6, 0);
  push(7, 0);
  push(8, 0);
  for (let y = 1; y <= 5; y++) push(8, y);
  for (let x = 9; x <= 13; x++) push(x, 6);
  push(14, 6);
  push(14, 7);
  push(14, 8);
  for (let x = 13; x >= 9; x--) push(x, 8);
  for (let y = 9; y <= 13; y++) push(8, y);
  push(8, 14);
  push(7, 14);
  push(6, 14);
  for (let y = 13; y >= 9; y--) push(6, y);
  for (let x = 5; x >= 1; x--) push(x, 8);
  push(0, 8);
  push(0, 7);
  push(0, 6);
  return cells;
})();

export const TRACK_STARTS = [0, 13, 26, 39] as const;

/** Safe cells: each start square plus the four classic star squares. */
export const SAFE_INDICES: ReadonlySet<number> = new Set([
  0, 8, 13, 21, 26, 34, 39, 47,
]);

/** Home lane cells per seat, from the lane entrance toward the centre. */
export const HOME_LANES: readonly (readonly Cell[])[] = [
  [
    { x: 1, y: 7 },
    { x: 2, y: 7 },
    { x: 3, y: 7 },
    { x: 4, y: 7 },
    { x: 5, y: 7 },
  ],
  [
    { x: 7, y: 1 },
    { x: 7, y: 2 },
    { x: 7, y: 3 },
    { x: 7, y: 4 },
    { x: 7, y: 5 },
  ],
  [
    { x: 13, y: 7 },
    { x: 12, y: 7 },
    { x: 11, y: 7 },
    { x: 10, y: 7 },
    { x: 9, y: 7 },
  ],
  [
    { x: 7, y: 13 },
    { x: 7, y: 12 },
    { x: 7, y: 11 },
    { x: 7, y: 10 },
    { x: 7, y: 9 },
  ],
];

/** 6x6 home territory origin per seat. */
export const BASE_ORIGINS: readonly Cell[] = [
  { x: 0, y: 0 }, // red, top-left
  { x: 9, y: 0 }, // green, top-right
  { x: 9, y: 9 }, // yellow, bottom-right
  { x: 0, y: 9 }, // blue, bottom-left
];

export const BASE_SIZE = 6;

/** Four parked-token slots per seat, in cell units (centre of each slot). */
export function baseSlots(seat: number): Cell[] {
  const o = BASE_ORIGINS[seat];
  const offs = [
    { x: 2, y: 2 },
    { x: 4, y: 2 },
    { x: 2, y: 4 },
    { x: 4, y: 4 },
  ];
  return offs.map((c) => ({ x: o.x + c.x, y: o.y + c.y }));
}

/** Centre square (3x3) origin. */
export const CENTER = { x: 6, y: 6, size: 3 };

/** Resolve a token progress value to a board cell. */
export function cellForProgress(seat: number, progress: number): Cell | null {
  if (progress < 0) return null;
  if (progress < TRACK_LENGTH) {
    return TRACK[(TRACK_STARTS[seat] + progress) % TRACK_LENGTH];
  }
  const lane = progress - TRACK_LENGTH;
  if (lane < HOME_LANE) return HOME_LANES[seat][lane];
  return null;
}

/** Centre point (cell units) of a token's current position. */
export function pointForToken(
  seat: number,
  progress: number,
  slot: number,
): Cell {
  if (progress < 0) return baseSlots(seat)[slot] ?? baseSlots(seat)[0];
  const cell = cellForProgress(seat, progress);
  if (cell) return { x: cell.x + 0.5, y: cell.y + 0.5 };
  // finished tokens gather in the centre
  const o = BASE_ORIGINS[seat];
  const cx = CENTER.x + CENTER.size / 2;
  const cy = CENTER.y + CENTER.size / 2;
  const dx = Math.sign(cx - (o.x + BASE_SIZE / 2)) * 0.42;
  const dy = Math.sign(cy - (o.y + BASE_SIZE / 2)) * 0.42;
  return { x: cx + dx, y: cy + dy };
}
