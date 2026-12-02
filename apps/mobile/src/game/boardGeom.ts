/**
 * Board geometry — pure functions, no React, no engine, no rendering.
 *
 * `buildBoard(n)` returns everything the renderer needs for an n-player board:
 *   - n = 4  : the classic 15x15 grid (52 track cells, 4 arms, 4 square yards)
 *   - n = 5,6: the radial 6-arm board (78 track cells, 6 arms, triangular yards,
 *              dark hub with the last-roll die)
 *
 * Rendering only. Rules (legal moves, captures, dice) live in @ludo/game-engine
 * and are never re-implemented here.
 */

export type Pt = { x: number; y: number };

export type TokenShape =
  "circle" | "triangle" | "square" | "diamond" | "star" | "hexagon";

/** Shape mark per seat (shown on the token head). */
export const SEAT_SHAPES: readonly TokenShape[] = [
  "circle",
  "triangle",
  "square",
  "diamond",
  "star",
  "hexagon",
];

export const TRACK_LENGTH_CLASSIC = 52;
export const TRACK_LENGTH_RADIAL = 78;
export const HOME_LENGTH = 5;
export const ARM_TRACK_CELLS = 13;
export const ARM_HOME_CELLS = HOME_LENGTH;
export const ARM_TOTAL_CELLS = ARM_TRACK_CELLS + ARM_HOME_CELLS; // 18

export type CellKind = "track" | "start" | "home";

export type BoardCell = {
  /** Stable key, e.g. "t12" or "h3-2". */
  key: string;
  kind: CellKind;
  /** Track index (0..trackLength-1) or -1 for home-lane cells. */
  index: number;
  /** Seat that owns a start / home cell (seat index); for track cells: sector seat. */
  seat: number;
  safe: boolean;
  /** Cell centre in viewBox units. */
  pos: Pt;
  /** Grid cell (classic only): top-left corner in cell units. */
  grid?: { x: number; y: number };
  /** Rotation of a radial cell in degrees (0 for the classic grid). */
  angle?: number;
};

export type Yard = {
  seat: number;
  shape: "square" | "triangle";
  /** Square yards: top-left + size in cell units. */
  grid?: { x: number; y: number; w: number; h: number };
  /** Triangle yards: three points in viewBox units. */
  points?: [Pt, Pt, Pt];
  /** Name tab rectangle in viewBox units. */
  tab: { x: number; y: number; w: number; h: number };
  /** Where the seat name is drawn (viewBox units). */
  nameAt: Pt;
};

export type Slot = { seat: number; index: number; pos: Pt };

export type BoardArm = {
  seat: number;
  /** 13 shared-track cells, ring order. */
  trackCells: BoardCell[];
  /** 5 coloured home-lane cells, outermost first. */
  homeCells: BoardCell[];
};

export type BoardCenter =
  | {
      kind: "quarters";
      /** Grid rect in cell units. */
      grid: { x: number; y: number; w: number; h: number };
      /** Four seat triangles (viewBox units). */
      triangles: { seat: number; points: [Pt, Pt, Pt] }[];
      cx: number;
      cy: number;
    }
  | {
      kind: "hub";
      cx: number;
      cy: number;
      radius: number;
    };

export type BoardGeometry = {
  n: number;
  kind: "classic" | "radial";
  /** viewBox side (units). */
  units: number;
  /** Cell size in viewBox units where the renderer needs it. */
  cell: number;
  trackLength: number;
  homeLength: number;
  cells: BoardCell[];
  arms: BoardArm[];
  yards: Yard[];
  slots: Slot[];
  center: BoardCenter;
  /** Every seat's start index on the ring. */
  starts: number[];
  /** Grid metrics (classic only). */
  grid?: { size: number };
};

/* ------------------------------------------------------------------ */
/* classic 15x15 grid                                                  */
/* ------------------------------------------------------------------ */

const GRID_SIZE = 15;

