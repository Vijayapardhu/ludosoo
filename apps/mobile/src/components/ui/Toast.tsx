import React, { useEffect } from "react";
import { View, Text, StyleSheet, Animated } from "react-native";
import { colors, spacing, radii, shadows } from "../../theme";

type Kind = "info" | "success" | "error" | "warn";

type Props = {
  message: string;
  kind?: Kind;
  visible: boolean;
  onHide?: () => void;
};

const KIND_COLOR: Record<Kind, string> = {
  info: colors.info,
  success: colors.success,
  error: colors.error,
  warn: colors.warn,
};

export function Toast({ message, kind = "info", visible, onHide }: Props) {
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => onHide?.(), 3000);
    return () => clearTimeout(t);
  }, [visible, onHide]);

  if (!visible) return null;
  return (
    <View style={[styles.toast, { borderLeftColor: KIND_COLOR[kind] }]}>
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: "absolute",
    top: 60,
    left: spacing[4],
    right: spacing[4],
    backgroundColor: colors.bg.elevated,
    borderRadius: radii.md,
    padding: spacing[3],
    borderLeftWidth: 4,
    ...shadows.md,
    zIndex: 200,
  },
  text: { color: colors.text.primary, fontSize: 14 },
});
