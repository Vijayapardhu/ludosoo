import React, { useRef } from "react";
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  View,
  Animated,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, spacing, radii, typography } from "../../theme";
import * as Haptics from "expo-haptics";

type Variant = "gold" | "blue" | "danger" | "ghost";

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
  variant = "blue",
  loading = false,
  disabled = false,
  icon,
  size = "md",
  style,
}: Props) {
  const isDisabled = disabled || loading;
  const heights = { sm: 44, md: 52, lg: 60 };
  const h = heights[size];
  const scale = useRef(new Animated.Value(1)).current;
  const lip = useRef(new Animated.Value(0)).current;

  const pressIn = () => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 0.97,
        useNativeDriver: true,
        speed: 40,
      }),
      Animated.timing(lip, {
        toValue: 5,
        duration: 80,
        useNativeDriver: false,
      }),
    ]).start();
  };
  const pressOut = () => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 40 }),
      Animated.timing(lip, {
        toValue: 0,
        duration: 80,
        useNativeDriver: false,
      }),
    ]).start();
  };

  const outerColors: [string, string] =
    variant === "gold"
      ? ["#FFD34D", "#F5B82E"]
      : variant === "danger"
        ? ["#FF6B6B", "#D7263D"]
        : variant === "ghost"
          ? ["transparent", "transparent"]
          : ["#5A8FFF", "#2F6BEA"];

  const innerColors: [string, string] =
    variant === "gold"
      ? ["#FFD34D", "#E59A0B"]
      : variant === "danger"
        ? ["#E53946", "#C62828"]
        : variant === "ghost"
          ? ["transparent", "transparent"]
          : ["#2F6BEA", "#173F9E"];

  const textColor = variant === "ghost" ? colors.gold : colors.text.primary;
  const borderColor = variant === "ghost" ? colors.gold : colors.gold;

  return (
    <TouchableOpacity
      activeOpacity={1}
      disabled={isDisabled}
      onPressIn={pressIn}
      onPressOut={pressOut}
      onPress={() => {
        if (isDisabled) return;
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onPress?.();
      }}
      style={[{ opacity: isDisabled ? 0.5 : 1 }, style]}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <LinearGradient
          colors={outerColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={[styles.outer, { borderRadius: radii.md, borderColor }]}
        >
          <LinearGradient
            colors={innerColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={[
              styles.inner,
              { borderRadius: radii.md - 2, height: h - 6 },
            ]}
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
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  outer: {
    padding: 3,
    borderWidth: 3,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.35,
        shadowRadius: 0,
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
    fontSize: 19,
    fontWeight: "400",
    fontFamily: "LilitaOne_400Regular",
    letterSpacing: 0.5,
    textShadowColor: "rgba(0,0,0,0.4)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 0,
  },
});
