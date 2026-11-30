import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Rect, Path } from "react-native-svg";
import { useAuth } from "../auth/AuthContext";
import { GameButton } from "../components/ui/GameButton";
import { Avatar } from "../components/ui/Avatar";
import { colors, spacing, typography, radii } from "../theme";

type Props = { onBack: () => void };

export function ProfileScreen({ onBack }: Props) {
  const { user, isGuest, signOut } = useAuth();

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
          <Text style={styles.title}>Profile</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.avatarWrap}>
            <Avatar index={0} size={88} />
          </View>
          <Text style={styles.name}>
            {isGuest ? "Guest" : user?.email ?? "Player"}
          </Text>
          <Text style={styles.level}>
            Level {isGuest ? "1" : "1"} · {isGuest ? "Guest" : "Player"}
          </Text>
          <View style={styles.statsRow}>
            <StatBlock label="Matches" value="0" />
            <StatBlock label="Wins" value="0" />
            <StatBlock label="Win Rate" value="—%" />
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.settingsRow}>
            <Text style={styles.settingsLabel}>Sound</Text>
            <TouchableOpacity style={styles.toggle} onPress={() => {}}>
              <View style={styles.toggleKnob} />
            </TouchableOpacity>
          </View>
          <View style={styles.settingsRow}>
            <Text style={styles.settingsLabel}>Haptics</Text>
            <TouchableOpacity style={styles.toggle} onPress={() => {}}>
              <View style={styles.toggleKnob} />
            </TouchableOpacity>
          </View>
          <View style={styles.settingsRow}>
            <Text style={styles.settingsLabel}>FCM Token</Text>
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={colors.text.muted} strokeWidth={2}>
              <Path d="M9 6l6 6M15 6l-6 6M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
            </Svg>
          </View>
        </View>

        <GameButton
          title="Sign out"
          variant="danger"
          onPress={() => void signOut()}
        />
      </View>
    </View>
  );
}

function StatBlock({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statBlock}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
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
  avatarWrap: {
    alignItems: "center",
    marginBottom: spacing[3],
  },
  name: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 26,
    color: colors.text.primary,
    textAlign: "center",
    marginBottom: spacing[1],
  },
  level: {
    fontFamily: "Nunito_700Bold",
    fontSize: 14,
    color: colors.text.secondary,
    textAlign: "center",
    marginBottom: spacing[4],
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  statBlock: {
    flex: 1,
    alignItems: "center",
  },
  statLabel: {
    fontSize: 11,
    color: colors.text.muted,
    fontFamily: "Nunito_700Bold",
    marginBottom: spacing[1],
  },
  statValue: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.text.primary,
    fontFamily: "Nunito_800ExtraBold",
  },
  settingsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  settingsLabel: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 14,
    color: colors.text.primary,
  },
  toggle: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.border.subtle,
    borderWidth: 2,
    borderColor: colors.gold,
  },
  toggleKnob: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#fff",
    position: "absolute",
    left: 2,
    top: 2,
  },
});
