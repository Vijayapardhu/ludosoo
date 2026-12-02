import React from "react";
import { View, TextInput, TextInputProps } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { palette } from "../../theme";

type Props = TextInputProps & {
  /** Design scale (artboard units -> dp). */
  scale?: number;
  invalid?: boolean;
  rightSlot?: React.ReactNode;
  /** Style for the pill container (e.g. `flex: 1` inside a row). */
  containerStyle?: StyleProp<ViewStyle>;
};

/**
 * Styled text field matching the design reference (`.f`): light pill,
 * gold border, Lilita/Nunito-800 body text.
 */
export function GameInput({
  scale = 1,
  invalid = false,
  rightSlot,
  containerStyle,
  style,
  placeholderTextColor,
  ...rest
}: Props) {
  const S = (n: number) => n * scale;
  return (
    <View
      style={[
        {
          height: S(48),
          borderRadius: S(12),
          backgroundColor: "#F4F7FF",
          borderWidth: S(3),
          borderColor: invalid ? palette.dangerBorder : palette.gold,
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: S(12),
          gap: S(10),
        },
        containerStyle,
      ]}
    >
      <TextInput
        {...rest}
        placeholderTextColor={placeholderTextColor ?? palette.textInverse}
        style={[
          {
            flex: 1,
            color: palette.textInverse,
            fontFamily: "Nunito_800ExtraBold",
            fontSize: S(15),
            padding: 0,
          },
          style,
        ]}
      />
      {rightSlot}
    </View>
  );
}
