import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, spacing, radii } from "../theme";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

type Props = {
  onBack: () => void;
  onCreate: (rulesetId: string, playerCount: number) => void;
};

export function CreateRoomScreen({ onBack, onCreate }: Props): React.ReactNode {
  const [playerCount, setPlayerCount] = useState(4);

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#2A62D6", "#123C9C", "#0A2159"]}
        start={{ x: 0.25, y: 0.05 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient colors={["#1D52C9", "#0F2F82"]} style={styles.sheet} />
      <View style={styles.sheetContent}>
        <View style={styles.handle} />
        <Text style={styles.title}>ONLINE</Text>
        <Text style={styles.subtitle}>Players</Text>
        <View style={styles.playerRow}>
          {[2, 4, 5, 6].map((n) => (
            <TouchableOpacity
              key={n}
              style={[
                styles.playerChip,
                playerCount === n && styles.playerChipSelected,
              ]}
              onPress={() => setPlayerCount(n)}
            >
              <Text style={styles.playerChipText}>{n}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.note}>
          You are matched with online players. Online games have 2, 4, 5 or 6
          players.
        </Text>
        <TouchableOpacity
          style={styles.btnPlay}
          onPress={() => onCreate("classic-v1", playerCount)}
        >
          <Text style={styles.btnPlayText}>PLAY</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 3,
    borderTopColor: "#F5B82E",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: "#1D52C9",
    paddingTop: 44,
    paddingHorizontal: 16,
    paddingBottom: 30,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.45,
    shadowRadius: 24,
  },
  sheetContent: {
    flex: 1,
  },
  handle: {
    position: "absolute",
    top: 8,
    left: SCREEN_WIDTH / 2 - 22,
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#7FA4F5",
  },
  title: {
    position: "absolute",
    top: -19,
    left: SCREEN_WIDTH / 2,
    transform: [{ translateX: -SCREEN_WIDTH / 2 }],
    backgroundColor: "#D7263D",
    color: "#fff",
    paddingHorizontal: 32,
    paddingVertical: 5,
    borderRadius: 6,
    fontFamily: "LilitaOne_400Regular",
    fontSize: 22,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#DCE8FF",
    marginTop: 12,
    marginBottom: 6,
  },
  playerRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 10,
  },
  playerChip: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#173F9E",
    borderWidth: 2,
    borderColor: "#7FA4F5",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  playerChipSelected: {
    backgroundColor: "#E59A0B",
    borderColor: "#fff3c4",
  },
  playerChipText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 20,
    letterSpacing: 0.5,
    color: "#fff",
  },
  note: {
    fontSize: 12,
    fontWeight: "800",
    color: "#DCE8FF",
    marginBottom: 14,
  },
  btnPlay: {
    width: "100%",
    height: 56,
    marginTop: 18,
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
  btnPlayText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 24,
    letterSpacing: 0.5,
    color: "#2B1A00",
  },
});
