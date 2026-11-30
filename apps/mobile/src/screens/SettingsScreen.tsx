import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path } from "react-native-svg";
import Haptics, { ImpactFeedbackStyle } from "expo-haptics";
import { GameButton } from "../components/ui/GameButton";
import { colors, spacing, typography, radii } from "../theme";

export function SettingsScreen({
  onBack,
}: {
  onBack: () => void;
}): React.ReactNode {
  const [sound, setSound] = useState(true);
  const [haptics, setHaptics] = useState(true);

  const toggleSound = async () => {
    const next = !sound;
    setSound(next);
    if (next) {
      await Haptics.impactAsync(ImpactFeedbackStyle.Light);
    }
  };

  const toggleHaptics = async () => {
    setHaptics((prev) => {
      const next = !prev;
      if (next) {
        void Haptics.impactAsync(ImpactFeedbackStyle.Light);
      }
      return next;
    });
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
          <Text style={styles.title}>Settings</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Audio</Text>
          <SettingRow
            label="Sound effects"
            subtitle="Tap sounds and match audio"
            value={sound}
            onToggle={toggleSound}
          />
          <SettingRow
            label="Haptics"
            subtitle="Vibration on roll and move"
            value={haptics}
            onToggle={toggleHaptics}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Account</Text>
          <SettingRow
            label="FCM Token"
            subtitle="Copy device push token"
            onPress={() => {}}
            accessory={true}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>About</Text>
          <SettingRow
            label="Version"
            subtitle="v1.0.0 · Android"
            accessory={true}
          />
          <SettingRow
            label="Ludosoo Team"
            subtitle="A fair dice strategy game"
            onPress={() => {}}
            accessory={true}
          />
        </View>
      </View>
    </View>
  );
}

function SettingRow({
  label,
  subtitle,
  value,
  onToggle,
  onPress,
  accessory,
}: {
  label: string;
  subtitle?: string;
  value?: boolean;
  onToggle?: () => void;
  onPress?: () => void;
  accessory?: boolean;
}) {
  return (
    <TouchableOpacity
      style={styles.row}
      onPress={onPress ?? (onToggle ? onToggle : undefined)}
      accessible
      accessibilityRole="button"
    >
      <View style={styles.rowContent}>
        <View>
          <Text style={styles.rowLabel}>{label}</Text>
          {subtitle && <Text style={styles.rowSub}>{subtitle}</Text>}
        </View>
        {accessory ? (
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={colors.text.muted} strokeWidth={2}>
            <Path d="M9 6l6 6M15 6l-6 6M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
          </Svg>
        ) : value !== undefined ? (
          <TouchableOpacity style={[styles.toggle, value && styles.toggleOn]}>
            <View style={styles.toggleKnob} />
          </TouchableOpacity>
        ) : null}
      </View>
    </TouchableOpacity>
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
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  rowContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flex: 1,
  },
  rowLabel: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 15,
    color: colors.text.primary,
  },
  rowSub: {
    fontSize: 12,
    color: colors.text.muted,
    fontFamily: "Nunito_700Bold",
  },
  toggle: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.border.subtle,
    borderWidth: 2,
    borderColor: colors.gold,
  },
  toggleOn: {
    backgroundColor: colors.gold,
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
