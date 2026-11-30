import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ScrollView,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  createMatch,
  applyRoll,
  applyMove,
  legalMoves,
  BASE_PROGRESS,
  type MatchState,
  type RulesetId,
} from "@ludo/game-engine";
import {
  saveGame,
  serializeMatchForSave,
  defaultSaveId,
} from "../offline/passNPlaySave";

const PLAYER_COLORS = [
  "#E53946",
  "#22A858",
  "#FFD21F",
  "#2BA3F5",
  "#9B5DE5",
  "#FF9A3C",
];

type Props = {
  players: string[];
  rulesetId?: RulesetId;
  initialState?: MatchState;
  onExit: () => void;
};

export function PassNPlayGame({
  players,
  rulesetId = "classic-v1",
  initialState,
  onExit,
}: Props): React.ReactNode {
  const [state, setState] = useState<MatchState | null>(() => {
    if (initialState) return initialState;
    const result = createMatch({ rulesetId, playerIds: players });
    return result.ok ? result.value : null;
  });
  const [roll, setRoll] = useState<number | null>(null);
  const [savedNote, setSavedNote] = useState<string | null>(null);

  const currentSeat = state?.turn.seat ?? 0;
  const currentName = players[currentSeat] ?? `Player ${currentSeat + 1}`;
  const phase = state?.turn.phase ?? "ROLL";
  const totalDistance = 57; // classic totalDistance; rendered as a simple progress meter

  const moves =
    state && phase === "MOVE" && roll !== null
      ? legalMoves(state, currentSeat, roll)
      : [];

  const doRoll = useCallback(() => {
    if (!state || phase !== "ROLL" || state.status !== "IN_PROGRESS") return;
    const value = 1 + Math.floor(Math.random() * 6); // offline dice
    const result = applyRoll(state, {
      type: "ROLL",
      seat: currentSeat,
      roll: value,
    });
    if (!result.ok) return;
    setRoll(value);
    setState(result.value);
    setSavedNote(null);
  }, [state, phase, currentSeat]);

  const doMove = useCallback(
    (tokenId: number) => {
      if (!state) return;
      const result = applyMove(state, {
        type: "MOVE",
        seat: currentSeat,
        tokenId,
      });
      if (!result.ok) return;
      setState(result.value);
      setRoll(null);
      setSavedNote(null);
    },
    [state, currentSeat],
  );

  const [showSavePanel, setShowSavePanel] = useState(false);
  const [saveId, setSaveId] = useState(defaultSaveId());

  const openSavePanel = useCallback(() => {
    setSaveId(defaultSaveId());
    setShowSavePanel(true);
  }, []);

  const confirmSave = useCallback(async () => {
    if (!state) return onExit();
    await saveGame({
      id: saveId.trim() || defaultSaveId(),
      matchStateJson: serializeMatchForSave(state),
      playerNames: players,
    });
    onExit();
  }, [state, players, onExit, saveId]);

  if (!state) {
    return (
      <View style={styles.root}>
        <Text style={styles.err}>Could not start game.</Text>
      </View>
    );
  }

  const finished = state.status !== "IN_PROGRESS";

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#2A62D6", "#123C9C", "#0A2159"]}
        start={{ x: 0.25, y: 0.05 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={openSavePanel}>
          <Text style={styles.backText}>✕</Text>
        </TouchableOpacity>
        <Text style={styles.title}>PASS N PLAY</Text>
        <View style={{ width: 44 }} />
      </View>

      {/* Players */}
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 12,
          paddingBottom: 12,
        }}
      >
        {state.players.map((p, i) => {
          const name = players[p.seat] ?? `Player ${p.seat + 1}`;
          const homeCount = p.tokens.filter(
            (t) => t.progress !== BASE_PROGRESS && t.progress >= totalDistance,
          ).length;
          const onBoard = p.tokens.filter(
            (t) => t.progress !== BASE_PROGRESS,
          ).length;
          const color = PLAYER_COLORS[p.seat % PLAYER_COLORS.length];
          const active = p.seat === currentSeat && !finished;
          return (
            <View
              key={p.id}
              style={[styles.playerCard, active && styles.playerCardActive]}
            >
              <View style={[styles.dot, { backgroundColor: color }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.playerName}>
                  {name}
                  {active ? "  •  YOUR TURN" : ""}
                </Text>
                <Text style={styles.playerMeta}>
                  {homeCount}/4 home · {onBoard}/4 on board
                </Text>
              </View>
              {/* token progress pips */}
              <View style={styles.tokenRow}>
                {p.tokens.map((t) => (
                  <View
                    key={t.id}
                    style={[
                      styles.token,
                      {
                        backgroundColor:
                          t.progress === BASE_PROGRESS ? "#0A1F57" : color,
                      },
                      t.progress >= totalDistance && styles.tokenHome,
                    ]}
                  />
                ))}
              </View>
            </View>
          );
        })}
      </ScrollView>

      {/* Controls */}
      <View style={styles.controls}>
        {finished ? (
          <View style={styles.resultBox}>
            <Text style={styles.resultText}>Game over!</Text>
            <Text style={styles.resultSub}>
              Placements:{" "}
              {state.placements
                .map((s) => players[s] ?? `P${s + 1}`)
                .join(", ") || "—"}
            </Text>
          </View>
        ) : phase === "ROLL" ? (
          <View style={{ alignItems: "center", gap: 10 }}>
            <Text style={styles.turnText}>
              {currentName}'s turn — roll the dice
            </Text>
            <TouchableOpacity style={styles.rollBtn} onPress={doRoll}>
              <Text style={styles.rollBtnText}>
                ROLL{roll ? `  (${roll})` : ""}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={{ width: "100%" }}>
            <Text style={styles.turnText}>
              {currentName} rolled {roll} — pick a token
            </Text>
            {moves.length === 0 ? (
              <Text style={styles.noMove}>No legal move.</Text>
            ) : (
              <View style={styles.moveRow}>
                {moves.map((tokenId) => (
                  <TouchableOpacity
                    key={tokenId}
                    style={styles.moveBtn}
                    onPress={() => doMove(tokenId)}
                  >
                    <Text style={styles.moveBtnText}>Token {tokenId + 1}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}
      </View>

      {/* Save panel (editable identifier, default DDMMYY-HH:MM) */}
      {showSavePanel && (
        <View style={styles.overlay}>
          <View style={styles.saveCard}>
            <Text style={styles.saveTitle}>Do you want to save the game?</Text>
            <Text style={styles.saveLabel}>Save name</Text>
            <TextInput
              style={styles.saveInput}
              value={saveId}
              onChangeText={setSaveId}
              placeholder="DDMMYY-HH:MM"
              placeholderTextColor="#9CC2FF"
            />
            <Text style={styles.saveHint}>
              Default format DDMMYY-HH:MM · you can change it
            </Text>
            <View style={styles.saveRow}>
              <TouchableOpacity
                style={styles.saveCancel}
                onPress={() => setShowSavePanel(false)}
              >
                <Text style={styles.saveCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveSkip} onPress={onExit}>
                <Text style={styles.saveSkipText}>Don't save</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveConfirm}
                onPress={confirmSave}
              >
                <Text style={styles.saveConfirmText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {savedNote ? <Text style={styles.savedNote}>{savedNote}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  err: { color: "#fff", padding: 24 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 44,
    paddingBottom: 8,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#0A1F57",
    borderWidth: 2,
    borderColor: "#F5B82E",
    alignItems: "center",
    justifyContent: "center",
  },
  backText: { color: "#fff", fontSize: 18, fontWeight: "800" },
  title: { fontFamily: "LilitaOne_400Regular", fontSize: 20, color: "#FFD34D" },
  playerCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#173F9E",
    borderRadius: 14,
    borderWidth: 2,
    borderColor: "#4F7BE0",
    padding: 10,
    marginBottom: 8,
  },
  playerCardActive: { borderColor: "#F5B82E", backgroundColor: "#1D52C9" },
  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: "#fff",
  },
  playerName: { color: "#fff", fontWeight: "800", fontSize: 14 },
  playerMeta: {
    color: "#DCE8FF",
    fontSize: 11,
    fontWeight: "700",
    marginTop: 2,
  },
  tokenRow: { flexDirection: "row", gap: 4 },
  token: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: "#fff",
  },
  tokenHome: { borderColor: "#F5B82E" },
  controls: {
    padding: 16,
    minHeight: 120,
    justifyContent: "center",
    alignItems: "center",
  },
  turnText: {
    color: "#DCE8FF",
    fontWeight: "800",
    fontSize: 13,
    marginBottom: 10,
    textAlign: "center",
  },
  rollBtn: {
    height: 56,
    paddingHorizontal: 32,
    borderRadius: 14,
    backgroundColor: "#E59A0B",
    borderWidth: 3,
    borderColor: "#fff3c4",
    alignItems: "center",
    justifyContent: "center",
  },
  rollBtnText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 22,
    color: "#2B1A00",
  },
  noMove: { color: "#B9CBF5", fontWeight: "700", textAlign: "center" },
  moveRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "center",
  },
  moveBtn: {
    height: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: "#173F9E",
    borderWidth: 2,
    borderColor: "#7FA4F5",
    alignItems: "center",
    justifyContent: "center",
  },
  moveBtnText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 14,
    color: "#fff",
  },
  resultBox: { alignItems: "center", gap: 6 },
  resultText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 22,
    color: "#FFD34D",
  },
  resultSub: {
    color: "#DCE8FF",
    fontWeight: "700",
    fontSize: 12,
    textAlign: "center",
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  saveCard: {
    width: "100%",
    backgroundColor: "#1D52C9",
    borderRadius: 20,
    borderWidth: 3,
    borderColor: "#F5B82E",
    padding: 20,
  },
  saveTitle: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 18,
    color: "#FFD34D",
    textAlign: "center",
    marginBottom: 14,
  },
  saveLabel: {
    color: "#DCE8FF",
    fontWeight: "800",
    fontSize: 12,
    marginBottom: 6,
  },
  saveInput: {
    height: 48,
    borderRadius: 12,
    backgroundColor: "#F4F7FF",
    paddingHorizontal: 12,
    color: "#2B1A00",
    fontWeight: "800",
    borderWidth: 2,
    borderColor: "#7FA4F5",
  },
  saveHint: {
    color: "#B9CBF5",
    fontSize: 11,
    fontWeight: "700",
    marginTop: 6,
    marginBottom: 14,
  },
  saveRow: { flexDirection: "row", gap: 8 },
  saveCancel: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#7FA4F5",
    backgroundColor: "#173F9E",
    alignItems: "center",
    justifyContent: "center",
  },
  saveCancelText: { color: "#fff", fontWeight: "800" },
  saveSkip: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#FF8A96",
    backgroundColor: "#173F9E",
    alignItems: "center",
    justifyContent: "center",
  },
  saveSkipText: { color: "#FF8A96", fontWeight: "800" },
  saveConfirm: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#fff3c4",
    backgroundColor: "#E59A0B",
    alignItems: "center",
    justifyContent: "center",
  },
  saveConfirmText: { color: "#2B1A00", fontWeight: "800" },
  savedNote: {
    textAlign: "center",
    color: "#22A858",
    fontWeight: "800",
    padding: 6,
  },
  quickExit: {
    alignSelf: "center",
    marginBottom: 10,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#7FA4F5",
  },
  quickExitText: { color: "#B9CBF5", fontWeight: "700", fontSize: 11 },
});

