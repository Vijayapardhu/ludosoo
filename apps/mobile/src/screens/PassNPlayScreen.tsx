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
  ScrollView,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors } from "../theme";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

type Props = {
  onBack: () => void;
  initialMode?: Mode;
  initialPlayers?: number;
  initialStep?: "setup" | "lobby";
};
type Mode = "quick" | "teamup";

const SEAT_COLORS = [
  "#E53946",
  "#2BA3F5",
  "#22A858",
  "#FFD21F",
  "#9B5DE5",
  "#FF9A3C",
];

export function PassNPlayScreen({
  onBack,
  initialMode = "quick",
  initialPlayers = 4,
  initialStep = "setup",
}: Props): React.ReactNode {
  const [step, setStep] = useState<"setup" | "lobby">(initialStep);
  const [mode, setMode] = useState<Mode>(initialMode);
  const [players, setPlayers] = useState(initialPlayers);
  const [names, setNames] = useState<string[]>([
    "Player 1",
    "Player 2",
    "Player 3",
    "Player 4",
    "Player 5",
    "Player 6",
  ]);
  const [seatColors, setSeatColors] = useState<string[]>([...SEAT_COLORS]);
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

  const chooseMode = (m: Mode) => {
    setMode(m);
    if (m === "teamup" && players !== 4 && players !== 6) setPlayers(4);
  };

  const pickColor = (seat: number, color: string) => {
    setSeatColors((prev) => {
      const next = [...prev];
      // swap if another seat already has this colour
      const other = next.findIndex(
        (c, i) => i !== seat && i < players && c === color,
      );
      if (other >= 0) next[other] = next[seat];
      next[seat] = color;
      return next;
    });
  };

  if (started) {
    const gamePlayers = names
      .slice(0, players)
      .map((n, i) => n.trim() || `Player ${i + 1}`);
    return (
      <PassNPlayGame
        players={resumeState ? resumeNames : gamePlayers}
        seatColors={seatColors.slice(0, players)}
        initialState={resumeState ?? undefined}
        onExit={() => {
          setStarted(false);
          setResumeState(null);
          setStep("setup");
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
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <Text style={styles.title}>PASS N PLAY</Text>

        <ScrollView
          contentContainerStyle={styles.sheetContent}
          showsVerticalScrollIndicator={false}
        >
          {step === "setup" ? (
            <>
              <Text style={styles.stepTag}>1 · MODE & PLAYERS</Text>
              <Text style={styles.label}>Mode</Text>
              <View style={styles.row}>
                <Chip
                  selected={mode === "quick"}
                  label="Quick"
                  onPress={() => chooseMode("quick")}
                />
                <Chip
                  selected={mode === "teamup"}
                  label="Team Up"
                  onPress={() => chooseMode("teamup")}
                />
              </View>
              <Text style={styles.label}>Players</Text>
              <View style={styles.row}>
                {[2, 3, 4, 5, 6].map((n) => {
                  const disabled = mode === "teamup" && n !== 4 && n !== 6;
                  return (
                    <Chip
                      key={n}
                      selected={players === n}
                      disabled={disabled}
                      label={String(n)}
                      onPress={() => setPlayers(n)}
                    />
                  );
                })}
              </View>
              <Text style={styles.note}>
                {mode === "quick"
                  ? "Quick: first token home wins."
                  : "Team Up: 4 or 6 players, partners alternate seats."}
              </Text>
              <TouchableOpacity
                style={styles.btnStart}
                onPress={() => setStep("lobby")}
              >
                <Text style={styles.btnStartText}>NEXT — LOBBY</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.stepTag}>
                2 · LOBBY · {mode === "quick" ? "QUICK" : "TEAM UP"}
              </Text>
              <Text style={styles.label}>Names & colours</Text>
              {Array.from({ length: players }).map((_, i) => (
                <View key={i} style={styles.playerCard}>
                  <View
                    style={[
                      styles.avatarDot,
                      { backgroundColor: seatColors[i] },
                    ]}
                  />
                  <TextInput
                    placeholder={`Player ${i + 1}`}
                    value={names[i] ?? ""}
                    onChangeText={(t) => {
                      const next = [...names];
                      next[i] = t;
                      setNames(next);
                    }}
                    style={styles.nameInput}
                    placeholderTextColor={colors.text.muted}
                  />
                  <View style={styles.swatchRow}>
                    {SEAT_COLORS.map((c) => (
                      <TouchableOpacity
                        key={c}
                        onPress={() => pickColor(i, c)}
                        style={[
                          styles.swatch,
                          { backgroundColor: c },
                          seatColors[i] === c && styles.swatchActive,
                        ]}
                      />
                    ))}
                  </View>
                </View>
              ))}
              <View style={styles.navRow}>
                <TouchableOpacity
                  style={styles.btnBack}
                  onPress={() =>
                    initialStep === "lobby" ? onBack() : setStep("setup")
                  }
                >
                  <Text style={styles.btnBackText}>BACK</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.btnStartFlex}
                  onPress={() => {
                    setResumeState(null);
                    setStarted(true);
                  }}
                >
                  <Text style={styles.btnStartText}>START</Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          {saved.length > 0 && (
            <View style={{ marginTop: 18, width: "100%" }}>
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

          <TouchableOpacity style={styles.linkBack} onPress={onBack}>
            <Text style={styles.linkBackText}>← Back</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </View>
  );
}

function Chip({
  selected,
  label,
  onPress,
  disabled,
}: {
  selected: boolean;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <TouchableOpacity
      disabled={disabled}
      style={[
        styles.chip,
        selected && styles.chipSelected,
        disabled && styles.chipDisabled,
      ]}
      onPress={onPress}
    >
      <Text
        style={[
          styles.chipText,
          selected && styles.chipTextSelected,
          disabled && styles.chipTextDisabled,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  sheet: {
    flex: 1,
    marginTop: 40,
    borderTopWidth: 3,
    borderTopColor: "#F5B82E",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: "#1D52C9",
    paddingTop: 28,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  sheetContent: { paddingBottom: 30 },
  handle: {
    position: "absolute",
    top: 8,
    alignSelf: "center",
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#7FA4F5",
    left: SCREEN_WIDTH / 2 - 22,
  },
  title: {
    alignSelf: "center",
    backgroundColor: "#D7263D",
    color: "#fff",
    paddingHorizontal: 32,
    paddingVertical: 5,
    borderRadius: 6,
    fontFamily: "LilitaOne_400Regular",
    fontSize: 22,
    marginBottom: 10,
  },
  stepTag: {
    color: "#FFD34D",
    fontFamily: "LilitaOne_400Regular",
    fontSize: 14,
    letterSpacing: 1,
    marginTop: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: "800",
    color: "#DCE8FF",
    marginTop: 12,
    marginBottom: 6,
  },
  row: { flexDirection: "row", gap: 10, marginBottom: 10 },
  chip: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#173F9E",
    borderWidth: 2,
    borderColor: "#7FA4F5",
    alignItems: "center",
    justifyContent: "center",
  },
  chipSelected: { backgroundColor: "#E59A0B", borderColor: "#fff3c4" },
  chipDisabled: { opacity: 0.35 },
  chipText: { fontFamily: "LilitaOne_400Regular", fontSize: 20, color: "#fff" },
  chipTextSelected: { color: "#2B1A00" },
  chipTextDisabled: { color: "#9CC2FF" },
  note: { fontSize: 12, fontWeight: "800", color: "#DCE8FF", marginTop: 10 },
  playerCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#173F9E",
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#4F7BE0",
    padding: 8,
    marginBottom: 8,
    flexWrap: "wrap",
  },
  avatarDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#fff",
  },
  nameInput: {
    flex: 1,
    minWidth: 90,
    height: 42,
    borderRadius: 10,
    backgroundColor: "#F4F7FF",
    color: "#2B1A00",
    paddingHorizontal: 10,
    fontWeight: "800",
    fontSize: 14,
  },
  swatchRow: {
    flexDirection: "row",
    gap: 6,
    width: "100%",
    justifyContent: "center",
    marginTop: 4,
  },
  swatch: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: "#ffffff55",
  },
  swatchActive: { borderColor: "#fff", transform: [{ scale: 1.15 }] },
  navRow: { flexDirection: "row", gap: 10, marginTop: 16 },
  btnBack: {
    height: 56,
    paddingHorizontal: 20,
    borderRadius: 14,
    backgroundColor: "#173F9E",
    borderWidth: 3,
    borderColor: "#7FA4F5",
    alignItems: "center",
    justifyContent: "center",
  },
  btnBackText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 18,
    color: "#fff",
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
  },
  btnStartFlex: {
    flex: 1,
    height: 56,
    borderRadius: 14,
    backgroundColor: "#E59A0B",
    borderWidth: 3,
    borderColor: "#fff3c4",
    alignItems: "center",
    justifyContent: "center",
  },
  btnStartText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 22,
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
  linkBack: { alignSelf: "center", marginTop: 18, padding: 8 },
  linkBackText: { color: "#B9CBF5", fontWeight: "800", fontSize: 13 },
});
