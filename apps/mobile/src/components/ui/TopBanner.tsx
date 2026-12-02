import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

export type BannerTone = "info" | "success" | "warn" | "error";

type Props = {
  message: string | null;
  tone?: BannerTone;
  /** Distance from the top of the screen, below the top app bar. */
  top: number;
  onDismiss?: () => void;
  scale?: number;
};

const TONE_COLORS: Record<BannerTone, string> = {
  info: "#2BA3F5",
  success: "#22A858",
  warn: "#F5B82E",
  error: "#E53946",
};

/**
 * Non-blocking, top-anchored banner alert. Floats under the top app bar,
 * never blocks touches on the content behind it, and slides in/out.
 */
export function TopBanner({
  message,
  tone = "info",
  top,
  onDismiss,
  scale = 1,
}: Props) {
  const s = scale;
  const anim = useRef(new Animated.Value(0)).current;
  const [visibleText, setVisibleText] = useState<string | null>(message);
  const [visibleTone, setVisibleTone] = useState<BannerTone>(tone);

  useEffect(() => {
    if (message) {
      setVisibleText(message);
      setVisibleTone(tone);
      Animated.timing(anim, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
      return;
    }
    Animated.timing(anim, {
      toValue: 0,
      duration: 160,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setVisibleText(null);
    });
  }, [anim, message, tone]);

  if (!visibleText) return null;

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [-16 * s, 0],
  });

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { top, left: 14 * s, right: 14 * s }]}
    >
      <Animated.View
        style={{
          opacity: anim,
          transform: [{ translateY }],
        }}
      >
        <Pressable
          pointerEvents="auto"
          onPress={onDismiss}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={[
            styles.banner,
            {
              borderRadius: 14 * s,
              borderLeftWidth: 4 * s,
              borderLeftColor: TONE_COLORS[visibleTone],
              paddingVertical: 11 * s,
              paddingHorizontal: 14 * s,
            },
          ]}
        >
          <View
            style={[
              styles.dot,
              {
                width: 8 * s,
                height: 8 * s,
                borderRadius: 4 * s,
                backgroundColor: TONE_COLORS[visibleTone],
                marginRight: 10 * s,
              },
            ]}
          />
          <Text
            style={[styles.text, { fontSize: 13.5 * s, lineHeight: 19 * s }]}
            numberOfLines={2}
          >
            {visibleText}
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    zIndex: 80,
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(9, 21, 46, 0.97)",
    borderWidth: 1,
    borderColor: "rgba(70, 104, 168, 0.55)",
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 12,
  },
  dot: {},
  text: {
    flex: 1,
    color: "#FFFFFF",
    fontFamily: "Nunito_700Bold",
  },
});
