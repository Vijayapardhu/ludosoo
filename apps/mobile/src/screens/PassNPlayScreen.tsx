import React, { useState, useEffect, useCallback } from "react";
import { PassNPlayGame } from "./PassNPlayGame";
import {
  listSavedGames,
  deleteSavedGame,
  parseSavedMatch,
  type SavedGame,
} from "../offline/passNPlaySave";
import type { MatchState } from "@ludo/game-engine";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle } from "react-native-svg";
import { colors, spacing, radii } from "../theme";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

type Props = { onBack: () => void };

export function PassNPlayScreen({ onBack }: Props): React.ReactNode {
  const [mode, setMode] = useState("Classic");
  const [players, setPlayers] = useState(4);
  const [names, setNames] = useState([
    "Player 1",
    "Player 2",
    "Player 3",
    "Player 4",
  ]);
  const [started, setStarted] = useState(false);
  const [saved, setSaved] = useState<SavedGame[]>([]);
  const [resumeState, setResumeState] = useState<MatchState | null>(null);
  const [resumeNames, setResumeNames] = useState<string[]>([]);

  const refreshSaved = useCallback(() => {
    void listSavedGames().then(setSaved);
  }, []);

  useEffect(() => {
    refreshSaved();
  }, [refreshSaved]);

  const PLAYER_COLORS = ["#E53946", "#22A858", "#FFD21F", "#2BA3F5"];

  if (started) {
    const gamePlayers = names
      .slice(0, players)
      .map((n, i) => n.trim() || `Player ${i + 1}`);
    return (
      <PassNPlayGame
        players={resumeState ? resumeNames : gamePlayers}
        initialState={resumeState ?? undefined}
        onExit={() => {
          setStarted(false);
          setResumeState(null);
          refreshSaved();
        }}
      />
    );
  }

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
        <Text style={styles.title}>PASS N PLAY</Text>
        <Text style={styles.label}>Mode</Text>
        <View style={styles.row}>
          <Chip
            selected={mode === "Classic"}
            label="Classic"
            onPress={() => setMode("Classic")}
          />
          <Chip
            selected={mode === "Team Up"}
            label="Team Up"
            onPress={() => setMode("Team Up")}
          />
          <Chip
            selected={mode === "Quick"}
            label="Quick"
            onPress={() => setMode("Quick")}
          />
        </View>
        <Text style={styles.label}>Players</Text>
        <View style={styles.row}>
          {[2, 3, 4, 5, 6].map((n) => (
            <Chip
              key={n}
              selected={players === n}
              label={String(n)}
              onPress={() => setPlayers(n)}
            />
          ))}
        </View>
        <Text style={styles.note}>
          Team Up needs 4 or 6 players. Quick: first token home wins.
        </Text>
        <Text style={styles.label}>Player names</Text>
        {Array.from({ length: players }).map((_, i) => (
          <View key={i} style={styles.nameRow}>
            <View
              style={[styles.avatarDot, { backgroundColor: PLAYER_COLORS[i] }]}
            >
              <SvgCircle />
            </View>
            <TextInput
              placeholder={`Player ${i + 1}`}
              value={names[i] ?? ""}
              onChangeText={(t) => {
                const next = [...names];
                while (next.length < players)
                  next.push(`Player ${next.length + 1}`);
                next[i] = t;
                setNames(next);
              }}
              style={styles.nameInput}
              placeholderTextColor={colors.text.muted}
            />
          </View>
        ))}
        <TouchableOpacity
          style={styles.btnStart}
          onPress={() => {
            setResumeState(null);
            setStarted(true);
          }}
        >
          <Text style={styles.btnStartText}>START</Text>
        </TouchableOpacity>

        {saved.length > 0 && (
          <View style={{ marginTop: 14, width: "100%" }}>
            <Text style={styles.label}>Saved games (offline)</Text>
            {saved.map((g) => (
              <View key={g.id} style={styles.savedRow}>
                <TouchableOpacity
                  style={{ flex: 1 }}
                  onPress={() => {
                    const ms = parseSavedMatch(g.matchStateJson);
                    if (ms) {
                      setResumeState(ms);
                      setResumeNames(g.playerNames);
                      setStarted(true);
                    }
                  }}
                >
                  <Text style={styles.savedName}>{g.id}</Text>
                  <Text style={styles.savedMeta}>
                    {g.playerNames.join(", ")}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.savedDel}
                  onPress={async () => {
                    setSaved(await deleteSavedGame(g.id));
                  }}
                >
                  <Text style={styles.savedDelText}>Delete</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

function SvgCircle() {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16">
      <Circle cx="8" cy="8" r="7" />
    </Svg>
  );
}

function Chip({
  selected,
  label,
  onPress,
}: {
  selected: boolean;
  label: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.chip, selected && styles.chipSelected]}
      onPress={onPress}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
        {label}
      </Text>
    </TouchableOpacity>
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
  sheetContent: { flex: 1 },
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
  label: {
    fontSize: 13,
    fontWeight: "800",
    color: "#DCE8FF",
    marginTop: 12,
    marginBottom: 6,
  },
  row: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 10,
  },
  chip: {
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
  chipSelected: {
    backgroundColor: "#E59A0B",
    borderColor: "#fff3c4",
  },
  chipText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 20,
    color: "#fff",
  },
  chipTextSelected: {
    color: "#2B1A00",
  },
  note: {
    fontSize: 12,
    fontWeight: "800",
    color: "#DCE8FF",
    marginTop: 10,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
  },
  avatarDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  nameInput: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    backgroundColor: "#F4F7FF",
    color: "#4A5A80",
    paddingHorizontal: 12,
    fontWeight: "800",
    fontSize: 15,
  },
  btnStart: {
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
  btnStartText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 24,
    letterSpacing: 0.5,
    color: "#2B1A00",
  },
  savedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#173F9E",
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#7FA4F5",
    padding: 10,
    marginTop: 8,
  },
  savedName: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 15,
    color: "#FFD34D",
  },
  savedMeta: {
    color: "#DCE8FF",
    fontSize: 11,
    fontWeight: "700",
    marginTop: 2,
  },
  savedDel: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#FF8A96",
  },
  savedDelText: { color: "#FF8A96", fontWeight: "800", fontSize: 12 },
});
