import React from "react";
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  View,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, spacing, radii, typography } from "../../theme";
import * as Haptics from "expo-haptics";

type Variant = "primary" | "secondary" | "danger" | "ghost" | "gold";

type Props = {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  size?: "sm" | "md" | "lg";
  style?: object;
};

export function GameButton({
  title,
  onPress,
  variant = "primary",
  loading = false,
  disabled = false,
  icon,
  size = "md",
  style,
}: Props) {
  const isDisabled = disabled || loading;
  const heights = { sm: 44, md: 56, lg: 64 };
  const h = heights[size];

  const outerColors: [string, string] =
    variant === "gold"
      ? ["#FFD23F", "#E6B800"]
      : variant === "primary"
        ? ["#FF8F66", "#FF6B35"]
        : variant === "danger"
          ? ["#F44336", "#D32F2F"]
          : variant === "secondary"
            ? ["#2A3550", "#1A2233"]
            : ["transparent", "transparent"];

  const innerColors: [string, string] =
    variant === "gold"
      ? ["#FFD23F", "#E6B800"]
      : variant === "primary"
        ? ["#FF6B35", "#D94E1F"]
        : variant === "danger"
          ? ["#E53935", "#C62828"]
          : variant === "secondary"
            ? ["#222C40", "#1A2233"]
            : ["transparent", "transparent"];

  const textColor = variant === "ghost" ? colors.primary : colors.text.primary;

  return (
    <TouchableOpacity
      activeOpacity={1}
      disabled={isDisabled}
      onPress={() => {
        if (isDisabled) return;
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onPress?.();
      }}
      style={[{ height: h, opacity: isDisabled ? 0.5 : 1 }, style]}
    >
      <LinearGradient
        colors={outerColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[styles.outer, { borderRadius: radii.lg }]}
      >
        <LinearGradient
          colors={innerColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={[styles.inner, { borderRadius: radii.lg - 2, height: h - 6 }]}
        >
          {loading ? (
            <ActivityIndicator color={textColor} />
          ) : (
            <View style={styles.row}>
              {icon}
              <Text
                style={[
                  styles.text,
                  { color: textColor, marginLeft: icon ? 8 : 0 },
                ]}
              >
                {title.toUpperCase()}
              </Text>
            </View>
          )}
        </LinearGradient>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  outer: {
    padding: 3,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 6,
      },
      android: { elevation: 6 },
    }),
  },
  inner: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  row: { flexDirection: "row", alignItems: "center" },
  text: {
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: 1,
    textShadowColor: "rgba(0,0,0,0.6)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 2,
  },
});
