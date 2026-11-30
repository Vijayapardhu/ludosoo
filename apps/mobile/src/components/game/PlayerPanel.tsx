import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useEffect } from "react";
import { Dice } from "./Dice";
import { TokenArt } from "./Token";

export type PlayerPanelProps = {
  name: string;
  color: string;
  darkColor: string;
  active: boolean;
  tokensHome: number;
  tokensTotal: number;
  diceValue: number | null;
  rolling: boolean;
  diceDisabled?: boolean;
  onDicePress?: () => void;
  /** "up" for panels above the board (the arrow points down at the board) */
  arrow: "up" | "down";
  compact?: boolean;
};

export function PlayerPanel({
  name,
  color,
  darkColor,
  active,
  tokensHome,
  tokensTotal,
  diceValue,
  rolling,
  diceDisabled,
  onDicePress,
  arrow,
  compact = true,
}: PlayerPanelProps): React.ReactElement {
  const glow = useSharedValue(0);

  useEffect(() => {
    if (active) {
      glow.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 900 }),
          withTiming(0.35, { duration: 900 }),
        ),
        -1,
        false,
      );
    } else {
      glow.value = withTiming(0, { duration: 200 });
    }
  }, [active, glow]);

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.value,
  }));

  const pin = compact ? 26 : 30;
  const dice = compact ? 38 : 44;

  return (
    <View
      style={[
        styles.panel,
        {
          borderColor: active ? "#FFD75E" : "rgba(255,215,94,0.35)",
          height: compact ? 58 : 66,
        },
        active && styles.panelActive,
      ]}
    >
      {active && (
        <Animated.View
          pointerEvents="none"
          style={[styles.activeGlow, glowStyle]}
        />
      )}

      <View style={[styles.pinBadge, { borderColor: color }]}>
        <View style={{ width: pin, height: pin * 1.35 }}>
          <TokenArt color={color} darkColor={darkColor} />
        </View>
      </View>

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {tokensHome}/{tokensTotal} home
        </Text>
      </View>

      <View
        style={[
          styles.diceBox,
          {
            width: dice + 12,
            height: dice + 12,
            borderColor: active ? "#FFD75E" : "rgba(140,175,240,0.45)",
          },
        ]}
      >
        <Dice
          size={dice}
          value={diceValue}
          rolling={rolling}
          disabled={diceDisabled}
          highlight={active}
          onPress={onDicePress}
          testID={`dice-${name}`}
        />
      </View>

      {active && (
        <View
          pointerEvents="none"
          style={[
            styles.arrow,
            arrow === "up" ? styles.arrowDown : styles.arrowUp,
          ]}
        >
          <View style={styles.arrowInner} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 2,
    backgroundColor: "#122A5C",
    shadowColor: "#000000",
    shadowOpacity: 0.45,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
    overflow: "visible",
  },
  panelActive: {
    backgroundColor: "#17376F",
    borderColor: "#FFD75E",
    shadowColor: "#FFD75E",
    shadowOpacity: 0.55,
    shadowRadius: 12,
    elevation: 9,
  },
  activeGlow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#FFF3C2",
    backgroundColor: "rgba(255,215,94,0.09)",
  },
  pinBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(6,14,32,0.55)",
  },
  info: {
    flex: 1,
    justifyContent: "center",
  },
  name: {
    color: "#FFFFFF",
    fontFamily: "LilitaOne_400Regular",
    fontSize: 14,
    letterSpacing: 0.4,
  },
  meta: {
    color: "#A9C0EA",
    fontFamily: "Nunito_700Bold",
    fontSize: 10,
    fontWeight: "700",
  },
  diceBox: {
    borderRadius: 10,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(8,18,38,0.6)",
  },
  arrow: {
    position: "absolute",
    alignSelf: "center",
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderStyle: "solid",
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },
  arrowDown: {
    bottom: -11,
    borderTopWidth: 10,
    borderTopColor: "#FFD75E",
  },
  arrowUp: {
    top: -11,
    borderBottomWidth: 10,
    borderBottomColor: "#FFD75E",
  },
  arrowInner: {},
});
