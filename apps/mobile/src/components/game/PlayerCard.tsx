import React, { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { Dice } from "./Dice";

export const DICE_ROLL_DURATION_MS = 1200;

export type PlayerCardProps = {
  /** Seat/player name shown inside the panel (online matches). */
  name?: string;
  color: string;
  active: boolean;
  diceValue: number | null;
  rolling?: boolean;
  diceDisabled?: boolean;
  departed?: boolean;
  pulsing?: boolean;
  /** Dice first on right-side cards, facing the board centre. */
  mirrored?: boolean;
  width: number;
  scale?: number;
  onDicePress?: () => void;
  onDiceSettled?: () => void;
};

function PawnGlyph({ size }: { size: number }): React.ReactElement {
  return (
    <Svg width={size} height={size} viewBox="0 0 28 34">
      <Path
        d="M14 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM8 16h12l4 16H4z"
        fill="#FFFFFF"
      />
    </Svg>
  );
}

/** Compact player marker and shared six-face die. */
export function PlayerCard({
  name,
  color,
  active,
  diceValue,
  rolling = false,
  diceDisabled = false,
  departed = false,
  pulsing,
  mirrored,
  width,
  scale = 1,
  onDicePress,
  onDiceSettled,
}: PlayerCardProps): React.ReactElement {
  const borderPulse = useSharedValue(0);
  const diceSize = 44 * scale;
  const avatarSize = Math.max(
    26 * scale,
    Math.min(38 * scale, width - diceSize - 16 * scale),
  );
  const canRoll = active && !departed && !diceDisabled && !rolling;
  const shouldPulse = pulsing ?? active;

  useEffect(() => {
    cancelAnimation(borderPulse);
    if (shouldPulse) {
      borderPulse.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 420, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: 420, easing: Easing.inOut(Easing.quad) }),
        ),
        -1,
        false,
      );
    } else {
      borderPulse.value = withTiming(0, { duration: 140 });
    }
    return () => cancelAnimation(borderPulse);
  }, [borderPulse, shouldPulse]);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: shouldPulse ? 0.2 + borderPulse.value * 0.62 : 0,
  }));

  const nameLabel =
    name && name.trim().length > 0 ? (
      <Text
        numberOfLines={1}
        ellipsizeMode="tail"
        style={[
          styles.nameLabel,
          {
            fontSize: 11 * scale,
            textAlign: mirrored ? "right" : "left",
          },
        ]}
      >
        {name.trim()}
      </Text>
    ) : null;

  const avatar = (
    <View
      style={[
        styles.avatar,
        {
          width: avatarSize,
          height: avatarSize,
          borderRadius: avatarSize / 2,
          backgroundColor: color,
          opacity: departed ? 0.42 : 1,
          borderColor: active ? "#FFFFFF" : "rgba(255,255,255,0.64)",
          borderWidth: 1.4 * scale,
        },
      ]}
    >
      <PawnGlyph size={avatarSize * 0.56} />
    </View>
  );

  const dice = (
    <View style={[styles.diceStage, { width: diceSize, height: diceSize }]}>
      {departed ? (
        <Text style={[styles.departedLabel, { fontSize: 9 * scale }]}>
          LEFT
        </Text>
      ) : (
        <Dice
          size={diceSize}
          active={active && !departed}
          rolling={rolling}
          value={active && !departed ? diceValue : null}
          onPress={canRoll ? onDicePress : undefined}
          onSettled={active ? onDiceSettled : undefined}
        />
      )}
    </View>
  );
  const showDice = active || departed;

  return (
    <Pressable
      onPress={canRoll ? onDicePress : undefined}
      disabled={!canRoll || !onDicePress}
      style={[
        styles.card,
        {
          width,
          height: 72 * scale,
          borderRadius: 12 * scale,
          borderWidth: 1.2 * scale,
          borderColor: active ? color : "rgba(191,207,235,0.44)",
          backgroundColor: active ? "#173D79" : "#102B5D",
          paddingHorizontal: 5 * scale,
          gap: 5 * scale,
        },
      ]}
      accessibilityLabel={
        departed
          ? `${name ?? "Player"} has left the match`
          : canRoll
            ? `Roll dice${name ? ` for ${name}` : ""}`
            : active && diceValue
              ? `${name ?? "Player"} panel, last roll ${diceValue}`
              : `${name ?? "Player"} panel`
      }
      accessibilityRole="button"
      accessibilityState={{ disabled: !canRoll || !onDicePress }}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.activeOutline,
          {
            borderColor: color,
            borderRadius: 12 * scale,
            borderWidth: 2 * scale,
          },
          pulseStyle,
        ]}
      />
      {mirrored ? (
        <>
          {showDice ? dice : null}
          {nameLabel}
          {avatar}
        </>
      ) : (
        <>
          {avatar}
          {nameLabel}
          {showDice ? dice : null}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    position: "relative",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    overflow: "visible",
    shadowColor: "#06142B",
    shadowOpacity: 0.22,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  activeOutline: {
    position: "absolute",
    left: -1,
    top: -1,
    right: -1,
    bottom: -1,
  },
  avatar: {
    alignItems: "center",
    justifyContent: "center",
  },
  nameLabel: {
    flexGrow: 0,
    flexShrink: 0,
    maxWidth: "46%",
    fontFamily: "Nunito_800ExtraBold",
    color: "#FFFFFF",
    letterSpacing: 0.2,
  },
  diceStage: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "visible",
  },
  departedLabel: {
    color: "#C7D1E0",
    fontWeight: "900",
    letterSpacing: 0.8,
  },
});
