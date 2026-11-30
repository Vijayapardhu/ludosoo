import React from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, Pattern, Rect, Circle, Path } from "react-native-svg";
import { colors } from "../theme";

type Props = { children: React.ReactNode };

export function ScreenBackground({ children }: Props) {
  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[colors.bg.deep, colors.bg.base, colors.bg.elevated]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.3, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Svg width="100%" height="100%" style={styles.pattern}>
        <Defs>
          <Pattern
            id="dice"
            x="0"
            y="0"
            width="80"
            height="80"
            patternUnits="userSpaceOnUse"
          >
            <Circle cx="20" cy="20" r="2" fill="rgba(255,255,255,0.04)" />
            <Circle cx="60" cy="60" r="2" fill="rgba(255,255,255,0.04)" />
            <Path
              d="M 40 35 L 45 40 L 40 45 L 35 40 Z"
              fill="rgba(255,107,53,0.06)"
            />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#dice)" />
      </Svg>
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  pattern: { ...StyleSheet.absoluteFill },
  content: { flex: 1 },
});
