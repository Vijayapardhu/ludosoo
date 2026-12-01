import React, { useMemo } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

type Props = { children?: React.ReactNode };

const TILE = 72;

/** Low-opacity rotated checker, built once per viewport size. */
function useChecker(width: number, height: number) {
  return useMemo(() => {
    const span = Math.ceil(Math.hypot(width, height) / TILE) + 2;
    const items: { key: string; left: number; top: number }[] = [];
    for (let r = 0; r < span; r++) {
      for (let c = 0; c < span; c++) {
        if ((r + c) % 2 !== 0) continue;
        items.push({ key: `${r}-${c}`, left: c * TILE, top: r * TILE });
      }
    }
    return { items, side: span * TILE };
  }, [width, height]);
}

/**
 * Layered game background: deep navy gradient, rotated checker, faint Ludo
 * motifs, soft atmospheric lighting and an edge vignette. All layers are
 * Views/gradients — no SVG dependency — so they render on every RN build.
 */
export function GameBackground({ children }: Props): React.ReactElement {
  const { width, height } = useWindowDimensions();
  const checker = useChecker(width, height);

  return (
    <View style={styles.root}>
      {/* base */}
      <LinearGradient
        colors={["#24509B", "#173C7C", "#0E2C62", "#0A2450"]}
        locations={[0, 0.34, 0.72, 1]}
        start={{ x: 0.18, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* diagonal checker */}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: width / 2 - checker.side / 2,
          top: height / 2 - checker.side / 2,
          width: checker.side,
          height: checker.side,
          transform: [{ rotate: "45deg" }],
        }}
      >
        {checker.items.map((t) => (
          <View
            key={t.key}
            style={{
              position: "absolute",
              left: t.left,
              top: t.top,
              width: TILE,
              height: TILE,
              backgroundColor: "rgba(255,255,255,0.022)",
            }}
          />
        ))}
      </View>

      {/* faint Ludo-board motifs */}
      {[0, 1, 2].map((i) => {
        const box = Math.min(width, height) * (0.86 + i * 0.2);
        return (
          <View
            key={`motif-${i}`}
            pointerEvents="none"
            style={{
              position: "absolute",
              left: width / 2 - box / 2,
              top: height / 2 - box / 2,
              width: box,
              height: box,
              borderWidth: 1,
              borderColor: "rgba(173,199,255,0.045)",
              borderRadius: box * 0.04,
              transform: [{ rotate: `${i * 15 - 12}deg` }],
            }}
          />
        );
      })}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: width / 2 - 2,
          top: 0,
          width: 4,
          height: height,
          backgroundColor: "rgba(173,199,255,0.025)",
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: 0,
          top: height / 2 - 2,
          width: width,
          height: 4,
          backgroundColor: "rgba(173,199,255,0.025)",
        }}
      />

      {/* soft light pools */}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: -width * 0.32,
          top: -height * 0.18,
          width: width * 1.1,
          height: height * 0.62,
          borderRadius: width * 0.55,
          backgroundColor: "rgba(47,107,234,0.11)",
          transform: [{ rotate: "-18deg" }],
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          right: -width * 0.38,
          bottom: -height * 0.22,
          width: width * 1.1,
          height: height * 0.6,
          borderRadius: width * 0.55,
          backgroundColor: "rgba(59,117,220,0.1)",
          transform: [{ rotate: "22deg" }],
        }}
      />

      {/* vignette */}
      <LinearGradient
        pointerEvents="none"
        colors={["rgba(2,7,20,0.28)", "rgba(2,7,20,0)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[StyleSheet.absoluteFill, { height: height * 0.22 }]}
      />
      <LinearGradient
        pointerEvents="none"
        colors={["rgba(2,7,20,0)", "rgba(2,7,20,0.22)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[
          StyleSheet.absoluteFill,
          { top: height * 0.78, height: height * 0.22 },
        ]}
      />
      <LinearGradient
        pointerEvents="none"
        colors={["rgba(2,7,20,0.42)", "rgba(2,7,20,0)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[StyleSheet.absoluteFill, { width: width * 0.16 }]}
      />
      <LinearGradient
        pointerEvents="none"
        colors={["rgba(2,7,20,0)", "rgba(2,7,20,0.42)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[
          StyleSheet.absoluteFill,
          { left: width * 0.84, width: width * 0.16 },
        ]}
      />

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0A2450", overflow: "hidden" },
});
