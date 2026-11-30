import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { useAuth } from "../auth/AuthContext";
import { colors, spacing, radii, typography } from "../theme";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const TROPHY_PATH = "M8 21h8M9 17h6v4H9z";
const GAMES_WON_PATH =
  "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H3v2a4 4 0 0 0 4 4M17 6h4v2a4 4 0 0 1-4 4";
const GAMES_LOST_PATH = "M12 21c1-1.5 2.5-2 4-2s3 .5 4 2M9 9.5h.01M15 9.5h.01";
const WIN_STREAK_PATH =
  "M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z";
const TOKENS_CAPTURED_PATH = "M12 1v4M12 19v4M1 12h4M19 12h4";
const TOKENS_LOST_PATH = "M14 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM8 16h12l4 16H4z";
const WIN_RATE_PATH = "M4 20V10M10 20V4M16 20v-8M22 20H2";

type StatRow = {
  icon: string;
  label: string;
  color: string;
  value: string;
};

const STAT_ROWS: StatRow[] = [
  {
    icon: GAMES_WON_PATH,
    label: "GAMES WON",
    color: "#FFD34D",
    value: "-",
  },
  {
    icon: GAMES_LOST_PATH,
    label: "GAMES LOST",
    color: "#B9CBF5",
    value: "-",
  },
  {
    icon: WIN_STREAK_PATH,
    label: "WIN STREAK",
    color: "#FF9A3C",
    value: "-",
  },
  {
    icon: TOKENS_CAPTURED_PATH,
    label: "TOKENS CAPTURED",
    color: "#7CE3A1",
    value: "-",
  },
  {
    icon: TOKENS_LOST_PATH,
    label: "TOKENS LOST",
    color: "#FF8A96",
    value: "-",
  },
  {
    icon: WIN_RATE_PATH,
    label: "WIN RATE",
    color: "#9CC2FF",
    value: "-",
  },
];

