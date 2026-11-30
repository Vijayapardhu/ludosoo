import React, { useMemo } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

type Props = { children?: React.ReactNode };

/**
 * Deep navy table-top backdrop with a repeating Ludo-board motif, a soft glow
 * behind the board and a vignette at the edges. Plain React Native views only.
 */
export function GameBackground({ children }: Props): React.ReactElement {
  const { width, height } = useWindowDimensions();
  const tile = Math.max(64, Math.round(width / 5));

  const tiles = useMemo(() => {
    const cols = Math.ceil(width / tile) + 1;
    const rows = Math.ceil(height / tile) + 1;
    const items: { key: string; left: number; top: number; light: boolean }[] =
      [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        items.push({
          key: `${r}-${c}`,
          left: c * tile,
          top: r * tile,
          light: (r + c) % 2 === 0,
        });
      }
    }
    return items;
  }, [width, height, tile]);

  const half = tile * 0.5;

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#0B1F45", "#0A1A3C", "#061029"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.4, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* checker motif */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {tiles.map((t) => (
          <View
            key={t.key}
            style={{
              position: "absolute",
              left: t.left,
              top: t.top,
              width: half,
              height: half,
              borderRadius: 12,
              backgroundColor: t.light
                ? "rgba(46,95,184,0.10)"
                : "rgba(76,134,232,0.06)",
            }}
          />
        ))}
      </View>

      {/* board glow */}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: width * 0.5 - width * 0.75,
          top: height * 0.46 - width * 0.75,
          width: width * 1.5,
          height: width * 1.5,
          borderRadius: width * 0.75,
          backgroundColor: "rgba(47,106,217,0.16)",
        }}
      />

      {/* vignette */}
      <LinearGradient
        pointerEvents="none"
        colors={[
          "rgba(0,2,8,0.55)",
          "rgba(0,2,8,0.00)",
          "rgba(0,2,8,0.00)",
          "rgba(0,2,8,0.62)",
        ]}
        locations={[0, 0.22, 0.78, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#081428" },
});
