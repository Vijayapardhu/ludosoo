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
import { colors, spacing, radii, typography } from "../theme";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const CROWN_PATH = "M3 8l4 4 5-7 5 7 4-4-2 11H5z";
const TROPHY_PATH =
  "M7 3h10v5a5 5 0 0 1-10 0zM7 5H3v2a4 4 0 0 0 4 4M17 5h4v2a4 4 0 0 1-4 4M12 13v4M8 21h8M9 17h6v4H9z";

type Standing = {
  place: number;
  name: string;
  color: string;
  home: string;
  isUser: boolean;
};

type Props = {
  standings: Standing[];
  onRematch: () => void;
  onHome: () => void;
};

export function ResultScreen({
  standings,
  onRematch,
  onHome,
}: Props): React.ReactNode {
  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#2A62D6", "#123C9C", "#0A2159"]}
        start={{ x: 0.25, y: 0.05 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.card}>
        <Text style={styles.badge}>YOU WIN</Text>
        <View style={styles.trophyWrap}>
          <Svg
            width={110}
            height={110}
            viewBox="0 0 24 24"
            fill="#FFD34D"
            stroke="#7A4A00"
            strokeWidth={1.2}
          >
            <Path d={TROPHY_PATH} />
          </Svg>
        </View>
        <Text style={styles.standingsLabel}>Final standings</Text>
        {standings.map((s) => (
          <View
            key={s.place}
            style={[styles.standingRow, s.isUser && styles.standingRowUser]}
          >
            <Text style={styles.place}>{s.place}</Text>
            <View style={[styles.avatar, { backgroundColor: s.color }]}>
              <Svg width={20} height={24} viewBox="0 0 28 34">
                <Path
                  d="M14 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM8 16h12l4 16H4z"
                  fill="#fff"
                />
              </Svg>
            </View>
            <Text style={styles.name}>{s.name}</Text>
            <View style={styles.statusWrap}>
              <Text style={[styles.statusText, s.isUser && styles.statusOk]}>
                {s.home}
              </Text>
            </View>
          </View>
        ))}
      </View>
      <View style={styles.bottomWrap}>
        <TouchableOpacity style={styles.btnRematch} onPress={onRematch}>
          <Text style={styles.btnRematchText}>REMATCH</Text>
        </TouchableOpacity>
        <View style={styles.secondaryRow}>
          <TouchableOpacity style={styles.btnSecondary} onPress={() => {}}>
            <Text style={styles.btnSecondaryText}>Fairness Report</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.btnSecondary} onPress={onHome}>
            <Text style={styles.btnSecondaryText}>Home</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  card: {
    position: "absolute",
    left: 16,
    right: 16,
    top: 70,
    bottom: 150,
    borderRadius: 22,
    backgroundColor: "#173F9E",
    borderWidth: 3,
    borderColor: "#F5B82E",
    paddingTop: 40,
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
  trophyWrap: {
    alignItems: "center",
    height: 120,
    justifyContent: "center",
  },
  standingsLabel: {
    fontSize: 13,
    fontWeight: "800",
    color: "#DCE8FF",
    marginBottom: 8,
    textAlign: "center",
  },
  standingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 16,
    backgroundColor: "#173F9E",
    borderWidth: 2,
    borderColor: "#4F7BE0",
    marginBottom: 6,
  },
  standingRowUser: {
    borderColor: "#F5B82E",
  },
  place: {
    width: 30,
    fontFamily: "LilitaOne_400Regular",
    fontSize: 24,
    color: "#FFD34D",
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 3,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    flex: 1,
    fontFamily: "LilitaOne_400Regular",
    fontSize: 19,
    letterSpacing: 0.5,
    color: "#fff",
  },
  statusWrap: {
    alignItems: "flex-end",
  },
  statusText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#DCE8FF",
  },
  statusOk: {
    color: "#fff",
  },
  bottomWrap: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 28,
    gap: 12,
  },
  btnRematch: {
    width: "100%",
    height: 56,
    borderRadius: 14,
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
  btnRematchText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 24,
    letterSpacing: 0.5,
    color: "#2B1A00",
  },
  secondaryRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  btnSecondary: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: "#173F9E",
    borderWidth: 2,
    borderColor: "#7FA4F5",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  btnSecondaryText: {
    fontSize: 19,
    fontWeight: "800",
    color: "#fff",
  },
});
