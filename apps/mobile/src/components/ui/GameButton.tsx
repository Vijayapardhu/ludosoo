import React from "react";
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  View,
} from "react-native";
import { colors, spacing, radii, typography, shadows } from "../../theme";
import * as Haptics from "expo-haptics";

type Variant = "primary" | "secondary" | "danger" | "ghost";

type Props = {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  size?: "sm" | "md" | "lg";
};

export function GameButton({
  title,
  onPress,
  variant = "primary",
  loading = false,
  disabled = false,
  icon,
  size = "md",
}: Props) {
  const isDisabled = disabled || loading;
  const heights = { sm: 40, md: 52, lg: 60 };
  const bg =
    variant === "primary"
      ? colors.primary
      : variant === "secondary"
        ? colors.bg.surface
        : variant === "danger"
          ? colors.error
          : "transparent";
  const textColor = variant === "ghost" ? colors.primary : colors.text.primary;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      disabled={isDisabled}
      onPress={() => {
        if (isDisabled) return;
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.();
      }}
      style={[
        styles.base,
        {
          height: heights[size],
          backgroundColor: bg,
          opacity: isDisabled ? 0.5 : 1,
        },
        variant === "primary" && shadows.md,
        variant === "ghost" && {
          borderWidth: 1,
          borderColor: colors.border.default,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <View style={styles.row}>
          {icon}
          <Text
            style={[
              typography.button,
              { color: textColor, marginLeft: icon ? 8 : 0 },
            ]}
          >
            {title}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.lg,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing[5],
  },
  row: { flexDirection: "row", alignItems: "center" },
});
