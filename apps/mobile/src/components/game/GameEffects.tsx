import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

export type BurstEffect = {
  id: number;
  x: number;
  y: number;
  color?: string;
  strength?: number;
};

const PARTICLES = 10;

function Burst({
  effect,
  cell,
  onDone,
}: {
  effect: BurstEffect;
  cell: number;
  onDone: (id: number) => void;
}): React.ReactElement {
  const t = useSharedValue(0);

  useEffect(() => {
    t.value = withTiming(1, {
      duration: 720,
      easing: Easing.out(Easing.cubic),
    });
    const timer = setTimeout(() => onDone(effect.id), 760);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effect.id]);

  const radius = cell * (effect.strength ?? 2.1);
  const color = effect.color ?? "#FFD75E";

  const ringStyle = useAnimatedStyle(() => ({
    opacity: (1 - t.value) * 0.85,
    transform: [{ scale: 0.3 + t.value * 1.5 }],
  }));

  return (
    <View
      pointerEvents="none"
      style={[styles.burst, { left: effect.x, top: effect.y }]}
    >
      <Animated.View
        style={[
          styles.ring,
          { borderColor: color, width: cell * 1.1, height: cell * 1.1 },
          ringStyle,
        ]}
      />
      {Array.from({ length: PARTICLES }).map((_, i) => {
        const angle = (Math.PI * 2 * i) / PARTICLES;
        const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
        const particleStyle = useAnimatedStyle(() => ({
          opacity: 1 - t.value,
          transform: [
            { translateX: dx * radius * t.value },
            { translateY: dy * radius * t.value * 0.85 - cell * 0.3 * t.value },
            { scale: 1.15 - t.value * 0.75 },
            { rotate: `${t.value * 220}deg` },
          ],
        }));
        return (
          <Animated.View
            key={i}
            style={[
              styles.particle,
              {
                width: cell * 0.34,
                height: cell * 0.34,
                backgroundColor: i % 2 === 0 ? color : "#FFFFFF",
                borderRadius: cell * 0.06,
              },
              particleStyle,
            ]}
          />
        );
      })}
    </View>
  );
}

export function GameEffects({
  size,
  cell,
  effects,
  onDone,
}: {
  size: number;
  cell: number;
  effects: BurstEffect[];
  onDone: (id: number) => void;
}): React.ReactElement {
  return (
    <View
      pointerEvents="none"
      style={[styles.layer, { width: size, height: size }]}
    >
      {effects.map((effect) => (
        <Burst key={effect.id} effect={effect} cell={cell} onDone={onDone} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: "absolute",
    left: 0,
    top: 0,
    overflow: "visible",
  },
  burst: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  ring: {
    position: "absolute",
    borderRadius: 999,
    borderWidth: 3,
  },
  particle: {
    position: "absolute",
  },
});