/** Classic 52-cell ring, clockwise. Index 0 is seat 0's start square. */
const CLASSIC_TRACK: readonly Pt[] = (() => {
  const cells: Pt[] = [];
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

/** Seat corners in the classic board: TL, TR, BR, BL (engine seat order). */
const CLASSIC_YARD_ORIGINS: readonly Pt[] = [
  { x: 0, y: 0 },
  { x: 9, y: 0 },
  { x: 9, y: 9 },
  { x: 0, y: 9 },
];

/** Coloured home lanes, outermost cell first. */
const CLASSIC_HOME_LANES: readonly (readonly Pt[])[] = [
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

const CLASSIC_SAFE_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

/** Yard slot offsets (cell units, from the yard origin). */
export const YARD_SLOT_OFFSETS: readonly Pt[] = [
  { x: 2, y: 2 },
  { x: 4, y: 2 },
  { x: 2, y: 4 },
  { x: 4, y: 4 },
];

function buildClassic(n: number): BoardGeometry {
  const cell = 1;
  const track: BoardCell[] = CLASSIC_TRACK.map((p, index) => ({
    key: `t${index}`,
    kind: index % 13 === 0 ? ("start" as CellKind) : ("track" as CellKind),
    index,
    seat: Math.floor(index / 13),
    safe: CLASSIC_SAFE_INDICES.has(index),
    pos: { x: p.x + 0.5, y: p.y + 0.5 },
    grid: { x: p.x, y: p.y },
  }));

  const home: BoardCell[] = [];
  for (let seat = 0; seat < 4; seat++) {
    CLASSIC_HOME_LANES[seat].forEach((p, i) => {
      home.push({
        key: `h${seat}-${i}`,
        kind: "home",
        index: -1,
        seat,
        safe: true,
        pos: { x: p.x + 0.5, y: p.y + 0.5 },
        grid: { x: p.x, y: p.y },
      });
    });
  }

  const starts = [0, 13, 26, 39];
  const arms: BoardArm[] = starts.map((start, seat) => ({
    seat,
    trackCells: Array.from(
      { length: ARM_TRACK_CELLS },
      (_, i) => track[(start + i) % TRACK_LENGTH_CLASSIC],
    ),
    homeCells: home.filter((c) => c.seat === seat),
  }));

  const yardSize = 6;
  const yards: Yard[] = [];
  CLASSIC_YARD_ORIGINS.forEach((o, seat) => {
    const isBottomYard = seat === 2 || seat === 3;
    yards.push({
      seat,
      shape: "square",
      grid: { x: o.x, y: o.y, w: yardSize, h: yardSize },
      tab: {
        x: o.x + 1,
        y: isBottomYard ? o.y + yardSize - 1.15 : o.y + 0.15,
        w: 4,
        h: 1,
      },
      nameAt: {
        x: o.x + yardSize / 2,
        y: isBottomYard ? o.y + yardSize - 0.65 : o.y + 0.65,
      },
    });
  });

  const slots: Slot[] = [];
  CLASSIC_YARD_ORIGINS.forEach((o, seat) => {
    YARD_SLOT_OFFSETS.forEach((off, index) => {
      slots.push({ seat, index, pos: { x: o.x + off.x, y: o.y + off.y } });
    });
  });

  const cx = 7.5;
  const cy = 7.5;
  const center: BoardCenter = {
    kind: "quarters",
    grid: { x: 6, y: 6, w: 3, h: 3 },
    triangles: [
      {
        seat: 0,
        points: [
          { x: 6, y: 6 },
          { x: cx, y: cy },
          { x: 6, y: 9 },
        ],
      },
      {
        seat: 1,
        points: [
          { x: 6, y: 6 },
          { x: 9, y: 6 },
          { x: cx, y: cy },
        ],
      },
      {
        seat: 2,
        points: [
          { x: 9, y: 6 },
          { x: 9, y: 9 },
          { x: cx, y: cy },
        ],
      },
      {
        seat: 3,
        points: [
          { x: 6, y: 9 },
          { x: 9, y: 9 },
          { x: cx, y: cy },
        ],
      },
    ],
    cx,
    cy,
  };

  return {
    n,
    kind: "classic",
    units: GRID_SIZE,
    cell,
    trackLength: TRACK_LENGTH_CLASSIC,
    homeLength: HOME_LENGTH,
    cells: [...track, ...home],
    arms,
    yards,
    slots,
    center,
    starts,
    grid: { size: GRID_SIZE },
  };
}

/* ------------------------------------------------------------------ */
/* radial 6-arm board (5 and 6 players)                                */
/* ------------------------------------------------------------------ */

const RADIAL_UNITS = 100;
const RADIAL_CX = 50;
const RADIAL_CY = 50;
const RADIAL_R0 = 12; // inner radius of the first track cell
const RADIAL_CELL = 5; // cell size (units)
const RADIAL_ARMS = 6;

/** Arm-local walk order: 13 cells, U-turn at the outer end. */
const ARM_PATTERN: readonly { u: number; v: number }[] = [
  { u: 1, v: 1 },
  { u: 2, v: 1 },
  { u: 3, v: 1 },
  { u: 4, v: 1 },
  { u: 5, v: 1 },
  { u: 6, v: 1 },
  { u: 6, v: 0 },
  { u: 6, v: -1 },
  { u: 5, v: -1 },
  { u: 4, v: -1 },
  { u: 3, v: -1 },
  { u: 2, v: -1 },
  { u: 1, v: -1 },
];

function armAngle(k: number): number {
  return -90 + (360 / RADIAL_ARMS) * k;
}

/** Arm-local (u, v) → global viewBox point. */
function armPoint(k: number, u: number, v: number): Pt {
  const a = (armAngle(k) * Math.PI) / 180;
  const r = RADIAL_R0 + u * RADIAL_CELL;
  const l = v * RADIAL_CELL;
  return {
    x: RADIAL_CX + r * Math.cos(a) - l * Math.sin(a),
    y: RADIAL_CY + r * Math.sin(a) + l * Math.cos(a),
  };
}

function buildRadial(n: number): BoardGeometry {
  const track: BoardCell[] = [];
  for (let k = 0; k < RADIAL_ARMS; k++) {
    ARM_PATTERN.forEach((p, i) => {
      const index = k * ARM_TRACK_CELLS + i;
      track.push({
        key: `t${index}`,
        kind: i === 0 ? "start" : "track",
        index,
        seat: k,
        safe: i === 0 || i === 6,
        pos: armPoint(k, p.u, p.v),
        angle: armAngle(k) + 90,
      });
    });
  }

  const home: BoardCell[] = [];
  for (let k = 0; k < RADIAL_ARMS; k++) {
    for (let i = 0; i < HOME_LENGTH; i++) {
      home.push({
        key: `h${k}-${i}`,
        kind: "home",
        index: -1,
        seat: k,
        safe: true,
        pos: armPoint(k, i + 1, 0),
        angle: armAngle(k) + 90,
      });
    }
  }

  const starts = Array.from(
    { length: RADIAL_ARMS },
    (_, k) => k * ARM_TRACK_CELLS,
  );

  const arms: BoardArm[] = starts.map((start, seat) => ({
    seat,
    trackCells: Array.from(
      { length: ARM_TRACK_CELLS },
      (_, i) => track[(start + i) % TRACK_LENGTH_RADIAL],
    ),
    homeCells: home.filter((c) => c.seat === seat),
  }));

  // Triangular yards sit in the V between two arms, pointing at the hub.
  const yards: Yard[] = [];
  const slots: Slot[] = [];
  for (let k = 0; k < RADIAL_ARMS; k++) {
    const aOuter = armPoint(k, 6, 1.9);
    const bOuter = armPoint((k + 1) % RADIAL_ARMS, 6, -1.9);
    const inner = armPoint(k, 0, 0);
    const mid = {
      x: (aOuter.x + bOuter.x + inner.x * 1.2) / 3.2,
      y: (aOuter.y + bOuter.y + inner.y * 1.2) / 3.2,
    };
    // pull the centroid a little outward so the triangle is fatter
    const centroid = {
      x: mid.x * 0.35 + ((aOuter.x + bOuter.x) / 2) * 0.65,
      y: mid.y * 0.35 + ((aOuter.y + bOuter.y) / 2) * 0.65,
    };
    yards.push({
      seat: k,
      shape: "triangle",
      points: [aOuter, bOuter, inner],
      tab: {
        x: centroid.x - 9,
        y: centroid.y - 3.2,
        w: 18,
        h: 6.4,
      },
      nameAt: { x: centroid.x, y: centroid.y },
    });

    // four slots in a 2x2 diamond around the centroid
    const d = 3.4;
    const negativeD = 0 - d;
    const dirs = [
      { x: negativeD, y: negativeD * 0.6 },
      { x: d, y: negativeD * 0.6 },
      { x: negativeD, y: d * 0.6 },
      { x: d, y: d * 0.6 },
    ];
    dirs.forEach((off, index) => {
      slots.push({
        seat: k,
        index,
        pos: { x: centroid.x + off.x, y: centroid.y + off.y },
      });
    });
  }

  return {
    n,
    kind: "radial",
    units: RADIAL_UNITS,
    cell: RADIAL_CELL,
    trackLength: TRACK_LENGTH_RADIAL,
    homeLength: HOME_LENGTH,
    cells: [...track, ...home],
    arms,
    yards,
    slots,
    center: { kind: "hub", cx: RADIAL_CX, cy: RADIAL_CY, radius: 9 },
    starts,
  };
}

/** Build the board for n players (4, 5 and 6 are supported). */
export function buildBoard(n: number): BoardGeometry {
  if (n <= 4) return buildClassic(4);
  return buildRadial(n);
}

/* ------------------------------------------------------------------ */
/* token placement                                                     */
/* ------------------------------------------------------------------ */

/**
 * Centre point of a token in viewBox units.
 * `progress` is the engine value: -1 = in the yard, 0 = start square,
 * trackLength..trackLength+homeLength-1 = home lane, >= totalDistance = home.
 */
export function tokenPoint(
  board: BoardGeometry,
  seat: number,
  progress: number,
  slotIndex: number,
): Pt {
  if (progress < 0) {
    const slot = board.slots.find(
      (s) => s.seat === seat && s.index === slotIndex,
    );
    return slot?.pos ?? board.slots[seat * 4]?.pos ?? { x: 0, y: 0 };
  }
  if (progress < board.trackLength - 1) {
    const cell =
      board.cells.find(
        (c) =>
          c.kind !== "home" &&
          c.index === (board.starts[seat] + progress) % board.trackLength,
      ) ?? null;
    if (cell) return cell.pos;
  }
  /* The last track step turns into the middle of the coloured arm (the inner
     line) instead of first stepping onto the cell before the start square.
     That shifts the lane by one, so the final home step (progress
     trackLength+homeLength-1) has no cell of its own: continue one cell past
     the last lane cell, towards the centre, so it never overlaps the cell
     before it. */
  const lane = progress - (board.trackLength - 1);
  if (lane >= 0 && progress < board.trackLength + board.homeLength) {
    const cells = board.cells
      .filter((c) => c.kind === "home" && c.seat === seat && c.index === -1)
      .sort(
        (a, b) => Number(a.key.split("-")[1]) - Number(b.key.split("-")[1]),
      );
    if (lane < cells.length) {
      const cell = cells[lane];
      if (cell) return cell.pos;
    } else if (cells.length >= 2) {
      const last = cells[cells.length - 1]!.pos;
      const prev = cells[cells.length - 2]!.pos;
      /* half a cell past the last lane cell: clear of it, still short of the
         finished gather at the centre */
      return {
        x: last.x + (last.x - prev.x) * 0.5,
        y: last.y + (last.y - prev.y) * 0.5,
      };
    }
  }
  // finished: gather around the centre per seat
  if (board.center.kind === "hub") {
    const a = (armAngle(seat) * Math.PI) / 180;
    const r = board.center.radius * 0.55;
    return {
      x: board.center.cx + r * Math.cos(a),
      y: board.center.cy + r * Math.sin(a),
    };
  }
  const tri = board.center.triangles.find((t) => t.seat === seat);
  if (tri) {
    return {
      x: (tri.points[0].x + tri.points[1].x + tri.points[2].x) / 3,
      y: (tri.points[0].y + tri.points[1].y + tri.points[2].y) / 3,
    };
  }
  return { x: board.center.cx, y: board.center.cy };
}

/** Stable compact cell offsets for tokens sharing one logical position. */
export function tokenStackOffset(index: number, count: number): Pt {
  if (count <= 1) return { x: 0, y: 0 };
  const columns = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / columns);
  const column = index % columns;
  const row = Math.floor(index / columns);
  const span = count >= 5 ? 0.6 : 0.55;
  return {
    x: columns === 1 ? 0 : (column / (columns - 1) - 0.5) * span,
    y: rows === 1 ? 0 : (row / (rows - 1) - 0.5) * span,
  };
}

/** Keep stacked pieces legible while containing the whole stack in one cell. */
export function tokenStackScale(count: number): number {
  if (count <= 1) return 1;
  if (count <= 2) return 0.54;
  return count <= 4 ? 0.52 : 0.38;
}
