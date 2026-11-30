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
};

export function GameTile({
  label,
  icon,
  onPress,
  locked = false,
  badge,
  style,
}: Props) {
  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.();
      }}
      style={[styles.wrap, style]}
    >
      <LinearGradient
        colors={["#FFD23F", "#E6B800"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.outer}
      >
        <LinearGradient
          colors={["#2A3A5E", "#1A2233"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={styles.inner}
        >
          <View style={styles.iconWrap}>{icon}</View>
          <Text style={styles.label}>{label}</Text>
          {locked && (
            <View style={styles.lockedOverlay}>
              <Text style={styles.lockedText}>🔒</Text>
              {badge ? <Text style={styles.badge}>{badge}</Text> : null}
            </View>
          )}
          {badge && !locked && <Text style={styles.badge}>{badge}</Text>}
        </LinearGradient>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrap: { width: "48%", aspectRatio: 1, margin: 4 },
  outer: { flex: 1, borderRadius: radii.lg, padding: 3 },
  inner: {
    flex: 1,
    borderRadius: radii.lg - 2,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
  },
  iconWrap: {
    width: 60,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    ...typography.button,
    color: colors.text.primary,
    fontSize: 14,
    textShadowColor: "rgba(0,0,0,0.6)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 2,
  },
  lockedOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.lg - 2,
    gap: 4,
  },
  lockedText: { fontSize: 24 },
  badge: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.accent,
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.sm,
  },
});
