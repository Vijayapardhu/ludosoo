import React, { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

const PIP_LAYOUT: Record<number, [number, number][]> = {
  1: [[0.5, 0.5]],
  2: [
    [0.27, 0.27],
    [0.73, 0.73],
  ],
  3: [
    [0.25, 0.25],
    [0.5, 0.5],
    [0.75, 0.75],
  ],
  4: [
    [0.27, 0.27],
    [0.73, 0.27],
    [0.27, 0.73],
    [0.73, 0.73],
  ],
  5: [
    [0.26, 0.26],
    [0.74, 0.26],
    [0.5, 0.5],
    [0.26, 0.74],
    [0.74, 0.74],
  ],
  6: [
    [0.27, 0.24],
    [0.73, 0.24],
    [0.27, 0.5],
    [0.73, 0.5],
    [0.27, 0.76],
    [0.73, 0.76],
  ],
};

function DiceFace({
  face,
  size,
  bright,
}: {
  face: number;
  size: number;
  bright: boolean;
}) {
  const pips = PIP_LAYOUT[face] ?? PIP_LAYOUT[1];
  const inset = size * 0.055;
  const faceSize = size - inset * 2;
  const pip = size * 0.15;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.22,
        padding: inset,
      }}
    >
      {/* metallic edge */}
      <LinearGradient
        colors={["#FFFFFF", "#C9CBD3", "#8E93A0", "#E6E9F0"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: size * 0.22 }]}
      />
      {/* ivory face */}
      <LinearGradient
        colors={
          bright
            ? ["#FFFFFF", "#F7F7F2", "#E4E4DA"]
            : ["#FDFDFB", "#F2F1EA", "#D9D8D0"]
        }
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.6, y: 1 }}
        style={{
          width: faceSize,
          height: faceSize,
          borderRadius: size * 0.18,
          borderWidth: Math.max(0.8, size * 0.018),
          borderColor: "#5A6070",
        }}
      >
        {pips.map(([px, py], i) => (
          <View
            key={i}
            style={{
              position: "absolute",
              left: px * faceSize - pip / 2,
              top: py * faceSize - pip / 2,
              width: pip,
              height: pip,
              borderRadius: pip / 2,
              backgroundColor: "#20242E",
              shadowColor: "#000000",
              shadowOpacity: 0.35,
              shadowRadius: 1.5,
              shadowOffset: { width: 0, height: 1 },
              elevation: 2,
            }}
          >
            <View
              style={{
                position: "absolute",
                left: pip * 0.18,
                top: pip * 0.14,
                width: pip * 0.32,
                height: pip * 0.32,
                borderRadius: pip,
                backgroundColor: "rgba(255,255,255,0.30)",
              }}
            />
          </View>
        ))}
      </LinearGradient>
    </View>
  );
}

export type DiceProps = {
  size?: number;
  value: number | null;
  rolling: boolean;
  disabled?: boolean;
  highlight?: boolean;
  onPress?: () => void;
  testID?: string;
};

export function Dice({
  size = 44,
  value,
  rolling,
  disabled,
  highlight,
  onPress,
  testID,
}: DiceProps): React.ReactElement {
  const rotX = useSharedValue(0);
  const rotY = useSharedValue(0);
  const rotZ = useSharedValue(0);
  const lift = useSharedValue(0);
  const scale = useSharedValue(1);
  const [face, setFace] = useState(value ?? 1);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (rolling) {
      setFace(1 + Math.floor(Math.random() * 6));
      intervalRef.current = setInterval(() => {
        setFace(1 + Math.floor(Math.random() * 6));
      }, 75);
      rotX.value = withSequence(
        withTiming(rotX.value + 540, {
          duration: 220,
          easing: Easing.out(Easing.cubic),
        }),
        withTiming(rotX.value + 1080 + 360, {
          duration: 700,
          easing: Easing.out(Easing.cubic),
        }),
      );
      rotY.value = withTiming(rotY.value + 900, {
        duration: 920,
        easing: Easing.out(Easing.cubic),
      });
      rotZ.value = withSequence(
        withTiming(rotZ.value + 200, { duration: 260 }),
        withTiming(rotZ.value + 360, {
          duration: 660,
          easing: Easing.out(Easing.cubic),
        }),
      );
      lift.value = withSequence(
        withTiming(-size * 0.28, {
          duration: 200,
          easing: Easing.out(Easing.quad),
        }),
        withTiming(0, { duration: 240, easing: Easing.bounce }),
        withTiming(-size * 0.1, { duration: 140 }),
        withTiming(0, { duration: 180, easing: Easing.bounce }),
      );
      scale.value = withSequence(
        withTiming(1.08, { duration: 180 }),
        withTiming(0.96, { duration: 520 }),
        withTiming(1, { duration: 200 }),
      );
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (value) setFace(value);
      cancelAnimation(rotX);
      cancelAnimation(rotY);
      cancelAnimation(rotZ);
      cancelAnimation(lift);
      cancelAnimation(scale);
      rotX.value = withTiming(0, { duration: 180 });
      rotY.value = withTiming(0, { duration: 180 });
      rotZ.value = withTiming(0, { duration: 180 });
      lift.value = withTiming(0, { duration: 140 });
      scale.value = withTiming(1.14, { duration: 130 }, () => {
        scale.value = withTiming(1, { duration: 220, easing: Easing.bounce });
      });
    }
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rolling, value]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 700 },
      { translateY: lift.value },
      { rotateX: `${rotX.value}deg` },
      { rotateY: `${rotY.value}deg` },
      { rotateZ: `${rotZ.value}deg` },
      { scale: scale.value },
    ],
  }));

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || rolling || !onPress}
      testID={testID}
      hitSlop={6}
      style={[
        styles.wrap,
        { width: size, height: size },
        highlight && styles.highlight,
      ]}
    >
      <Animated.View style={[{ width: size, height: size }, animStyle]}>
        <DiceFace
          face={rolling ? face : (value ?? 1)}
          size={size}
          bright={highlight ?? false}
        />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  highlight: {
    shadowColor: "#FFD75E",
    shadowOpacity: 0.9,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },
});
