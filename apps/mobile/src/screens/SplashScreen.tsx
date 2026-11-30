import React, { useState, useEffect } from "react";
import { View, Text, ActivityIndicator, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path, Circle, Rect, G } from "react-native-svg";
import { useAuth } from "../auth/AuthContext";
import { colors, spacing, typography } from "../theme";

export function SplashScreen(): React.ReactNode {
  const { initializing, user } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || initializing) {
    return (
      <View style={styles.root}>
        <LinearGradient
          colors={["#2A62D6", "#123C9C", "#0A2159"]}
          start={{ x: 0.25, y: 0.05 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
          <Path d="M0 0h100v100H0z" fill="rgba(255,255,255,0.03)" />
        </Svg>
        <View style={styles.content}>
          <View style={styles.pawns}>
            {["#E53946", "#22A858", "#FFD21F", "#2BA3F5"].map((c, i) => (
              <Svg key={i} width={30} height={38} viewBox="0 0 28 34">
                <Path
                  d="M14 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM8 16h12l4 16H4z"
                  fill={c}
                  stroke="#fff"
                  strokeWidth={2}
                />
              </Svg>
            ))}
          </View>
          <Text style={styles.logo}>LUDOSOO</Text>
          <ActivityIndicator size="large" color={colors.gold} />
        </View>
      </View>
    );
  }

  // After auth resolves, let App.tsx handle routing
  return null;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[4],
  },
  pawns: {
    flexDirection: "row",
    gap: 8,
    height: 38,
    justifyContent: "center",
  },
  logo: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 56,
    lineHeight: 60,
    color: colors.goldLight,
    textShadowColor: "#7A4A00",
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 0,
  },
});
