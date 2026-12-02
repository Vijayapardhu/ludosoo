import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Ellipse, Path, Polygon, Rect } from "react-native-svg";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import {
  tokenPoint,
  tokenStackOffset,
  type BoardCell,
  type BoardGeometry,
  type Pt,
} from "../../game/boardGeom";
import {
  SEAT_HEX,
  SlotRing,
  Token,
  tokenBox,
  tokenPlacement,
  type SeatColor,
  type TokenState,
} from "./Token";

const EMPTY_CAPTURE_PATH: Pt[] = [];

const SEAT_ORDER: SeatColor[] = [
  "red",
  "green",
  "yellow",
  "blue",
  "purple",
  "orange",
];

function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (full.length !== 6) return null;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return null;
  return [(num >> 16) & 0xff, (num >> 8) & 0xff, num & 0xff];
}

/** Nearest artboard seat colour for a board palette hex (swatches are customisable). */
function seatColorFor(hex: string | undefined, seat: number): SeatColor {
  const rgb = hex ? hexToRgb(hex) : null;
  if (!rgb) return SEAT_ORDER[seat % SEAT_ORDER.length];
  let best: SeatColor = SEAT_ORDER[seat % SEAT_ORDER.length];
  let bestDistance = Number.POSITIVE_INFINITY;
  (Object.keys(SEAT_HEX) as SeatColor[]).forEach((key) => {
    const other = hexToRgb(SEAT_HEX[key]);
    if (!other) return;
    const distance =
      (rgb[0] - other[0]) ** 2 +
      (rgb[1] - other[1]) ** 2 +
      (rgb[2] - other[2]) ** 2;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = key;
    }
  });
  return best;
}

export type BoardToken = {
  id: string;
  seat: number;
  /** engine progress: -1 = yard, 0 = start, >= totalDistance = finished */
  progress: number;
  slot: number;
  /** duration for the latest engine-path step; zero means snap to state */
  stepDuration?: number;
  /** Captured tokens glide steadily between cells on their way to the yard. */
  stepKind?: "move" | "capture";
};

type Props = {
  board: BoardGeometry;
  /** board edge in px */
  size: number;
  seatColors: string[];
  names: string[];
  tokens: BoardToken[];
  legalIds: Set<string>;
  selectedId?: string | null;
  activeSeat: number;
  /** last roll, shown in the dark hub on 5p/6p boards */
  diceValue?: number | null;
  totalDistance: number;
  onTokenPress: (id: string) => void;
  /** false when the screen renders the tokens in an unclipped overlay */
  showTokens?: boolean;
  /** Per-cell wave for the latest token step, in board-local pixels. */
  stepHighlight?: StepHighlight | null;
};

export type TokenLayerProps = Omit<
  Props,
  "names" | "activeSeat" | "diceValue" | "showTokens"
>;

type StepHighlight = { x: number; y: number; color: string; key: number };
const STEP_WAVE_MS = 260;

function StepCellWave({
  x,
  y,
  size,
  color,
  pulseKey,
  onExpire,
}: Omit<StepHighlight, "key"> & {
  pulseKey: number;
  size: number;
  onExpire: (key: number) => void;
}): React.ReactElement {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = 0;
    progress.value = withTiming(1, {
      duration: STEP_WAVE_MS,
      easing: Easing.out(Easing.quad),
    });
    const timer = setTimeout(() => onExpire(pulseKey), STEP_WAVE_MS + 24);
    return () => {
      clearTimeout(timer);
      cancelAnimation(progress);
    };
  }, [onExpire, progress, pulseKey]);

  const washStyle = useAnimatedStyle(() => ({
    opacity: 0.18 * (1 - progress.value),
  }));
  const waveStyle = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
    transform: [{ scale: 0.18 + progress.value * 1.15 }],
  }));

  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        overflow: "hidden",
        zIndex: 5,
      }}
    >
      <Animated.View
        style={[StyleSheet.absoluteFill, { backgroundColor: color }, washStyle]}
      />
      <Animated.View
        style={[
          {
            position: "absolute",
            left: size * 0.08,
            top: size * 0.08,
            width: size * 0.84,
            height: size * 0.84,
            borderWidth: Math.max(1.5, size * 0.045),
            borderColor: color,
            borderRadius: size * 0.12,
          },
          waveStyle,
        ]}
      />
    </View>
  );
}

