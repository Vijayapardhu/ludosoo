import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, TextInput } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path } from "react-native-svg";
import { useAuth } from "../auth/AuthContext";
import { GameSession } from "../ws/GameSession";
import { GameButton } from "../components/ui/GameButton";
import { colors, spacing, typography, radii } from "../theme";

export function JoinRoomScreen({
  onBack,
  onJoin,
}: {
  onBack: () => void;
  onJoin: (roomId: string) => void;
}): React.ReactNode {
  const [roomId, setRoomId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);

  const digits = roomId.split("").map((d) => d || "");

  const handleDigitChange = (index: number, value: string) => {
    const digitsArr = digits;
    digitsArr[index] = value.slice(-1);
    setRoomId(digitsArr.join(""));
    if (value && index < 5) {
      // move focus to next input handled by autoFocus via key
    }
  };

  const handlePaste = (text: string) => {
    const digitsOnly = text.replace(/\D/g, "").slice(0, 6);
    setRoomId(digitsOnly.padEnd(6, ""));
  };

  const handleDelete = (index: number) => {
    const digitsArr = digits;
    digitsArr[index] = "";
    setRoomId(digitsArr.join(""));
  };

  const handleJoin = async () => {
    if (roomId.length !== 6) {
      setError("Enter a 6-digit room code");
      return;
    }
    setIsJoining(true);
    try {
      onJoin(roomId);
    } catch (e) {
      setError((e as Error).message || "Failed to join room");
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#2A62D6", "#123C9C", "#0A2159"]}
        start={{ x: 0.25, y: 0.05 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={onBack}>
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.5}>
              <Path d="M19 12H5M5 12l7 7M5 12l7-7" />
            </Svg>
          </TouchableOpacity>
          <Text style={styles.title}>Join Room</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Enter Room Code</Text>
          <View style={styles.digitRow}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <TouchableOpacity
                key={i}
                style={styles.digitBox}
                onPress={() => {
                  // Focus handled by autoFocus on first empty
                }}
              >
                <TextInput
                  autoFocus={i === 0 && digits[i] === ""}
                  maxLength={1}
                  value={digits[i]}
                  onChangeText={(v) => handleDigitChange(i, v)}
                  onBlur={() => {
                    // Move focus to next empty digit
                    const nextEmpty = digits.findIndex((d, idx) => idx >= i && d === "");
                    if (nextEmpty !== -1) {
                      // Auto-focus handled by React; this is a hint
                    }
                  }}
                  onKeyPress={({ nativeEvent }) => {
                    if (nativeEvent.key === "Backspace" && !digits[i]) {
                      handleDelete(i > 0 ? i - 1 : i);
                    }
                  }}
                  style={styles.digitInput}
                  keyboardType="numeric"
                  showSoftInputOnFocus={false}
                />
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.digitHint}>Enter 6-digit room code</Text>
          {error && (
            <View style={styles.errorWrap}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}
          <GameButton
            title="JOIN ROOM"
            onPress={handleJoin}
            disabled={isJoining || roomId.length !== 6}
            loading={isJoining}
          />
        </View>

        <View style={styles.or}>
          <Text style={styles.orText}>OR</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Create New Room</Text>
          <Text style={styles.subtitle}>
            Create a private room and share the 6-digit code with friends.
          </Text>
          <GameButton
            title="CREATE ROOM"
            variant="blue"
            onPress={onBack}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    flex: 1,
    justifyContent: "center",
    padding: spacing[5],
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing[5],
    paddingHorizontal: spacing[4],
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.blueDeeper,
    borderWidth: 2,
    borderColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing[3],
  },
  title: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 32,
    color: colors.text.primary,
  },
  card: {
    backgroundColor: colors.card.bg,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.card.border,
    padding: spacing[5],
    width: "100%",
    maxWidth: 340,
    alignSelf: "center",
    marginBottom: spacing[4],
  },
  sectionTitle: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 18,
    color: colors.text.primary,
    marginBottom: spacing[3],
  },
  digitRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: spacing[2],
    marginBottom: spacing[3],
  },
  digitBox: {
    width: 56,
    height: 56,
    borderRadius: radii.lg,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg.elevated,
    borderWidth: 2,
    borderColor: colors.border.subtle,
  },
  digitInput: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 28,
    color: colors.text.primary,
    textAlign: "center",
    width: "100%",
    height: "100%",
  },
  digitHint: {
    fontFamily: "Nunito_700Bold",
    fontSize: 13,
    color: colors.text.muted,
    marginBottom: spacing[3],
    textAlign: "center",
  },
  errorWrap: {
    marginBottom: spacing[3],
  },
  errorText: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 13,
    color: colors.error,
    textAlign: "center",
    marginBottom: spacing[2],
  },
  or: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: spacing[4],
  },
  orText: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 14,
    color: colors.text.muted,
  },
  subtitle: {
    fontFamily: "Nunito_700Bold",
    fontSize: 13,
    color: colors.text.secondary,
    marginBottom: spacing[3],
    textAlign: "center",
  },
});
