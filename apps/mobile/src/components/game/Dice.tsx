// src/components/game/Dice.tsx
// 2D die that lives INSIDE the player card (profile first, dice after).
// The value always comes from the engine; this component only animates toward it.
//
// Motion model (all worklet-safe, no JS calls from the UI thread):
//   roll   -> energetic 2D tumble: continuous spin + rhythmic hop + squash,
//             face flickers through values while the roll is in flight.
//   land   -> spin eases to the next upright angle, the die drops with a small
//             bounce, squashes on impact and settles.
// Because the spin value is never reset, landing always ends on a multiple of
// 360°, so the face is straight and there is no visual jump between rolls.
import React, { memo, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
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
    [29, 29],
    [71, 71],
  ],
  3: [
    [29, 29],
    [50, 50],
    [71, 71],
  ],
  4: [
    [29, 29],
    [71, 29],
    [29, 71],
    [71, 71],
  ],
  5: [
    [29, 29],
    [71, 29],
    [50, 50],
    [29, 71],
    [71, 71],
  ],
  6: [
    [29, 25],
    [71, 25],
    [29, 50],
    [71, 50],
    [29, 75],
    [71, 75],
  ],
};

/** How long a single tumble revolution takes while the roll is in flight. */
const SPIN_MS = 300;
/** Hop height / squash period while tumbling. */
const HOP_MS = 155;
/** Landing ease to the next upright face. */
const LAND_SPIN_MS = 430;
/** Delay before the parent is told the die has settled. */
const SETTLE_DELAY_MS = 470;

type Props = {
  value?: number | null; // 1..6 from the engine, null/undefined = blank (not this player's turn)
  rolling?: boolean; // true from the moment the roll is requested until the engine answers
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

  // Face shown: flickers through values while rolling, the engine value otherwise.
  useEffect(() => {
    if (rolling) {
      hadRoll.current = true;
      if (reduce) return undefined;
      const id = setInterval(
        () => setFace(1 + Math.floor(Math.random() * 6)),
        70,
      );
      return () => clearInterval(id);
    }
    setFace(value);
    return undefined;
  }, [rolling, value, reduce]);

  const spin = useSharedValue(0);
  const lift = useSharedValue(0);
  const squash = useSharedValue(1);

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
      cancelAnimation(spin);
      cancelAnimation(lift);
      cancelAnimation(squash);
      spin.value = withRepeat(
        withTiming(spin.value + 360, {
          duration: SPIN_MS,
          easing: Easing.linear,
        }),
        -1,
        false,
      );
      lift.value = withRepeat(
        withSequence(
          withTiming(-size * 0.3, {
            duration: HOP_MS,
            easing: Easing.out(Easing.quad),
          }),
          withTiming(0, {
            duration: HOP_MS + 20,
            easing: Easing.in(Easing.quad),
          }),
        ),
        -1,
        false,
      );
      squash.value = withRepeat(
        withSequence(
          withTiming(1.06, {
            duration: HOP_MS,
            easing: Easing.out(Easing.quad),
          }),
          withTiming(0.97, {
            duration: HOP_MS + 20,
            easing: Easing.in(Easing.quad),
          }),
        ),
        -1,
        false,
      );
      return undefined;
    }

    if (!hadRoll.current) return undefined;
    hadRoll.current = false;

    // Land on the next upright angle (multiple of 360°) so the face is straight.
    cancelAnimation(spin);
    cancelAnimation(lift);
    cancelAnimation(squash);
    const upright = (Math.floor(spin.value / 360) + 2) * 360;
    spin.value = withTiming(upright, {
      duration: LAND_SPIN_MS,
      easing: Easing.out(Easing.cubic),
    });
    lift.value = withSequence(
      withTiming(-size * 0.14, {
        duration: 110,
        easing: Easing.out(Easing.quad),
      }),
      withTiming(0, { duration: 300, easing: Easing.out(Easing.bounce) }),
    );
    squash.value = withSequence(
      withTiming(1.16, { duration: 90, easing: Easing.out(Easing.quad) }),
      withTiming(0.9, { duration: 110, easing: Easing.in(Easing.quad) }),
      withSpring(1, { damping: 9, stiffness: 210, mass: 0.55 }),
    );

    const timer = setTimeout(() => onSettled?.(), SETTLE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [rolling, reduce, spin, lift, squash, size, onSettled]);

  const dieStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: lift.value },
      { rotate: `${spin.value}deg` },
      { scale: squash.value },
    ],
  }));

  const shadowStyle = useAnimatedStyle(() => {
    const up = Math.max(0, -lift.value);
    return {
      opacity: 0.32 - Math.min(0.22, up / (size * 0.9)),
      transform: [{ scaleX: 1 - Math.min(0.34, up / (size * 0.8)) }],
    };
  });

  const pressIn = () => {
    if (!active || rolling || !onPress || reduce) return;
    squash.value = withTiming(0.93, { duration: 70 });
  };
  const pressOut = () => {
    if (!active || rolling || !onPress || reduce) return;
    squash.value = withSpring(1, { damping: 10, stiffness: 220 });
  };

  const pips = face ? PIPS[face] : PIPS[6];
  const pipR = size >= 38 ? 9.5 : 11;
  const corner = size * 0.26;

  return (
    <Pressable
      onPress={onPress}
      onPressIn={pressIn}
      onPressOut={pressOut}
      disabled={!active || rolling || !onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={face ? `Dice shows ${face}` : "Roll the dice"}
      style={{
        width: size,
        height: size * 1.18,
        alignItems: "center",
        justifyContent: "center",
        overflow: "visible",
        zIndex: rolling ? 20 : 1,
      }}
    >
      {/* ground shadow — shrinks and fades while the die is in the air */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.shadow,
          {
            width: size * 0.62,
            height: size * 0.16,
            borderRadius: size * 0.08,
            bottom: 0,
          },
          shadowStyle,
        ]}
      />

      <Animated.View
        style={[
          {
            width: size,
            height: size,
            borderRadius: corner,
            borderWidth: Math.max(1.6, size * 0.045),
            borderBottomWidth: Math.max(2.6, size * 0.075),
            borderColor: active ? "#F7C33C" : "#7FA4F5",
            borderBottomColor: active ? "#B9700B" : "#4F7BE0",
            backgroundColor: "#F7F9FF",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            shadowColor: "#FFD34D",
            shadowOpacity: active ? 0.85 : 0,
            shadowRadius: 9,
            shadowOffset: { width: 0, height: 0 },
            elevation: active ? 7 : 0,
          },
          dieStyle,
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 100 100">
          {/* top sheen */}
          <Rect
            x={10}
            y={6}
            width={80}
            height={20}
            rx={9}
            fill="#FFFFFF"
            opacity={0.85}
          />
          {/* bottom bevel */}
          <Rect
            x={10}
            y={78}
            width={80}
            height={16}
            rx={8}
            fill="#C9D6F2"
            opacity={0.5}
          />
          {pips.map(([x, y], i) => (
            <React.Fragment key={i}>
              <Circle cx={x} cy={y + 0.9} r={pipR} fill="#9FB3E0" />
              <Circle cx={x} cy={y} r={pipR} fill="#173F9E" />
              <Circle
                cx={x - pipR * 0.3}
                cy={y - pipR * 0.35}
                r={pipR * 0.3}
                fill="#5C86E8"
                opacity={0.75}
              />
            </React.Fragment>
          ))}
        </Svg>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shadow: {
    position: "absolute",
    backgroundColor: "#08172F",
  },
});

export const Dice = memo(DiceImpl);
export default Dice;
