// src/components/game/Token.tsx
// Pin-style Ludo token (see DESIGN.md 5.9a). Needs: react-native-svg, react-native-reanimated.
import React, { memo, useEffect, useId } from "react";
import { Pressable, StyleSheet, View, ViewStyle } from "react-native";
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from "react-native-svg";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

/** Marching dash ring drawn around a token that can move (black/white, no accent colour). */
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const DASH_ON = 0.16;
const DASH_OFF = 0.12;
const DASH_PERIOD = DASH_ON + DASH_OFF;
/** Fits inside one board square (viewBox unit = one cell) and hugs the token base. */
const DASH_RADIUS = 0.33;
/** Thick ring, not a hairline. */
const DASH_WIDTH = 0.12;

export type SeatColor =
  "red" | "green" | "yellow" | "blue" | "purple" | "orange";
export type TokenState =
  "idle" | "movable" | "selected" | "captured" | "finished";

export const SEAT_HEX: Record<SeatColor, string> = {
  red: "#E53946",
  green: "#22A858",
  yellow: "#FFD21F",
  blue: "#2BA3F5",
  purple: "#9B5DE5",
  orange: "#FF8A1F",
};

const mix = (a: string, b: string, f: number): string => {
  const p = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16);
  const ch = (i: number) =>
    Math.round(p(a, i) + (p(b, i) - p(a, i)) * f)
      .toString(16)
      .padStart(2, "0");
  return `#${ch(1)}${ch(3)}${ch(5)}`;
};
const lighten = (c: string, f: number) => mix(c, "#ffffff", f);
const darken = (c: string, f: number) => mix(c, "#000000", f);

/** Size of the token box for a board cell of `cell` px. The base ring centre is at (baseX, baseY) inside it. */
export const tokenBox = (cell: number) => ({
  width: 1.4 * cell,
  height: 1.85 * cell,
  baseX: 0.7 * cell,
  baseY: 1.55 * cell,
});

/** Absolute style that puts the token's base ring centre on (cx, cy). */
export const tokenPlacement = (
  cx: number,
  cy: number,
  cell: number,
): ViewStyle => {
  const b = tokenBox(cell);
  return { position: "absolute", left: cx - b.baseX, top: cy - b.baseY };
};

/** Empty slot ring drawn under a yard slot (a token that left leaves this ring). */
export const SlotRing = memo(function SlotRing({
  cx,
  cy,
  cell,
}: {
  cx: number;
  cy: number;
  cell: number;
}) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: cx - 0.6 * cell,
        top: cy - 0.26 * cell,
      }}
    >
      <Svg
        width={1.2 * cell}
        height={0.52 * cell}
        viewBox="-0.6 -0.26 1.2 0.52"
      >
        <Ellipse
          rx={0.55}
          ry={0.22}
          fill="#FFFFFF"
          stroke="#D8DEEA"
          strokeWidth={0.05}
        />
      </Svg>
    </View>
  );
});

function Glyph({ color, fill }: { color: SeatColor; fill: string }) {
  switch (color) {
    case "red":
      return <Circle r={0.085} fill={fill} />;
    case "green":
      return <Path d="M0 -0.1 L0.1 0.07 H-0.1 Z" fill={fill} />;
    case "yellow":
      return (
        <Rect x={-0.08} y={-0.08} width={0.16} height={0.16} fill={fill} />
      );
    case "blue":
      return <Path d="M0 -0.11 L0.09 0 L0 0.11 L-0.09 0 Z" fill={fill} />;
    case "purple":
      return (
        <Path
          d="M0 -0.11 L0.03 -0.03 L0.11 -0.03 L0.05 0.02 L0.07 0.1 L0 0.05 L-0.07 0.1 L-0.05 0.02 L-0.11 -0.03 L-0.03 -0.03 Z"
          fill={fill}
        />
      );
    default:
      return (
        <Path
          d="M-0.05 -0.09 H0.05 L0.11 0 L0.05 0.09 H-0.05 L-0.11 0 Z"
          fill={fill}
        />
      );
  }
}

type Props = {
  color: SeatColor;
  cell: number; // board cell size in px
  state?: TokenState;
  count?: number; // stack size (badge shows when > 2)
  onPress?: () => void;
  disabled?: boolean;
  /** Yard slots keep the coloured base; tokens out on the board drop it. */
  showBase?: boolean;
};

const VIEWBOX = "-0.7 -1.55 1.4 1.85";
const PIN =
  "M0 -0.02 C-0.1 -0.3 -0.4 -0.52 -0.4 -0.86 A0.4 0.4 0 0 1 0.4 -0.86 C0.4 -0.52 0.1 -0.3 0 -0.02 Z";

