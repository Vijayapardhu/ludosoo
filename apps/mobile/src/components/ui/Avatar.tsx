import React from "react";
import { View, Text, StyleSheet, Image } from "react-native";
import { colors, spacing, radii } from "../../theme";

const AVATARS = [
  "😀",
  "😎",
  "🤠",
  "🥸",
  "🤖",
  "👽",
  "🦊",
  "🐯",
  "🦁",
  "🐼",
  "🐨",
  "🐸",
  "🐙",
  "🦄",
  "🐲",
  "🦅",
];

type Props = { index?: number; size?: number; frame?: boolean; name?: string };

export function Avatar({ index = 0, size = 48, frame = true }: Props) {
  const emoji = AVATARS[index % AVATARS.length];
  return (
    <View
      style={[
        styles.base,
        { width: size, height: size, borderRadius: size / 2 },
        frame && styles.frame,
      ]}
    >
      <Text style={{ fontSize: size * 0.55 }}>{emoji}</Text>
    </View>
  );
}

export const AVATAR_COUNT = AVATARS.length;

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.bg.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  frame: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
});
