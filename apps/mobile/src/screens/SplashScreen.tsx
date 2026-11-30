import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import { useAuth } from "../auth/AuthContext";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const PAWN_PATH = "M14 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM8 16h12l4 16H4z";

export function SplashScreen(): React.ReactNode {
  const { initializing } = useAuth();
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
        <View style={styles.pawnRow}>
          {["#E53946", "#22A858", "#FFD21F", "#2BA3F5"].map((c, i) => (
            <Svg key={i} width={30} height={38} viewBox="0 0 28 34">
              <Path d={PAWN_PATH} fill={c} stroke="#fff" strokeWidth={2} />
            </Svg>
          ))}
        </View>
        <Text style={styles.logo}>LUDOSOO</Text>
        <View style={styles.progressWrap}>
          <View style={styles.progressTrack}>
            <View style={styles.progressFill} />
          </View>
        </View>
        <Text style={styles.loading}>Loading...</Text>
        <Text style={styles.version}>v1.0.0</Text>
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  pawnRow: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 300,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    position: "absolute",
    left: 24,
    right: 24,
    top: 420,
    textAlign: "center",
    fontFamily: "LilitaOne_400Regular",
    fontSize: 64,
    lineHeight: 64,
    color: "#FFD34D",
    textShadowColor: "#7A4A00",
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 0,
  },
  progressWrap: {
    position: "absolute",
    left: SCREEN_WIDTH * 0.244,
    right: SCREEN_WIDTH * 0.244,
    top: 470,
    height: 14,
  },
  progressTrack: {
    flex: 1,
    borderRadius: 7,
    backgroundColor: "#0A1F57",
    borderWidth: 2,
    borderColor: "#F5B82E",
    overflow: "hidden",
  },
  progressFill: {
    width: "62%",
    height: "100%",
    backgroundColor: "#F5B82E",
    borderRadius: 5,
  },
  loading: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 580,
    textAlign: "center",
    fontSize: 13,
    fontWeight: "800",
    color: "#DCE8FF",
  },
  version: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 24,
    textAlign: "center",
    fontSize: 12,
    fontWeight: "800",
    color: "#B9CBF5",
  },
});
