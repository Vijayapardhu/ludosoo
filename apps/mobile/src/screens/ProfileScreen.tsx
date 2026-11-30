import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useAuth } from "../auth/AuthContext";
import { ScreenBackground } from "../components/ScreenBackground";
import { GameButton } from "../components/ui/GameButton";
import { Avatar } from "../components/ui/Avatar";
import { colors, spacing, typography } from "../theme";

type Props = { onBack: () => void };

export function ProfileScreen({ onBack }: Props) {
  const { user, isGuest, signOut } = useAuth();
  return (
    <ScreenBackground>
      <View style={styles.root}>
        <Text style={styles.title}>Profile</Text>
        <View style={styles.card}>
          <Avatar index={0} size={80} />
          <Text style={styles.name}>
            {user?.email ?? (isGuest ? "Guest" : "Player")}
          </Text>
          <Text style={styles.sub}>Level 1</Text>
        </View>
        <GameButton title="Back" onPress={onBack} />
        <GameButton
          title="Sign out"
          variant="danger"
          onPress={() => void signOut()}
        />
      </View>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    padding: spacing[5],
    gap: spacing[4],
    justifyContent: "center",
  },
  title: { ...typography.h1, color: colors.text.primary, textAlign: "center" },
  card: {
    alignItems: "center",
    gap: spacing[2],
    padding: spacing[5],
    backgroundColor: colors.card.bg,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.gold,
  },
  name: { ...typography.h2, color: colors.text.primary },
  sub: { ...typography.body, color: colors.text.secondary },
});
