import React, { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { DEFAULT_SEAT_COLORS, LudoBoardPlate } from "./LudoBoardPlate";
import { Token } from "./Token";
import { pointForToken } from "../../game/geometry";

export type BoardToken = {
  id: string;
  seat: number;
  progress: number;
  slot: number;
  stepDuration?: number;
};

export type GameBoardProps = {
  size: number;
  seatColors?: readonly string[];
  tokens: readonly BoardToken[];
  legalIds?: ReadonlySet<string>;
  selectedId?: string | null;
  onTokenPress?: (id: string) => void;
  currentSeat: number;
};

function darken(hex: string, amount = 70): string {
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

export function GameBoard({
  size,
  seatColors = DEFAULT_SEAT_COLORS,
  tokens,
  legalIds,
  selectedId,
  onTokenPress,
  currentSeat,
}: GameBoardProps): React.ReactElement {
  const cell = size / 15;

  const placed = useMemo(() => {
    const groups = new Map<string, BoardToken[]>();
    const points = new Map<string, { x: number; y: number }>();
    for (const t of tokens) {
      const p = pointForToken(t.seat, t.progress, t.slot);
      points.set(t.id, p);
      const key =
        t.progress < 0
          ? `slot-${t.id}`
          : `${Math.round(p.x * 100)}-${Math.round(p.y * 100)}`;
      const arr = groups.get(key);
      if (arr) arr.push(t);
      else groups.set(key, [t]);
    }
    return tokens.map((t) => {
      const key =
        t.progress < 0
          ? `slot-${t.id}`
          : (() => {
              const p = points.get(t.id)!;
              return `${Math.round(p.x * 100)}-${Math.round(p.y * 100)}`;
            })();
      const group = groups.get(key) ?? [t];
      const index = group.findIndex((g) => g.id === t.id);
      const point = points.get(t.id)!;
      return {
        token: t,
        x: point.x * cell,
        y: point.y * cell,
        stackIndex: index,
        stackCount: group.length,
      };
    });
  }, [tokens, cell]);

  return (
    <View style={styles.wrap}>
      <View
        style={[
          styles.boardShadow,
          {
            width: size,
            height: size,
            borderRadius: size * 0.045,
            shadowRadius: size * 0.03,
          },
        ]}
      />
      <View style={{ width: size, height: size }}>
        <LudoBoardPlate size={size} seatColors={seatColors} />
        <View style={[StyleSheet.absoluteFill, { padding: 0 }]}>
          {placed.map(({ token: t, x, y, stackIndex, stackCount }) => {
            const color = seatColors[t.seat] ?? DEFAULT_SEAT_COLORS[t.seat];
            const isLegal = legalIds?.has(t.id) ?? false;
            return (
              <Token
                key={t.id}
                cell={cell}
                color={color}
                darkColor={darken(color, 72)}
                x={x}
                y={y}
                legal={isLegal}
                selected={selectedId === t.id}
                dimmed={Boolean(legalIds && legalIds.size > 0 && !isLegal)}
                raised={t.seat === currentSeat}
                stackIndex={stackIndex}
                stackCount={stackCount}
                stepDuration={t.stepDuration}
                onPress={isLegal ? () => onTokenPress?.(t.id) : undefined}
                testID={`token-${t.id}`}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  boardShadow: {
    position: "absolute",
    backgroundColor: "transparent",
    shadowColor: "#000000",
    shadowOpacity: 0.55,
    shadowOffset: { width: 0, height: 10 },
    elevation: 14,
  },
});
