import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path, Circle, Rect } from "react-native-svg";
import { useAuth } from "../auth/AuthContext";
import { GameButton } from "../components/ui/GameButton";
import { colors, spacing, typography, radii } from "../theme";

const AVATARS = [
  { index: 0, color: "#E53946", emoji: "😀" },
  { index: 1, color: "#22A858", emoji: "😎" },
  { index: 2, color: "#FFD21F", emoji: "🤠" },
  { index: 3, color: "#2BA3F5", emoji: "🥸" },
  { index: 4, color: "#E53946", emoji: "🤖" },
  { index: 5, color: "#22A858", emoji: "👽" },
  { index: 6, color: "#FFD21F", emoji: "🦊" },
  { index: 7, color: "#2BA3F5", emoji: "🐯" },
  { index: 8, color: "#E53946", emoji: "🦁" },
  { index: 9, color: "#22A858", emoji: "🐼" },
  { index: 10, color: "#FFD21F", emoji: "🐨" },
  { index: 11, color: "#2BA3F5", emoji: "🐸" },
];

export function ProfileSetupScreen({
  onComplete,
}: {
  onComplete: () => void;
}): React.ReactNode {
  const [displayName, setDisplayName] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState(0);
  const { signUpEmail, linkGuestWithEmail, isGuest } = useAuth();

  const [error, setError] = useState<string | null>(null);

  const wrap = async (fn: () => Promise<void>) => {
    try {
      setError(null);
      await fn();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleContinue = async () => {
    if (!displayName.trim()) {
      setError("Please enter a display name");
      return;
    }
    if (isGuest) {
      await wrap(() => linkGuestWithEmail("", "")); // placeholder; real linking handled in Login
      onComplete();
    } else {
      onComplete();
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
        <View style={styles.ribbon}>
          <Text style={styles.ribbonText}>SETUP PROFILE</Text>
        </View>
        <View style={styles.card}>
          <View style={styles.avatarSection}>
            <Text style={styles.sectionTitle}>Choose your avatar</Text>
            <FlatList
              data={AVATARS}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.avatarWrap,
                    selectedAvatar === item.index && styles.avatarSelected,
                  ]}
                  onPress={() => setSelectedAvatar(item.index)}
                >
                  <View style={[styles.avatarBg, { backgroundColor: item.color }]}>
                    <Text style={styles.avatarEmoji}>{item.emoji}</Text>
                  </View>
                </TouchableOpacity>
              )}
              keyExtractor={(item) => String(item.index)}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.avatarList}
            />
          </View>
          <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>Display name</Text>
            <TextInput
              placeholder="Enter your name"
              value={displayName}
              onChangeText={setDisplayName}
              style={styles.fieldInput}
              placeholderTextColor={colors.text.muted}
              autoCapitalize="words"
            />
          </View>
          {error ? (
            <View style={styles.errorWrap}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}
          <GameButton
            title="Continue"
            onPress={handleContinue}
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
  ribbon: {
    backgroundColor: colors.red,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    alignSelf: "flex-start",
    borderRadius: 4,
    marginBottom: spacing[5],
  },
  ribbonText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 20,
    color: colors.text.inverse,
    letterSpacing: 1,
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
  },
  sectionTitle: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 18,
    color: colors.text.primary,
    marginBottom: spacing[2],
  },
  avatarSection: {
    marginBottom: spacing[4],
  },
  avatarList: {
    paddingHorizontal: -spacing[2],
  },
  avatarWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: spacing[1],
  },
  avatarSelected: {
    borderWidth: 3,
    borderColor: colors.gold,
  },
  avatarBg: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarEmoji: {
    fontSize: 22,
  },
  fieldWrap: {
    marginBottom: spacing[3],
  },
  fieldLabel: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 13,
    color: colors.text.secondary,
    marginBottom: spacing[1],
  },
  fieldInput: {
    backgroundColor: colors.field,
    color: colors.text.inverse,
    padding: spacing[3],
    borderRadius: radii.sm,
    fontSize: 15,
    fontFamily: "Nunito_700Bold",
  },
  errorWrap: {
    marginBottom: spacing[3],
  },
  errorText: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 13,
    color: colors.error,
    marginBottom: spacing[2],
  },
});
