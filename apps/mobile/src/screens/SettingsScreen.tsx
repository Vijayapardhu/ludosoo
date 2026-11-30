import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import { colors, spacing, radii, typography } from "../theme";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const BACK_PATH = "M10 6l-6 6 6 6M4 12h10a6 6 0 0 1 6 6";
const CHEVRON_PATH = "M9 5l7 7-7 7";

export function SettingsScreen({
  onBack,
}: {
  onBack: () => void;
}): React.ReactNode {
  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#2A62D6", "#123C9C", "#0A2159"]}
        start={{ x: 0.25, y: 0.05 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.card}>
        <Text style={styles.badge}>SETTINGS</Text>
        <View style={styles.section}>
          <SettingsRow label="Sound effects" toggled />
          <SettingsRow label="Music" toggled />
          <SettingsRow label="Haptics" toggled />
          <SettingsRow label="Language: English" chevron />
          <SettingsRow label="Link Google account" chevron />
          <SettingsRow label="Terms and Privacy" chevron />
          <SettingsRow label="Version" value="1.0.0" />
        </View>
        <TouchableOpacity style={styles.btnSignOut} onPress={() => {}}>
          <Text style={styles.btnSignOutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity style={styles.backBtn} onPress={onBack}>
        <Svg
          width={30}
          height={30}
          viewBox="0 0 24 24"
          fill="none"
          stroke="#2B1A00"
          strokeWidth={3}
        >
          <Path d={BACK_PATH} />
        </Svg>
      </TouchableOpacity>
    </View>
  );
}

function SettingsRow({
  label,
  toggled,
  chevron,
  value,
}: {
  label: string;
  toggled?: boolean;
  chevron?: boolean;
  value?: string;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      {toggled ? (
        <View style={styles.toggle} />
      ) : chevron ? (
        <Svg
          width={20}
          height={20}
          viewBox="0 0 24 24"
          fill="none"
          stroke="#DCE8FF"
          strokeWidth={3}
        >
          <Path d={CHEVRON_PATH} />
        </Svg>
      ) : value ? (
        <Text style={styles.rowValue}>{value}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  card: {
    position: "absolute",
    top: 44,
    left: 16,
    right: 16,
    bottom: 96,
    borderRadius: 22,
    backgroundColor: "#173F9E",
    borderWidth: 3,
    borderColor: "#F5B82E",
    paddingTop: 38,
    paddingHorizontal: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 18,
  },
  badge: {
    position: "absolute",
    top: -19,
    left: SCREEN_WIDTH / 2,
    transform: [{ translateX: -SCREEN_WIDTH / 2 }],
    backgroundColor: "#D7263D",
    color: "#fff",
    paddingHorizontal: 34,
    paddingVertical: 5,
    borderRadius: 6,
    fontFamily: "LilitaOne_400Regular",
    fontSize: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  section: {
    gap: 8,
  },
  row: {
    height: 52,
    borderRadius: 16,
    backgroundColor: "#173F9E",
    borderWidth: 2,
    borderColor: "#4F7BE0",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 10,
    marginBottom: 8,
  },
  rowLabel: {
    fontSize: 17,
    fontWeight: "800",
    color: "#fff",
  },
  rowValue: {
    fontSize: 12,
    fontWeight: "800",
    color: "#DCE8FF",
  },
  toggle: {
    width: 48,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#22A858",
  },
  btnSignOut: {
    width: "100%",
    height: 48,
    borderRadius: 14,
    backgroundColor: "#0A1F57",
    borderWidth: 2,
    borderColor: "#FF6B7A",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10,
  },
  btnSignOutText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 19,
    letterSpacing: 0.5,
    color: "#FFB3BB",
  },
  backBtn: {
    position: "absolute",
    left: 16,
    bottom: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#E59A0B",
    borderWidth: 3,
    borderColor: "#fff3c4",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
});
