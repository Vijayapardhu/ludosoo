// src/components/game/Dice.tsx
// Dice box that lives INSIDE the player card (profile first, dice after). Needs react-native-svg + reanimated.
// The value always comes from the server; this component only animates toward it.
import React, { memo, useEffect, useRef, useState } from "react";
import { Pressable } from "react-native";
import Svg, { Circle, Rect } from "react-native-svg";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

const PIPS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 25],
    [72, 25],
    [28, 50],
    [72, 50],
    [28, 75],
    [72, 75],
  ],
};

type Props = {
  value?: number | null; // 1..6 from the server, null/undefined = blank (not this player's turn)
  rolling?: boolean; // true from the moment the roll is requested until the server answers
  active?: boolean; // this seat's turn: gold border + glow, tappable
  size?: number; // 42 in 4p cards (design), 38-42 in 5p/6p cards
  onPress?: () => void; // send the "roll" intent (never a value)
  onSettled?: () => void; // called after the die has landed on `value` (play sound/haptic, enable tokens)
};

function DiceImpl({
  value = null,
  rolling = false,
  active = false,
  size = 42,
  onPress,
  onSettled,
}: Props) {
  const reduce = useReducedMotion();
  const [face, setFace] = useState<number | null>(value);
  const hadRoll = useRef(false);

  // Face shown: random faces while rolling, the server value otherwise.
  useEffect(() => {
    if (rolling) {
      hadRoll.current = true;
      if (reduce) {
        setFace(null);
        return undefined;
      }
      const id = setInterval(
        () => setFace(1 + Math.floor(Math.random() * 6)),
        75,
      );
      return () => clearInterval(id);
    }
    setFace(value);
    return undefined;
  }, [rolling, value, reduce]);

  const rot = useSharedValue(0);
  const rotX = useSharedValue(0);
  const rotY = useSharedValue(0);
  const sc = useSharedValue(1);
  const ty = useSharedValue(0);

  useEffect(() => {
    if (reduce) {
      if (!rolling && hadRoll.current) {
        hadRoll.current = false;
        const timer = setTimeout(() => onSettled?.(), 80);
        return () => clearTimeout(timer);
      }
      return undefined;
    }
    if (rolling) {
      cancelAnimation(rot);
      cancelAnimation(rotX);
      cancelAnimation(rotY);
      cancelAnimation(ty);
      rot.value = 0;
      rotX.value = 0;
      rotY.value = 0;
      rot.value = withRepeat(
        withTiming(360, { duration: 460, easing: Easing.linear }),
        -1,
        false,
      );
      rotX.value = withRepeat(
        withTiming(360, { duration: 660, easing: Easing.linear }),
        -1,
        false,
      );
      rotY.value = withRepeat(
        withTiming(-360, { duration: 790, easing: Easing.linear }),
        -1,
        false,
      );
      sc.value = withTiming(1.18, { duration: 150 });
      ty.value = withRepeat(
        withSequence(
          withTiming(-7, { duration: 120 }),
          withTiming(0, { duration: 120 }),
        ),
        -1,
        false,
      );
      return undefined;
    }
    if (!hadRoll.current) return undefined;
    hadRoll.current = false;
    cancelAnimation(rot);
    cancelAnimation(rotX);
    cancelAnimation(rotY);
    cancelAnimation(ty);
    rot.value = withTiming(360, {
      duration: 260,
      easing: Easing.out(Easing.cubic),
    });
    rotX.value = withTiming(0, {
      duration: 260,
      easing: Easing.out(Easing.cubic),
    });
    rotY.value = withTiming(0, {
      duration: 260,
      easing: Easing.out(Easing.cubic),
    });
    ty.value = withTiming(0, { duration: 160 });
    sc.value = withSequence(
      withTiming(1.3, { duration: 90 }),
      withSpring(1, { damping: 7, stiffness: 170 }),
    );
    const t1 = setTimeout(() => {
      rot.value = 0;
      rotX.value = 0;
      rotY.value = 0;
    }, 280);
    const t2 = setTimeout(() => onSettled?.(), 420);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [rolling, reduce, rot, rotX, rotY, sc, ty, onSettled]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { perspective: 520 },
      { translateY: ty.value },
      { rotateX: `${rotX.value}deg` },
      { rotateY: `${rotY.value}deg` },
      { rotate: `${rot.value}deg` },
      { scale: sc.value },
    ],
  }));

  const pips = face ? PIPS[face] : [];
  return (
    <Pressable
      onPress={onPress}
      disabled={!active || rolling || !onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={face ? `Dice shows ${face}` : "Roll the dice"}
      style={{ width: size, height: size, zIndex: rolling ? 20 : 1 }}
    >
      <Animated.View
        style={[
          {
            width: size,
            height: size,
            borderRadius: size * 0.24,
            borderWidth: 3,
            borderBottomWidth: 5,
            borderColor: active ? "#F5B82E" : "#7FA4F5",
            borderBottomColor: active ? "#B9700B" : "#4F7BE0",
            backgroundColor: "#F4F7FF",
            alignItems: "center",
            justifyContent: "center",
            shadowColor: "#FFD34D",
            shadowOpacity: active ? 0.9 : 0,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 0 },
            elevation: active ? 6 : 0,
          },
          style,
        ]}
      >
        <Svg width={size - 8} height={size - 10} viewBox="0 0 100 100">
          <Rect
            x={12}
            y={8}
            width={76}
            height={14}
            rx={7}
            fill="#FFFFFF"
            opacity={0.7}
          />
          {pips.map(([x, y], i) => (
            <Circle
              key={i}
              cx={x}
              cy={y}
              r={size >= 40 ? 10 : 11}
              fill="#173F9E"
            />
          ))}
        </Svg>
      </Animated.View>
    </Pressable>
  );
}

export const Dice = memo(DiceImpl);
export default Dice;