function StepCellWaves({
  highlight,
  size,
}: {
  highlight?: StepHighlight | null;
  size: number;
}): React.ReactElement {
  const [waves, setWaves] = useState<StepHighlight[]>([]);
  const onExpire = useCallback((key: number) => {
    setWaves((current) => current.filter((wave) => wave.key !== key));
  }, []);

  useEffect(() => {
    if (!highlight) return;
    setWaves((current) => [...current, highlight].slice(-6));
  }, [highlight]);

  return (
    <>
      {waves.map((wave) => (
        <StepCellWave
          key={wave.key}
          x={wave.x}
          y={wave.y}
          size={size}
          color={wave.color}
          pulseKey={wave.key}
          onExpire={onExpire}
        />
      ))}
    </>
  );
}

const GRID_LINE = "#8D96A2";
const GOLD = "#F2C34D";

function shade(hex: string, amount = 60): string {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = parseInt(full, 16);
  const r = Math.max(0, ((num >> 16) & 0xff) - amount);
  const g = Math.max(0, ((num >> 8) & 0xff) - amount);
  const b = Math.max(0, (num & 0xff) - amount);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function starPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.42;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(
      `${(cx + rad * Math.cos(a)).toFixed(3)},${(cy + rad * Math.sin(a)).toFixed(3)}`,
    );
  }
  return pts.join(" ");
}

/** Rotated square polygon for a radial cell. */
function cellQuad(cell: BoardCell, half = 0.46): string {
  const a = ((cell.angle ?? 0) * Math.PI) / 180;
  const corners: Pt[] = [
    { x: -half, y: -half },
    { x: half, y: -half },
    { x: half, y: half },
    { x: -half, y: half },
  ];
  return corners
    .map((c) => {
      const x = cell.pos.x + c.x * Math.cos(a) - c.y * Math.sin(a);
      const y = cell.pos.y + c.x * Math.sin(a) + c.y * Math.cos(a);
      return `${x.toFixed(3)},${y.toFixed(3)}`;
    })
    .join(" ");
}

function arrowPath(from: Pt, to: Pt, size = 0.3): string {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const tip = { x: from.x + ux * size, y: from.y + uy * size };
  const a = {
    x: tip.x - ux * size * 0.9 + -uy * size * 0.75,
    y: tip.y - uy * size * 0.9 + ux * size * 0.75,
  };
  const b = {
    x: tip.x - ux * size * 0.9 - -uy * size * 0.75,
    y: tip.y - uy * size * 0.9 - ux * size * 0.75,
  };
  return `M${a.x} ${a.y} L${tip.x} ${tip.y} L${b.x} ${b.y}`;
}

type MovingTokenProps = {
  token: BoardToken;
  /** centre of the slot/cell in board pixels */
  cx: number;
  cy: number;
  cell: number;
  stepDuration: number;
  stepKind?: "move" | "capture";
  capturePath?: Pt[];
  color: SeatColor;
  state: TokenState;
  stackCount: number;
  showBase: boolean;
  onPress?: () => void;
};

