import React from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, Pattern, Rect } from "react-native-svg";
import { palette } from "../theme";

type Props = { children: React.ReactNode };

/**
 * Shared full-screen background: blue radial-ish gradient plus the 72px
 * checker overlay from the design reference.
 */
export function GameBackground({ children }: Props) {
  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[palette.bgTop, palette.bgMid, palette.bgBottom]}
        start={{ x: 0.25, y: 0.05 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Svg
        width="100%"
        height="100%"
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <Pattern
            id="ludo-checker"
            x="0"
            y="0"
            width={72}
            height={72}
            patternUnits="userSpaceOnUse"
          >
            <Rect
              x="0"
              y="0"
              width={36}
              height={36}
              fill="rgba(255,255,255,0.05)"
            />
            <Rect
              x="36"
              y="36"
              width={36}
              height={36}
              fill="rgba(255,255,255,0.05)"
            />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#ludo-checker)" />
      </Svg>
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.bgBottom },
  content: { flex: 1 },
});
