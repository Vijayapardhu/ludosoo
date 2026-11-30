import React, { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

export type TokenProps = {
  /** board cell size in px */
  cell: number;
  color: string;
  darkColor: string;
  x: number;
  y: number;
  legal?: boolean;
  selected?: boolean;
  dimmed?: boolean;
  raised?: boolean;
  stackIndex?: number;
  stackCount?: number;
  onPress?: () => void;
  testID?: string;
  /** per-step travel time in ms; larger for capture flights */
  stepDuration?: number;
};

function shade(hex: string, amount: number): string {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : clean;
  const num = parseInt(full, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0xff) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

/**
 * Glossy 3D token art drawn with plain views (no SVG): dark ground shadow,
 * metallic rim, gradient dome and specular highlights.
 */
export const TokenArt = React.memo(function TokenArt({
  color,
  darkColor,
}: {
  color: string;
  darkColor: string;
}) {
  return (
    <View style={styles.art}>
      {/* ground shadow */}
      <View style={styles.groundShadow} />
      <LinearGradient
        colors={["rgba(0,0,0,0.34)", "rgba(0,0,0,0.12)", "rgba(0,0,0,0.00)"]}
        start={{ x: 0.5, y: 1 }}
        end={{ x: 0.5, y: 0 }}
        style={styles.shadowFade}
      />
      {/* metallic rim */}
      <LinearGradient
        colors={["#FFFFFF", "#C9D4E6", "#7C8AA3", "#EAF0FA"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.rim}
      >
        {/* dome body */}
        <LinearGradient
          colors={[shade(color, 74), color, shade(color, -34), darkColor]}
          locations={[0, 0.42, 0.78, 1]}
          start={{ x: 0.24, y: 0.12 }}
          end={{ x: 0.78, y: 0.95 }}
          style={styles.body}
        >
          {/* lower shading so the dome reads as a sphere */}
          <LinearGradient
            colors={[
              "rgba(255,255,255,0.10)",
              "rgba(0,0,0,0.00)",
              "rgba(0,0,0,0.30)",
            ]}
            locations={[0, 0.5, 1]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
          {/* specular highlight */}
          <View style={styles.specularLarge} />
          <View style={styles.specularSmall} />
          {/* inner ring */}
          <View style={styles.innerRing} />
        </LinearGradient>
      </LinearGradient>
    </View>
  );
});

function TokenImpl({
  cell,
  color,
  darkColor,
  x,
  y,
  legal,
  selected,
  dimmed,
  raised,
  stackIndex = 0,
  stackCount = 1,
  onPress,
  testID,
  stepDuration = 120,
}: TokenProps): React.ReactElement {
  const width = cell * 0.94;
  const height = cell * 1.32;

  const angle = (Math.PI * 2 * stackIndex) / Math.max(1, stackCount);
  const stackR = stackCount > 1 ? cell * 0.19 : 0;
  const spreadX = stackCount > 1 ? Math.cos(angle) * stackR : 0;
  const spreadY = stackCount > 1 ? Math.sin(angle) * stackR * 0.7 : 0;

  const posX = useSharedValue(x);
  const posY = useSharedValue(y);
  const lift = useSharedValue(0);
  const scale = useSharedValue(1);
  const glow = useSharedValue(0);

  useEffect(() => {
    const dx = Math.abs(posX.value - x);
    const dy = Math.abs(posY.value - y);
    posX.value = withTiming(x, {
      duration: stepDuration,
      easing: Easing.inOut(Easing.quad),
    });
    posY.value = withTiming(y, {
      duration: stepDuration,
      easing: Easing.inOut(Easing.quad),
    });
    if (dx > 1 || dy > 1) {
      lift.value = withSequence(
        withTiming(-Math.max(4, cell * 0.22), {
          duration: 60,
          easing: Easing.out(Easing.quad),
        }),
        withTiming(0, { duration: 70, easing: Easing.in(Easing.quad) }),
        withTiming(-Math.max(2, cell * 0.08), { duration: 45 }),
        withTiming(0, { duration: 55 }),
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [x, y]);

  useEffect(() => {
    cancelAnimation(scale);
    cancelAnimation(glow);
    if (legal) {
      scale.value = withRepeat(
        withSequence(
          withTiming(1.12, {
            duration: 420,
            easing: Easing.inOut(Easing.ease),
          }),
          withTiming(1.02, {
            duration: 420,
            easing: Easing.inOut(Easing.ease),
          }),
        ),
        -1,
        false,
      );
      glow.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 460 }),
          withTiming(0.35, { duration: 460 }),
        ),
        -1,
        false,
      );
    } else if (selected) {
      scale.value = withTiming(1.28, { duration: 160 });
      glow.value = withTiming(1, { duration: 160 });
    } else {
      scale.value = withTiming(1, { duration: 180 });
      glow.value = withTiming(0, { duration: 180 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [legal, selected]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: posX.value - width / 2 + spreadX },
      { translateY: posY.value - height * 0.82 + spreadY + lift.value },
      { scale: scale.value * (stackCount > 1 ? 0.82 : 1) },
    ],
    zIndex: raised || selected || legal ? 40 : 30 + stackIndex,
    opacity: dimmed ? 0.55 : 1,
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: 0.25 + glow.value * 0.65,
  }));

  return (
    <Animated.View
      pointerEvents={legal && onPress ? "auto" : "none"}
      style={[styles.token, { width, height }, animStyle]}
    >
      <Animated.View style={[styles.glow, glowStyle, { borderRadius: width }]}>
        <View
          style={[
            styles.glowInner,
            {
              borderRadius: width,
              borderColor: "#FFD75E",
              width: width * 1.05,
              height: width * 1.05,
            },
          ]}
        />
      </Animated.View>
      <Pressable
        onPress={onPress}
        disabled={!legal || !onPress}
        style={{ flex: 1 }}
        hitSlop={12}
        testID={testID}
      >
        <TokenArt color={color} darkColor={darkColor} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  token: {
    position: "absolute",
    left: 0,
    top: 0,
  },
  glow: {
    position: "absolute",
    left: "-14%",
    top: "-6%",
    right: "-14%",
    bottom: "-6%",
    alignItems: "center",
    justifyContent: "center",
  },
  glowInner: {
    borderWidth: 2,
    backgroundColor: "rgba(255,215,94,0.16)",
  },
  art: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-start",
  },
  groundShadow: {
    position: "absolute",
    bottom: "1%",
    width: "74%",
    height: "15%",
    borderRadius: 999,
    backgroundColor: "rgba(0,0,0,0.36)",
  },
  shadowFade: {
    position: "absolute",
    bottom: "1%",
    width: "86%",
    height: "24%",
    borderRadius: 999,
  },
  rim: {
    width: "96%",
    aspectRatio: 1,
    marginTop: "2%",
    borderRadius: 999,
    padding: "7%",
    shadowColor: "#000000",
    shadowOpacity: 0.45,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  body: {
    flex: 1,
    borderRadius: 999,
    overflow: "hidden",
  },
  specularLarge: {
    position: "absolute",
    left: "16%",
    top: "14%",
    width: "34%",
    height: "26%",
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.82)",
    transform: [{ rotate: "-28deg" }],
  },
  specularSmall: {
    position: "absolute",
    right: "20%",
    top: "12%",
    width: "10%",
    height: "10%",
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.55)",
  },
  innerRing: {
    position: "absolute",
    left: "30%",
    top: "30%",
    width: "40%",
    height: "40%",
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.22)",
    backgroundColor: "rgba(255,255,255,0.06)",
  },
});

export const Token = React.memo(TokenImpl);