/** Keeps token interpolation on Reanimated's UI thread between engine steps. */
function MovingToken({
  token,
  cx,
  cy,
  cell,
  stepDuration,
  stepKind,
  capturePath,
  color,
  state,
  stackCount,
  showBase,
  onPress,
}: MovingTokenProps): React.ReactElement {
  const box = tokenBox(cell);
  const left = cx - box.baseX;
  const top = cy - box.baseY;
  const baseX = box.baseX;
  const baseY = box.baseY;
  const routePoints = capturePath ?? EMPTY_CAPTURE_PATH;
  const x = useSharedValue(left);
  const y = useSharedValue(top);
  const route = useSharedValue(0);
  const hop = useSharedValue(0);

  useEffect(() => {
    if (stepKind === "capture" && stepDuration > 0 && routePoints.length > 1) {
      cancelAnimation(x);
      cancelAnimation(y);
      cancelAnimation(route);
      cancelAnimation(hop);
      hop.value = 0;
      route.value = 0;
      route.value = withTiming(routePoints.length - 1, {
        duration: stepDuration,
        easing: Easing.linear,
      });
    } else if (stepDuration > 0) {
      cancelAnimation(route);
      hop.value = 0;
      hop.value = withTiming(1, {
        duration: stepDuration,
        easing: Easing.linear,
      });
      const config = {
        duration: stepDuration,
        easing: Easing.linear,
      };
      x.value = withTiming(left, config);
      y.value = withTiming(top, config);
    } else {
      cancelAnimation(route);
      cancelAnimation(x);
      cancelAnimation(y);
      cancelAnimation(hop);
      hop.value = 0;
      x.value = left;
      y.value = top;
    }
    return () => {
      cancelAnimation(route);
      cancelAnimation(x);
      cancelAnimation(y);
      cancelAnimation(hop);
    };
  }, [
    left,
    top,
    stepDuration,
    stepKind,
    capturePath,
    routePoints.length,
    x,
    y,
    route,
    hop,
  ]);

  const positionStyle = useAnimatedStyle(() => {
    if (stepKind === "capture" && routePoints.length > 1) {
      const last = routePoints.length - 1;
      const position = Math.min(route.value, last);
      const index = Math.min(Math.floor(position), last - 1);
      const fraction = position - index;
      const from = routePoints[index] ?? routePoints[0]!;
      const to = routePoints[index + 1] ?? from;
      const pointX = from.x + (to.x - from.x) * fraction;
      const pointY = from.y + (to.y - from.y) * fraction;
      return {
        opacity: 0.72,
        transform: [
          { translateX: pointX - baseX },
          { translateY: pointY - baseY },
        ],
      };
    }
    const arc = Math.sin(Math.PI * hop.value);
    return {
      opacity: 1,
      transform: [
        { translateX: x.value },
        { translateY: y.value - arc * cell * 0.12 },
        { scale: 1 + arc * 0.025 },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.tokenWrap,
        {
          width: box.width,
          height: box.height,
          zIndex: stepDuration > 0 ? 20 : 1,
        },
        positionStyle,
      ]}
      testID={`token-wrap-${token.id}`}
    >
      <Token
        color={color}
        cell={cell}
        state={state}
        count={stackCount}
        showBase={showBase}
        onPress={onPress}
      />
    </Animated.View>
  );
}

/** Tokens only: absolute children of a size×size box, so the screen can draw
 *  them in a layer that is not clipped by the board frame. */
function TokenLayer({
  board,
  size,
  seatColors,
  tokens,
  legalIds,
  selectedId,
  totalDistance,
  onTokenPress,
}: TokenLayerProps): React.ReactElement {
  const px = size / board.units;
  const cellPx = board.cell * px;

  const placed = useMemo(() => {
    const groups = new Map<string, { token: BoardToken; point: Pt }[]>();
    for (const token of tokens) {
      const point = tokenPoint(board, token.seat, token.progress, token.slot);
      const key = `${Math.round(point.x * 4)}:${Math.round(point.y * 4)}`;
      const list = groups.get(key) ?? [];
      list.push({ token, point });
      groups.set(key, list);
    }

    const out: {
      token: BoardToken;
      cx: number;
      cy: number;
      stackCount: number;
      stepDuration: number;
      stepKind?: "move" | "capture";
      capturePath?: Pt[];
    }[] = [];
    groups.forEach((list) => {
      list.forEach(({ token, point }, index) => {
        const offset = tokenStackOffset(index, list.length);
        const capturePath =
          token.stepKind === "capture" && (token.stepDuration ?? 0) > 0
            ? (() => {
                const path: Pt[] = [
                  {
                    x: (point.x + offset.x * board.cell) * px,
                    y: (point.y + offset.y * board.cell) * px,
                  },
                ];
                for (
                  let progress = token.progress - 1;
                  progress >= 0;
                  progress--
                ) {
                  const routePoint = tokenPoint(
                    board,
                    token.seat,
                    progress,
                    token.slot,
                  );
                  path.push({ x: routePoint.x * px, y: routePoint.y * px });
                }
                const yard = tokenPoint(board, token.seat, -1, token.slot);
                path.push({ x: yard.x * px, y: yard.y * px });
                return path;
              })()
            : undefined;
        out.push({
          token,
          cx: (point.x + offset.x * board.cell) * px,
          cy: (point.y + offset.y * board.cell) * px,
          stackCount: list.length,
          stepDuration: token.stepDuration ?? 0,
          stepKind: token.stepKind,
          capturePath,
        });
      });
    });
    /* Lower pins are drawn last so they overlap the pins above them. */
    return out.sort((a, b) => a.cy - b.cy);
  }, [board, tokens, px]);

  return (
    <>
      {placed.map(
        ({
          token,
          cx,
          cy,
          stackCount,
          stepDuration,
          stepKind,
          capturePath,
        }) => {
          const finished = token.progress >= totalDistance;
          const state: TokenState = finished
            ? "finished"
            : selectedId === token.id
              ? "selected"
              : legalIds.has(token.id)
                ? "movable"
                : "idle";
          return (
            <MovingToken
              key={token.id}
              token={token}
              cx={cx}
              cy={cy}
              cell={cellPx}
              stepDuration={stepDuration}
              stepKind={stepKind}
              capturePath={capturePath}
              color={seatColorFor(
                seatColors[token.seat % seatColors.length],
                token.seat,
              )}
              state={state}
              stackCount={stackCount}
              showBase={token.progress < 0}
              onPress={
                legalIds.has(token.id)
                  ? () => onTokenPress(token.id)
                  : undefined
              }
            />
          );
        },
      )}
    </>
  );
}

/** Board-sized overlay that keeps pins whole when they stand on an edge cell. */
export function BoardTokenLayer(props: TokenLayerProps): React.ReactElement {
  return (
    <View
      pointerEvents="box-none"
      style={[styles.root, { width: props.size, height: props.size }]}
    >
      <TokenLayer {...props} />
    </View>
  );
}

export function LudoBoard({
  board,
  size,
  seatColors,
  names,
  tokens,
  legalIds,
  selectedId,
  activeSeat,
  diceValue,
  totalDistance,
  onTokenPress,
  showTokens = true,
  stepHighlight = null,
}: Props): React.ReactElement {
  const [yardPulse, setYardPulse] = useState(true);
  useEffect(() => {
    const timer = setInterval(() => setYardPulse((visible) => !visible), 430);
    return () => clearInterval(timer);
  }, []);
  const px = size / board.units;
  const cellPx = board.cell * px;
  /* The sprite box, not the pin tip, is centered on each logical cell. */
  const colorFor = (seat: number) =>
    seatColors[seat % seatColors.length] ?? "#ED171F";

  const classic = board.kind === "classic";

  return (
    <View style={[styles.root, { width: size, height: size }]}>
      <Svg
        width={size}
        height={size}
        viewBox={`0 0 ${board.units} ${board.units}`}
      >
        {classic ? (
          <Rect
            x={0}
            y={0}
            width={board.units}
            height={board.units}
            fill="#F7F9FC"
          />
        ) : (
          <Circle cx={50} cy={50} r={49} fill="#F7F9FC" />
        )}

        {/* yards (only the seats in play) */}
        {board.yards
          .filter((yard) => yard.seat < board.n)
          .map((yard) => {
            const color = colorFor(yard.seat);
            if (yard.grid) {
              const g = yard.grid;
              return (
                <React.Fragment key={"yard-" + yard.seat}>
                  <Rect
                    x={g.x}
                    y={g.y}
                    width={g.w}
                    height={g.h}
                    fill={color}
                    stroke={shade(color, 36)}
                    strokeWidth={0.06}
                  />
                  <Rect
                    x={g.x + 1}
                    y={g.y + 1}
                    width={g.w - 2}
                    height={g.h - 2}
                    fill="#FFFFFF"
                    stroke="#77818E"
                    strokeWidth={0.045}
                  />
                </React.Fragment>
              );
            }
            if (!yard.points) return null;
            return (
              <Polygon
                key={"yard-" + yard.seat}
                points={yard.points
                  .map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`)
                  .join(" ")}
                fill={color}
                stroke="#697382"
                strokeWidth={0.2}
              />
            );
          })}

        {/* home lanes */}
        {board.arms
          .filter((arm) => arm.seat < board.n)
          .map((arm) => {
            const color = colorFor(arm.seat);
            const cells = arm.homeCells;
            if (cells.length === 0) return null;
            if (classic) {
              const xs = cells.map((c) => c.grid?.x ?? 0);
              const ys = cells.map((c) => c.grid?.y ?? 0);
              const x = Math.min(...xs);
              const y = Math.min(...ys);
              const horizontal = new Set(ys).size === 1;
              return (
                <React.Fragment key={"lane-" + arm.seat}>
                  <Rect
                    x={x}
                    y={y}
                    width={horizontal ? cells.length : 1}
                    height={horizontal ? 1 : cells.length}
                    fill={color}
                  />
                  {/* individual boxes stay readable on the colour */}
                  {cells.map((c) =>
                    c.grid ? (
                      <Rect
                        key={"lane-cell-" + c.key}
                        x={c.grid.x}
                        y={c.grid.y}
                        width={1}
                        height={1}
                        fill="none"
                        stroke="#FFFFFF"
                        strokeOpacity={0.78}
                        strokeWidth={0.062}
                      />
                    ) : null,
                  )}
                </React.Fragment>
              );
            }
            return (
              <React.Fragment key={"lane-" + arm.seat}>
                {cells.map((c) => (
                  <Polygon
                    key={c.key}
                    points={cellQuad(c)}
                    fill={color}
                    stroke="#FFFFFF"
                    strokeOpacity={0.78}
                    strokeWidth={0.4}
                  />
                ))}
              </React.Fragment>
            );
          })}

        {/* start squares */}
        {board.cells
          .filter((c) => c.kind === "start" && c.seat < board.n)
          .map((c) =>
            classic && c.grid ? (
              <Rect
                key={"start-" + c.index}
                x={c.grid.x}
                y={c.grid.y}
                width={1}
                height={1}
                fill={colorFor(c.seat)}
              />
            ) : (
              <Polygon
                key={"start-" + c.index}
                points={cellQuad(c)}
                fill={colorFor(c.seat)}
              />
            ),
          )}

        {/* grid lines */}
        {board.cells
          .filter((c) => c.kind !== "home")
          .map((c) =>
            classic && c.grid ? (
              <Rect
                key={"grid-" + c.index}
                x={c.grid.x}
                y={c.grid.y}
                width={1}
                height={1}
                fill="none"
                stroke={GRID_LINE}
                strokeWidth={0.035}
              />
            ) : (
              <Polygon
                key={"grid-" + c.index}
                points={cellQuad(c)}
                fill="none"
                stroke={GRID_LINE}
                strokeWidth={0.3}
              />
            ),
          )}

        {/* safe-square stars */}
        {board.cells
          .filter((c) => c.safe && c.kind === "track")
          .map((c) => (
            <Polygon
              key={"star-" + c.index}
              points={starPoints(c.pos.x, c.pos.y, classic ? 0.34 : 1.65)}
              fill="none"
              stroke="#485362"
              strokeWidth={classic ? 0.055 : 0.22}
              strokeLinejoin="round"
            />
          ))}

        {/* entry arrows on the arm end cells */}
        {board.arms
          .filter((arm) => arm.seat < board.n)
          .map((arm) => {
            const entryIndex =
              (board.starts[arm.seat] + board.trackLength - 1) %
              board.trackLength;
            const cell = board.cells.find(
              (c) => c.kind !== "home" && c.index === entryIndex,
            );
            const lane = arm.homeCells[0];
            if (!cell || !lane) return null;
            return (
              <Path
                key={"arrow-" + arm.seat}
                d={arrowPath(cell.pos, lane.pos, classic ? 0.26 : 1.9)}
                fill="none"
                stroke="#0A1F57"
                strokeWidth={classic ? 0.1 : 0.9}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}

        {/* centre */}
        {board.center.kind === "quarters" ? (
          <React.Fragment>
            {board.center.triangles.map((tri) => (
              <Polygon
                key={"tri-" + tri.seat}
                points={tri.points.map((p) => `${p.x},${p.y}`).join(" ")}
                fill={colorFor(tri.seat)}
                stroke="#687381"
                strokeWidth={0.06}
              />
            ))}
            <Circle
              cx={board.center.cx}
              cy={board.center.cy}
              r={0.26}
              fill="#E7C86A"
              stroke="#9A7B2F"
              strokeWidth={0.045}
            />
            <Circle
              cx={board.center.cx}
              cy={board.center.cy}
              r={0.13}
              fill="#FFF6D8"
            />
          </React.Fragment>
        ) : (
          <React.Fragment>
            <Circle
              cx={board.center.cx}
              cy={board.center.cy}
              r={board.center.radius}
              fill="#0A1F57"
              stroke={GOLD}
              strokeWidth={1.2}
            />
            {diceValue ? (
              <React.Fragment>
                <Rect
                  x={board.center.cx - 5}
                  y={board.center.cy - 5}
                  width={10}
                  height={10}
                  rx={1.8}
                  fill="#FFFFFF"
                />
                {(
                  {
                    1: [[0, 0]],
                    2: [
                      [-2, -2],
                      [2, 2],
                    ],
                    3: [
                      [-2.4, -2.4],
                      [0, 0],
                      [2.4, 2.4],
                    ],
                    4: [
                      [-2.2, -2.2],
                      [2.2, -2.2],
                      [-2.2, 2.2],
                      [2.2, 2.2],
                    ],
                    5: [
                      [-2.4, -2.4],
                      [2.4, -2.4],
                      [0, 0],
                      [-2.4, 2.4],
                      [2.4, 2.4],
                    ],
                    6: [
                      [-2.4, -2.6],
                      [2.4, -2.6],
                      [-2.4, 0],
                      [2.4, 0],
                      [-2.4, 2.6],
                      [2.4, 2.6],
                    ],
                  } as Record<number, number[][]>
                )[diceValue]?.map(([dx, dy], i) => (
                  <Circle
                    key={"pip-" + i}
                    cx={board.center.cx + dx}
                    cy={board.center.cy + dy}
                    r={1.05}
                    fill="#173F9E"
                  />
                ))}
              </React.Fragment>
            ) : null}
          </React.Fragment>
        )}

        {/* active player's own yard border flashes in their seat colour */}
        {board.yards
          .filter((yard) => yard.seat === activeSeat && yard.seat < board.n)
          .map((yard) => {
            if (yard.grid) {
              const g = yard.grid;
              return (
                <Rect
                  key={`active-yard-${yard.seat}`}
                  x={g.x + 0.06}
                  y={g.y + 0.06}
                  width={g.w - 0.12}
                  height={g.h - 0.12}
                  fill="none"
                  stroke={colorFor(yard.seat)}
                  strokeWidth={0.14}
                  opacity={yardPulse ? 1 : 0.28}
                  strokeLinejoin="round"
                />
              );
            }
            if (!yard.points) return null;
            return (
              <Polygon
                key={`active-yard-${yard.seat}`}
                points={yard.points
                  .map((point) => `${point.x.toFixed(2)},${point.y.toFixed(2)}`)
                  .join(" ")}
                fill="none"
                stroke={colorFor(yard.seat)}
                strokeWidth={0.75}
                opacity={yardPulse ? 1 : 0.28}
                strokeLinejoin="round"
              />
            );
          })}
      </Svg>

      <StepCellWaves highlight={stepHighlight} size={cellPx} />

      {/* empty yard slot rings: one per slot, always drawn under the tokens */}
      {board.slots
        .filter((slot) => slot.seat < board.n)
        .map((slot) => (
          <SlotRing
            key={"slot-" + slot.seat + "-" + slot.index}
            cx={slot.pos.x * px}
            cy={slot.pos.y * px}
            cell={cellPx}
          />
        ))}

      {/* seat names live on the board: yard edge (4p) or the yard name tab (5p/6p) */}
      {board.yards
        .filter((yard) => yard.seat < board.n)
        .map((yard) => {
          const insideYard = !!yard.grid;
          const cx = insideYard
            ? (yard.grid!.x + yard.grid!.w / 2) * px
            : yard.nameAt.x * px;
          const cy = insideYard ? yard.nameAt.y * px : yard.nameAt.y * px;
          const label = names[yard.seat] ?? `P${yard.seat + 1}`;
          if (!label) return null;
          if (!insideYard) {
            return (
              <View
                key={"name-" + yard.seat}
                pointerEvents="none"
                style={[
                  styles.tab,
                  {
                    left: yard.tab.x * px,
                    top: yard.tab.y * px,
                    width: yard.tab.w * px,
                    height: yard.tab.h * px,
                    borderRadius: 3 * px,
                  },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[styles.tabText, { fontSize: 4.4 * px }]}
                >
                  {label}
                </Text>
              </View>
            );
          }
          /* Top yards read along their vertical outer edge so the pins never
             cover the name; bottom yards sit on the bottom edge. */
          const topYard = yard.seat === 0 || yard.seat === 1;
          if (topYard && yard.grid) {
            const edgeX =
              yard.seat === 0
                ? yard.grid.x + 0.5
                : yard.grid.x + yard.grid.w - 0.5;
            const midY = yard.grid.y + yard.grid.h / 2;
            const w = 5.2 * cellPx;
            const h = 1 * cellPx;
            return (
              <View
                key={"name-" + yard.seat}
                pointerEvents="none"
                style={{
                  position: "absolute",
                  left: edgeX * px - w / 2,
                  top: midY * px - h / 2,
                  width: w,
                  height: h,
                  alignItems: "center",
                  justifyContent: "center",
                  transform: [{ rotate: yard.seat === 0 ? "-90deg" : "90deg" }],
                }}
              >
                <Text
                  numberOfLines={1}
                  style={[styles.yardName, { fontSize: 0.66 * cellPx }]}
                >
                  {label}
                </Text>
              </View>
            );
          }
          return (
            <Text
              key={"name-" + yard.seat}
              pointerEvents="none"
              numberOfLines={1}
              style={[
                styles.yardName,
                {
                  left: cx - 3.2 * cellPx,
                  top: cy - 0.42 * cellPx,
                  width: 6.4 * cellPx,
                  fontSize: 0.66 * cellPx,
                },
              ]}
            >
              {label}
            </Text>
          );
        })}

      {/* tokens */}
      {showTokens && (
        <TokenLayer
          board={board}
          size={size}
          seatColors={seatColors}
          tokens={tokens}
          legalIds={legalIds}
          selectedId={selectedId}
          totalDistance={totalDistance}
          onTokenPress={onTokenPress}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: "center", justifyContent: "center" },
  /* Absolute children of a centred flex parent keep a centred static position;
     pin them to the parent origin so the translate is board-relative. */
  tokenWrap: { position: "absolute", left: 0, top: 0 },
  yardName: {
    position: "absolute",
    textAlign: "center",
    color: "#FFFFFF",
    fontWeight: "800",
    textShadowColor: "rgba(0,0,0,0.75)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  tab: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(10,31,87,0.92)",
    borderWidth: 1,
    borderColor: "#FFFFFF",
  },
  tabText: {
    color: "#FFFFFF",
    fontWeight: "800",
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },
  badge: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0A1F57",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  badgeText: { color: "#FFFFFF", fontWeight: "800" },
});
