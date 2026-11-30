/**
 * LudoBoardPlate — premium 15x15 Ludo board rendered with plain React Native
 * views (no SVG). Pure rendering: it reads the shared geometry from
 * `src/game/geometry.ts` and never decides rules.
 */
import React, { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  BASE_ORIGINS,
  BASE_SIZE,
  CENTER,
  HOME_LANES,
  SAFE_INDICES,
  TRACK,
  TRACK_STARTS,
  baseSlots,
  type Cell,
} from "../../game/geometry";

export const DEFAULT_SEAT_COLORS = ["#ED171F", "#079D49", "#FFD817", "#239FE5"];

const CELL_FILL = "#FBFCFE";
const CELL_EDGE = "#B9C6DA";
const PLATE_FILL = "#E7EDF7";

export type LudoBoardPlateProps = {
  size: number;
  seatColors?: readonly string[];
};

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((cReleased) => cReleased + cReleased)
          .join("")
      : clean;
  const num = parseInt(full, 16);
  return { r: (num >> 16) & 0xff, g: (num >> 8) & 0xff, b: num & 0xff };
}

function mix(hex: string, target: string, amount: number): string {
  const a = hexToRgb(hex);
  const b = hexToRgb(target);
  const r = Math.round(a.r + (b.r - a.r) * amount);
  const g = Math.round(a.g + (b.g - a.g) * amount);
  const bl = Math.round(a.b + (b.b - a.b) * amount);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

/** Four-point sparkle drawn from two rotated squares (no font dependency). */
function Sparkle({
  size,
  color,
}: {
  size: number;
  color: string;
}): React.ReactElement {
  const side = size * 0.34;
  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View
        style={{
          position: "absolute",
          width: side,
          height: side,
          borderRadius: side * 0.12,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          position: "absolute",
          width: side,
          height: side,
          borderRadius: side * 0.12,
          backgroundColor: color,
          transform: [{ rotate: "45deg" }],
        }}
      />
    </View>
  );
}