function TokenImpl({
  color,
  cell,
  state = "idle",
  count = 0,
  onPress,
  disabled,
  showBase = true,
}: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const reduce = useReducedMotion();
  const { width, height } = tokenBox(cell);
  const c = SEAT_HEX[color];
  const rim = darken(c, 0.45);
  const movable = state === "movable";
  const selected = state === "selected";
  const lift = selected ? -0.3 * cell : 0;

  const bob = useSharedValue(0);
  const pop = useSharedValue(1);
  useEffect(() => {
    cancelAnimation(bob);
    if (movable && !reduce) {
      const up = withTiming(-0.14 * cell, {
        duration: 400,
        easing: Easing.inOut(Easing.quad),
      });
      const down = withTiming(0, {
        duration: 400,
        easing: Easing.inOut(Easing.quad),
      });
      bob.value = withRepeat(withSequence(up, down), -1, false);
    } else {
      bob.value = withTiming(movable ? -0.12 * cell : 0, { duration: 120 });
    }
  }, [movable, reduce, cell, bob]);

  /* Pop the pin when it becomes selectable so the move list reads instantly. */
  useEffect(() => {
    if (movable && !reduce) {
      pop.value = withSequence(
        withTiming(1.14, { duration: 140, easing: Easing.out(Easing.quad) }),
        withSpring(1, { damping: 9, stiffness: 170 }),
      );
    } else {
      pop.value = withTiming(1, { duration: 120 });
    }
  }, [movable, reduce, pop]);

  const pinStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: bob.value + lift }, { scale: pop.value }],
  }));

  /* Dashed marker: black and white dashes march around the base while a move is offered. */
  const dash = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(dash);
    if (movable && !reduce) {
      dash.value = 0;
      dash.value = withRepeat(
        withTiming(DASH_PERIOD * 3, {
          duration: 1500,
          easing: Easing.linear,
        }),
        -1,
        false,
      );
    }
  }, [movable, reduce, dash]);

  const blackDashProps = useAnimatedProps(() => ({
    strokeDashoffset: -dash.value,
  }));
  const whiteDashProps = useAnimatedProps(() => ({
    strokeDashoffset: -dash.value + DASH_PERIOD / 2,
  }));
  const slop = Math.max(0, (44 - Math.min(width, height)) / 2);
  const label = `${color} token${movable ? ", can move" : ""}${count > 1 ? `, stack of ${count}` : ""}`;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      hitSlop={{ top: slop, bottom: slop, left: slop, right: slop }}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{ width, height, opacity: state === "captured" ? 0.5 : 1 }}
    >
      {/* Layer 1: ring, glow, shadow (stays on the square while the pin bobs) */}
      <Svg
        width={width}
        height={height}
        viewBox={VIEWBOX}
        style={StyleSheet.absoluteFill}
      >
        {movable && (
          <G>
            <Ellipse
              cy={0.04}
              rx={DASH_RADIUS + 0.02}
              ry={(DASH_RADIUS + 0.02) * 0.86}
              fill="#000"
              opacity={0.18}
            />
            <AnimatedCircle
              animatedProps={blackDashProps}
              cx={0}
              cy={0.04}
              r={DASH_RADIUS}
              fill="none"
              stroke="#10131A"
              strokeWidth={DASH_WIDTH}
              strokeLinecap="butt"
              strokeDasharray={`${DASH_ON} ${DASH_OFF}`}
            />
            <AnimatedCircle
              animatedProps={whiteDashProps}
              cx={0}
              cy={0.04}
              r={DASH_RADIUS}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={DASH_WIDTH}
              strokeLinecap="butt"
              strokeDasharray={`${DASH_ON} ${DASH_OFF}`}
            />
          </G>
        )}
        {selected && (
          <Ellipse cy={0.1} rx={0.55} ry={0.24} fill="#000" opacity={0.35} />
        )}
        {showBase && (
          <G>
            <Ellipse cy={0.05} rx={0.5} ry={0.22} fill={darken(c, 0.35)} />
            <Ellipse cy={0.04} rx={0.42} ry={0.17} fill={c} />
            <Ellipse
              cy={0.04}
              rx={0.28}
              ry={0.11}
              fill="none"
              stroke={rim}
              strokeWidth={0.07}
            />
          </G>
        )}
      </Svg>

      {/* Layer 2: the pin (bobs / lifts) */}
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, pinStyle]}
      >
        <Svg width={width} height={height} viewBox={VIEWBOX}>
          <Defs>
            <LinearGradient id={`pn${uid}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" />
              <Stop offset="1" stopColor="#BFC9DE" />
            </LinearGradient>
            <RadialGradient id={`hd${uid}`} cx="0.35" cy="0.3" r="0.8">
              <Stop offset="0" stopColor={lighten(c, 0.6)} />
              <Stop offset="0.45" stopColor={c} />
              <Stop offset="1" stopColor={darken(c, 0.4)} />
            </RadialGradient>
          </Defs>
          {selected && (
            <Ellipse
              cy={-0.04}
              rx={0.6}
              ry={0.28}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={0.07}
            />
          )}
          <Path
            d={PIN}
            fill={`url(#pn${uid})`}
            stroke="#6B7690"
            strokeWidth={0.05}
          />
          <Circle
            cy={-0.86}
            r={0.27}
            fill={`url(#hd${uid})`}
            stroke={rim}
            strokeWidth={0.04}
          />
          <Ellipse
            cx={-0.09}
            cy={-0.95}
            rx={0.09}
            ry={0.06}
            fill="#FFFFFF"
            opacity={0.8}
          />
          <G transform="translate(0 -0.46)">
            <Glyph color={color} fill={darken(c, 0.25)} />
          </G>
        </Svg>
      </Animated.View>

      {/* Layer 3: stack badge (static) */}
      {count > 2 && (
        <Svg
          width={width}
          height={height}
          viewBox={VIEWBOX}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        >
          <Circle
            cx={0.4}
            cy={-1.25}
            r={0.25}
            fill="#0A1F57"
            stroke="#F5B82E"
            strokeWidth={0.06}
          />
          <SvgText
            x={0.4}
            y={-1.15}
            fontSize={0.3}
            fontWeight="800"
            fill="#FFFFFF"
            textAnchor="middle"
          >
            {String(count)}
          </SvgText>
        </Svg>
      )}
    </Pressable>
  );
}

export const Token = memo(TokenImpl);
export default Token;
