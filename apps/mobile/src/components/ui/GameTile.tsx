import React from "react";
import { TouchableOpacity, Text, View, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, spacing, radii, typography } from "../../theme";
import * as Haptics from "expo-haptics";

type Props = {
  label: string;
  icon: React.ReactNode;
  onPress?: () => void;
  locked?: boolean;
  badge?: string;
  style?: object;
  wide?: boolean;
};

export function GameTile({
  label,
  icon,
  onPress,
  locked = false,
  badge,
  style,
  wide = false,
}: Props) {
  const outerColors: [string, string] = locked
    ? ["#B9A25A", "#B9A25A"]
    : ["#F5B82E", "#F5B82E"];
  const innerColors: [string, string] = locked
    ? ["#52618A", "#2F3C61"]
    : ["#2F6BEA", "#173F9E"];

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.();
      }}
      style={[wide ? styles.wrapWide : styles.wrap, style]}
    >
      <LinearGradient colors={outerColors} style={styles.outer}>
        <LinearGradient colors={innerColors} style={styles.inner}>
          <View style={styles.iconWrap}>{icon}</View>
          <Text style={styles.label}>{label.toUpperCase()}</Text>
          {badge ? (
            <View style={styles.soonBadge}>
              <Text style={styles.soonText}>{badge}</Text>
            </View>
          ) : null}
        </LinearGradient>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrap: { width: "48%", aspectRatio: 1, margin: 4 },
  wrapWide: { width: "100%", height: 76, marginVertical: 4 },
  outer: {
    flex: 1,
    borderRadius: 16,
    padding: 3,
    borderWidth: 3,
    borderColor: "#F5B82E",
  },
  inner: {
    flex: 1,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    position: "relative",
  },
  iconWrap: {
    width: 26,
    height: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 19,
    color: "#fff",
    textShadowColor: "rgba(0,0,0,0.4)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 0,
  },
  soonBadge: {
    position: "absolute",
    top: -11,
    right: -6,
    backgroundColor: "#0A1F57",
    borderWidth: 2,
    borderColor: "#F5B82E",
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 1,
  },
  soonText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#fff",
  },
});