export function LudoBoardPlate({
  size,
  seatColors = DEFAULT_SEAT_COLORS,
}: LudoBoardPlateProps): React.ReactElement {
  const cell = size / 15;
  const frame = Math.max(3, cell * 0.16);
  const radius = size * 0.045;
  const colors = useMemo(
    () =>
      DEFAULT_SEAT_COLORS.map((fallback, seat) => seatColors[seat] ?? fallback),
    [seatColors],
  );

  const at = (c: Cell, span = 1) => ({
    position: "absolute" as const,
    left: c.x * cell,
    top: c.y * cell,
    width: cell * span,
    height: cell * span,
  });

  const startSeatOf = (index: number): number =>
    TRACK_STARTS.indexOf(index as 0 | 13 | 26 | 39);

  const centerSize = CENTER.size * cell;
  const centerLeft = CENTER.x * cell;
  const centerTop = CENTER.y * cell;

  return (
    <View
      style={[
        styles.plateWrap,
        { width: size, height: size, borderRadius: radius },
      ]}
    >
      <LinearGradient
        colors={["#3A4E77", "#1B2742", "#111A2E"]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
      />
      <View
        style={[
          styles.inner,
          {
            margin: frame,
            borderRadius: radius * 0.8,
            backgroundColor: PLATE_FILL,
          },
        ]}
      >
        {/* Four home territories */}
        {BASE_ORIGINS.map((origin, seat) => {
          const color = colors[seat];
          const base = BASE_SIZE * cell;
          const innerInset = cell * 0.5;
          const slots = baseSlots(seat);
          return (
            <View
              key={`base-${seat}`}
              style={[
                at(origin, BASE_SIZE),
                {
                  borderRadius: cell * 0.5,
                  backgroundColor: color,
                  borderWidth: Math.max(1.5, cell * 0.09),
                  borderColor: mix(color, "#000000", 0.32),
                },
              ]}
            >
              <LinearGradient
                colors={[
                  mix(color, "#FFFFFF", 0.22),
                  color,
                  mix(color, "#000000", 0.18),
                ]}
                start={{ x: 0, y: 0 }}
                end={{ x: 0.6, y: 1 }}
                style={[StyleSheet.absoluteFill, { borderRadius: cell * 0.42 }]}
              />
              <View
                style={{
                  position: "absolute",
                  left: innerInset,
                  top: innerInset,
                  width: base - innerInset * 2,
                  height: base - innerInset * 2,
                  borderRadius: cell * 0.34,
                  backgroundColor: "#F4F7FC",
                  borderWidth: Math.max(1, cell * 0.05),
                  borderColor: mix(color, "#FFFFFF", 0.35),
                }}
              >
                {slots.map((slot, i) => {
                  const wr = cell * 0.62;
                  return (
                    <View
                      key={`slot-${seat}-${i}`}
                      style={{
                        position: "absolute",
                        left: (slot.x - origin.x) * cell - wr / 2,
                        top: (slot.y - origin.y) * cell - wr / 2,
                        width: wr,
                        height: wr,
                        borderRadius: wr / 2,
                        borderWidth: Math.max(1, cell * 0.08),
                        borderColor: mix(color, "#FFFFFF", 0.18),
                        backgroundColor: mix(color, "#FFFFFF", 0.86),
                      }}
                    />
                  );
                })}
              </View>
            </View>
          );
        })}

        {/* Shared track */}
        {TRACK.map((c, index) => {
          const seat = startSeatOf(index);
          const isStart = seat >= 0;
          const isSafe = SAFE_INDICES.has(index);
          const fill = isStart ? colors[seat] : CELL_FILL;
          return (
            <View
              key={`track-${index}`}
              style={[
                at(c),
                {
                  backgroundColor: fill,
                  borderWidth: Math.max(0.6, cell * 0.045),
                  borderColor: isStart
                    ? mix(colors[seat], "#000000", 0.3)
                    : CELL_EDGE,
                  alignItems: "center",
                  justifyContent: "center",
                },
              ]}
            >
              {isSafe && !isStart ? (
                <Sparkle size={cell * 0.62} color="#9AAAC2" />
              ) : null}
              {isStart ? (
                <View
                  style={{
                    width: cell * 0.52,
                    height: cell * 0.52,
                    borderRadius: cell * 0.26,
                    backgroundColor: mix(colors[seat], "#FFFFFF", 0.55),
                    opacity: 0.9,
                  }}
                />
              ) : null}
            </View>
          );
        })}

        {/* Home lanes */}
        {HOME_LANES.map((lane, seat) =>
          lane.map((c, i) => (
            <View
              key={`lane-${seat}-${i}`}
              style={[
                at(c),
                {
                  backgroundColor: colors[seat],
                  borderWidth: Math.max(0.6, cell * 0.045),
                  borderColor: mix(colors[seat], "#000000", 0.22),
                  opacity: 0.92,
                },
              ]}
            >
              {i === lane.length - 1 ? (
                <View
                  style={{
                    flex: 1,
                    margin: cell * 0.22,
                    borderRadius: cell * 0.18,
                    backgroundColor: mix(colors[seat], "#FFFFFF", 0.45),
                  }}
                />
              ) : null}
            </View>
          )),
        )}

        {/* Centre home: four colour quadrants meeting at a gold hub */}
        <View
          style={{
            position: "absolute",
            left: centerLeft,
            top: centerTop,
            width: centerSize,
            height: centerSize,
            backgroundColor: "#FFFFFF",
            borderWidth: Math.max(1, cell * 0.06),
            borderColor: CELL_EDGE,
            overflow: "hidden",
          }}
        >
          {[0, 1, 2, 3].map((seat) => {
            const quarter = centerSize / 2;
            const upper = seat === 0 || seat === 1;
            const leftSide = seat === 0 || seat === 3;
            return (
              <View
                key={`center-${seat}`}
                style={{
                  position: "absolute",
                  left: leftSide ? 0 : quarter,
                  top: upper ? 0 : quarter,
                  width: quarter,
                  height: quarter,
                  backgroundColor: colors[seat],
                }}
              >
                <LinearGradient
                  colors={[
                    mix(colors[seat], "#000000", 0.0),
                    mix(colors[seat], "#000000", 0.22),
                  ]}
                  start={{ x: upper ? 0 : 1, y: leftSide ? 0 : 1 }}
                  end={{ x: upper ? 1 : 0, y: leftSide ? 1 : 0 }}
                  style={StyleSheet.absoluteFill}
                />
              </View>
            );
          })}
          <View
            style={{
              position: "absolute",
              left: centerSize / 2 - cell * 0.62,
              top: centerSize / 2 - cell * 0.62,
              width: cell * 1.24,
              height: cell * 1.24,
              borderRadius: cell * 0.62,
              backgroundColor: "#FFFFFF",
              borderWidth: Math.max(1.5, cell * 0.1),
              borderColor: "#D8B24A",
              alignItems: "center",
              justifyContent: "center",
              shadowColor: "#000000",
              shadowOpacity: 0.35,
              shadowRadius: 4,
              shadowOffset: { width: 0, height: 2 },
              elevation: 3,
            }}
          >
            <View
              style={{
                width: cell * 0.5,
                height: cell * 0.5,
                borderRadius: cell * 0.25,
                backgroundColor: "#E9C466",
              }}
            />
          </View>
        </View>

        {/* Specular sheen across the plate */}
        <LinearGradient
          pointerEvents="none"
          colors={[
            "rgba(255,255,255,0.30)",
            "rgba(255,255,255,0.04)",
            "rgba(255,255,255,0.00)",
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.8, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: radius * 0.8 }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  plateWrap: {
    overflow: "hidden",
    backgroundColor: "#101A2C",
  },
  inner: {
    flex: 1,
    overflow: "hidden",
  },
});
