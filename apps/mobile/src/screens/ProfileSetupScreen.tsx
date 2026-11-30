import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import { GameBackground } from "../components/GameBackground";
import { GameInput } from "../components/ui/GameInput";
import { AVATAR_COLORS, palette, useDesignScale } from "../theme";

const PAWN_PATH = "M14 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM8 16h12l4 16H4z";
const NAME_PATTERN = /^[A-Za-z0-9 ]+$/;

type Props = {
  onComplete: (profile: {
    name: string;
    avatarIndex: number;
  }) => void | Promise<void>;
};

export function ProfileSetupScreen({ onComplete }: Props): React.ReactNode {
  const { s, artW } = useDesignScale(true);
  const [avatarIndex, setAvatarIndex] = useState(0);
  const [name, setName] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);

  const S = (n: number) => n * s;
  const trimmed = name.trim();
  const valid =
    trimmed.length >= 3 && trimmed.length <= 16 && NAME_PATTERN.test(trimmed);
  const showError = touched && trimmed.length > 0 && !valid;

  const handleContinue = async () => {
    setTouched(true);
    if (!valid || busy) return;
    setBusy(true);
    try {
      await onComplete({ name: trimmed, avatarIndex });
    } finally {
      setBusy(false);
    }
  };

  return (
    <GameBackground>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={{ width: artW, alignSelf: "center", flexGrow: 1 }}>
            <Text
              style={{
                marginTop: S(56),
                textAlign: "center",
                fontFamily: "LilitaOne_400Regular",
                fontSize: S(34),
                letterSpacing: S(0.5),
                color: palette.goldBright,
                textShadowColor: palette.goldShadow,
                textShadowOffset: { width: 0, height: S(3) },
                textShadowRadius: 0,
              }}
            >
              CHOOSE YOUR LOOK
            </Text>

            <View
              style={{
                marginTop: S(34),
                marginHorizontal: S(24),
                flexDirection: "row",
                flexWrap: "wrap",
                justifyContent: "space-between",
                rowGap: S(16),
              }}
            >
              {AVATAR_COLORS.map((color, i) => {
                const selected = i === avatarIndex;
                return (
                  <Pressable
                    key={color}
                    accessibilityLabel="Avatar"
                    accessibilityState={{ selected }}
                    onPress={() => setAvatarIndex(i)}
                    style={{
                      width: S(72),
                      height: S(72),
                      borderRadius: S(36),
                      backgroundColor: color,
                      borderWidth: S(3),
                      borderColor: selected ? palette.gold : "#fff",
                      alignItems: "center",
                      justifyContent: "center",
                      shadowColor: selected ? palette.gold : "transparent",
                      shadowOffset: { width: 0, height: 0 },
                      shadowOpacity: selected ? 0.9 : 0,
                      shadowRadius: S(8),
                      elevation: selected ? 6 : 0,
                    }}
                  >
                    <Svg
                      width={S(34)}
                      height={S(42)}
                      viewBox="0 0 28 34"
                      pointerEvents="none"
                    >
                      <Path d={PAWN_PATH} fill="#fff" />
                    </Svg>
                  </Pressable>
                );
              })}
            </View>

            <View style={{ marginTop: S(76), marginHorizontal: S(24) }}>
              <Text
                style={{
                  fontFamily: "Nunito_800ExtraBold",
                  fontSize: S(13),
                  color: palette.textSecondary,
                  marginBottom: S(6),
                }}
              >
                Display name
              </Text>
              <GameInput
                scale={s}
                invalid={showError}
                placeholder="Enter a name"
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  setTouched(true);
                }}
                onBlur={() => setTouched(true)}
                autoCapitalize="words"
                autoCorrect={false}
                maxLength={16}
                returnKeyType="done"
                onSubmitEditing={() => void handleContinue()}
              />
              <Text
                style={{
                  marginTop: S(8),
                  fontFamily: "Nunito_800ExtraBold",
                  fontSize: S(12),
                  color: showError ? palette.dangerText : palette.textSecondary,
                }}
              >
                {showError
                  ? "Use 3-16 letters, numbers or spaces."
                  : "3-16 characters. Letters, numbers and spaces."}
              </Text>
            </View>

            <View style={{ flex: 1, minHeight: S(40) }} />

            <Pressable
              disabled={busy}
              onPress={() => void handleContinue()}
              style={{
                marginHorizontal: S(24),
                marginBottom: S(40),
                marginTop: S(20),
                height: S(56),
                borderRadius: S(14),
                borderWidth: S(3),
                borderColor: palette.goldBorder,
                overflow: "hidden",
                opacity: busy ? 0.7 : valid ? 1 : 0.55,
                shadowColor: palette.goldShadow,
                shadowOffset: { width: 0, height: S(4) },
                shadowOpacity: 1,
                shadowRadius: 0,
                elevation: 5,
              }}
            >
              <LinearGradient
                colors={[palette.goldBright, palette.goldDark]}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={{
                  flex: 1,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    fontFamily: "LilitaOne_400Regular",
                    fontSize: S(24),
                    letterSpacing: S(0.5),
                    color: palette.goldText,
                  }}
                >
                  {busy ? "SAVING..." : "CONTINUE"}
                </Text>
              </LinearGradient>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </GameBackground>
  );
}
