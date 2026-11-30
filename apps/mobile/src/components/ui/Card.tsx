import React from "react";
import { View, StyleSheet } from "react-native";
import { colors, spacing, radii, shadows } from "../../theme";

type Props = { children: React.ReactNode; style?: object; glow?: boolean };

export function Card({ children, style, glow }: Props) {
  return (
    <View style={[styles.card, glow && shadows.glow, style]}>{children}</View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card.bg,
    borderRadius: radii.lg,
    padding: spacing[4],
    borderWidth: 1,
    borderColor: colors.card.border,
    ...shadows.sm,
  },
});
