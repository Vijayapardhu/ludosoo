import React from "react";
import { ActivityIndicator, View, StyleSheet, Text } from "react-native";
import { colors, spacing } from "../../theme";

type Props = { label?: string; size?: "small" | "large" };

export function Loader({ label, size = "large" }: Props) {
  return (
    <View style={styles.wrap}>
      <ActivityIndicator size={size} color={colors.primary} />
      {label ? <Text style={styles.label}>{label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
    padding: spacing[4],
    gap: spacing[2],
  },
  label: { color: colors.text.secondary, fontSize: 13 },
});