export function ProfileScreen({
  onBack,
}: {
  onBack: () => void;
}): React.ReactNode {
  const { user, signOut } = useAuth();

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#2A62D6", "#123C9C", "#0A2159"]}
        start={{ x: 0.25, y: 0.05 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.card}>
        <Text style={styles.badge}>PROFILE</Text>
        <View style={styles.avatarWrap}>
          <View style={styles.avatarOuter}>
            <Svg width={52} height={60} viewBox="0 0 28 34">
              <Path
                d="M14 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM8 16h12l4 16H4z"
                fill="#fff"
                stroke="#7A2A10"
                strokeWidth={2}
              />
            </Svg>
            <TouchableOpacity style={styles.editAvatar} onPress={() => {}}>
              <Svg
                width={16}
                height={16}
                viewBox="0 0 24 24"
                fill="none"
                stroke="#fff"
                strokeWidth={2.4}
              >
                <Path d="M4 20l4-1L19 8l-3-3L5 16z" />
              </Svg>
            </TouchableOpacity>
          </View>
          <View style={styles.infoWrap}>
            <Text style={styles.displayName}>Pardhu</Text>
            <View style={styles.statusWrap}>
              <Text style={styles.statusPlaceholder}>Add your status...</Text>
              <TouchableOpacity style={styles.editStatus} onPress={() => {}}>
                <Svg
                  width={14}
                  height={14}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#fff"
                  strokeWidth={2.4}
                >
                  <Path d="M4 20l4-1L19 8l-3-3L5 16z" />
                </Svg>
              </TouchableOpacity>
            </View>
          </View>
        </View>
        <View style={styles.levelWrap}>
          <Svg
            width={34}
            height={34}
            viewBox="0 0 24 24"
            fill="#FFD34D"
            stroke="#7A4A00"
            strokeWidth={1.5}
          >
            <Path d={TROPHY_PATH} />
          </Svg>
          <View style={styles.levelBar}>
            <View style={styles.levelBarFill} />
            <Text style={styles.levelText}>Level 1 · 0 / 180</Text>
          </View>
        </View>

        {STAT_ROWS.map((row) => (
          <View key={row.label} style={styles.statRow}>
            <View style={[styles.statIcon, { borderColor: row.color }]}>
              <Svg
                width={18}
                height={18}
                viewBox="0 0 24 24"
                fill="none"
                stroke={row.color}
                strokeWidth={2}
              >
                <Path d={row.icon} />
              </Svg>
            </View>
            <Text style={styles.statLabel}>{row.label}</Text>
            <Text style={styles.statValue}>{row.value}</Text>
          </View>
        ))}

        <View style={styles.buttonRow1}>
          <TouchableOpacity
            style={[styles.btn, styles.btnGold]}
            onPress={() => {}}
          >
            <Text style={styles.btnText}>Edit Profile</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btn, styles.btnBlue]}
            onPress={() => {}}
          >
            <Text style={styles.btnText}>Link Google</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.buttonRow2}>
          <TouchableOpacity
            style={[styles.btn, styles.btnBlue]}
            onPress={() => {}}
          >
            <Text style={styles.btnText}>Copy Player ID</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btn, styles.btnRed]}
            onPress={() => void signOut()}
          >
            <Text style={styles.btnText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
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
          <Path d="M10 6l-6 6 6 6M4 12h10a6 6 0 0 1 6 6" />
        </Svg>
      </TouchableOpacity>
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
    paddingTop: 34,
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
  avatarWrap: {
    flexDirection: "row",
    gap: 14,
    alignItems: "center",
    height: 100,
    marginBottom: 12,
  },
  avatarOuter: {
    width: 92,
    height: 92,
    borderRadius: 20,
    borderWidth: 4,
    borderColor: "#F5B82E",
    backgroundColor: "#E85D3A",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  editAvatar: {
    position: "absolute",
    right: -10,
    bottom: -10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#2F6BEA",
    borderWidth: 2,
    borderColor: "#F5B82E",
    alignItems: "center",
    justifyContent: "center",
  },
  infoWrap: {
    flex: 1,
    minWidth: 0,
  },
  displayName: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 26,
    lineHeight: 28,
    color: "#FFD34D",
  },
  statusWrap: {
    marginTop: 6,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#F4F7FF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
  },
  statusPlaceholder: {
    fontSize: 13,
    fontWeight: "800",
    color: "#4A5A80",
  },
  editStatus: {
    width: 26,
    height: 26,
    borderRadius: 7,
    backgroundColor: "#2F6BEA",
    alignItems: "center",
    justifyContent: "center",
  },
  levelWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
    marginBottom: 12,
  },
  levelBar: {
    flex: 1,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#0A1F57",
    borderWidth: 2,
    borderColor: "#F5B82E",
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  levelBarFill: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: "4%",
    backgroundColor: "#F5B82E",
    borderRadius: 11,
  },
  levelText: {
    position: "relative",
    fontFamily: "LilitaOne_400Regular",
    fontSize: 15,
    lineHeight: 22,
    color: "#fff",
  },
  statRow: {
    height: 44,
    borderRadius: 22,
    backgroundColor: "#173F9E",
    borderWidth: 2,
    borderColor: "#4F7BE0",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 6,
    marginBottom: 6,
  },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#0A1F57",
    borderWidth: 2,
    borderColor: "#4F7BE0",
    alignItems: "center",
    justifyContent: "center",
  },
  statLabel: {
    flex: 1,
    fontFamily: "LilitaOne_400Regular",
    fontSize: 16,
    letterSpacing: 0.5,
    color: "#fff",
  },
  statValue: {
    minWidth: 64,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#0A1F57",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "LilitaOne_400Regular",
    fontSize: 18,
    color: "#FFD34D",
  },
  buttonRow1: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  buttonRow2: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
  },
  btn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  btnGold: {
    backgroundColor: "#E59A0B",
    borderWidth: 3,
    borderColor: "#fff3c4",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  btnBlue: {
    backgroundColor: "#173F9E",
    borderWidth: 2,
    borderColor: "#7FA4F5",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  btnRed: {
    backgroundColor: "#0A1F57",
    borderWidth: 2,
    borderColor: "#FF6B7A",
  },
  btnText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 16,
    color: "#2B1A00",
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
