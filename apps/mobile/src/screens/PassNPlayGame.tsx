import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import {
  BASE_PROGRESS,
  applyMove,
  applyRoll,
  createMatch,
  getRuleset,
  legalMoves,
  type MatchState,
  type RulesetId,
} from "@ludo/game-engine";
import { GameBackground } from "../components/game/GameBackground";
import { GameBoard, type BoardToken } from "../components/game/GameBoard";
import { GameEffects, type BurstEffect } from "../components/game/GameEffects";
import { PlayerPanel } from "../components/game/PlayerPanel";
import { pointForToken } from "../game/geometry";
import { haptic, playSfx } from "../game/sound";
import { useMoveAnimation } from "../game/useMoveAnimation";
import {
  defaultSaveId,
  saveGame,
  serializeMatchForSave,
} from "../offline/passNPlaySave";

const PLAYER_COLORS = [
  "#ED171F",
  "#079D49",
  "#FFD817",
  "#239FE5",
  "#9B5DE5",
  "#FF9A3C",
];

function darken(hex: string, amount = 72): string {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = parseInt(full, 16);
  const r = Math.max(0, ((num >> 16) & 0xff) - amount);
  const g = Math.max(0, ((num >> 8) & 0xff) - amount);
  const b = Math.max(0, (num & 0xff) - amount);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

type Props = {
  players: string[];
  seatColors?: string[];
  rulesetId?: RulesetId;
  initialState?: MatchState;
  onExit: () => void;
};

/** Panel rows: seats 1..ceil go above the board, the rest below (P1 bottom-left). */
function panelRows(count: number): { top: number[]; bottom: number[] } {
  const mid = Math.ceil(count / 2);
  const top: number[] = [];
  for (let s = 1; s <= mid && s < count; s++) top.push(s);
  const bottom: number[] = [0];
  for (let s = count - 1; s > mid; s--) bottom.push(s);
  return { top, bottom };
}

export function PassNPlayGame({
  players,
  seatColors,
  rulesetId = "classic-v1",
  initialState,
  onExit,
}: Props): React.ReactNode {
  const [state, setState] = useState<MatchState | null>(() => {
    if (initialState) return initialState;
    const result = createMatch({ rulesetId, playerIds: players });
    return result.ok ? result.value : null;
  });
  const [shownRolls, setShownRolls] = useState<Record<number, number>>({});
  const [rollingSeat, setRollingSeat] = useState<number | null>(null);
  const [bursts, setBursts] = useState<BurstEffect[]>([]);
  const [banner, setBanner] = useState<string | null>(null);
  const [showSavePanel, setShowSavePanel] = useState(false);
  const [saveId, setSaveId] = useState(defaultSaveId());
  const burstId = useRef(0);
  const rollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const winPlayed = useRef(false);
  const lastSeat = useRef<number | null>(null);

  const { width, height } = useWindowDimensions();

  const totalDistance = getRuleset(rulesetId)?.totalDistance ?? 57;

  const currentSeat = state?.turn.seat ?? 0;
  const phase = state?.turn.phase ?? "ROLL";
  const finished = state ? state.status !== "IN_PROGRESS" : false;
  const palette =
    seatColors && seatColors.length > 0 ? seatColors : PLAYER_COLORS;
  const currentName = players[currentSeat] ?? `Player ${currentSeat + 1}`;

  const addBurst = useCallback(
    (seat: number, progress: number, color: string, strength?: number) => {
      setBursts((prev) => {
        const point = pointForToken(seat, progress, 0);
        const next: BurstEffect = {
          id: ++burstId.current,
          x: point.x,
          y: point.y,
          color,
          strength,
        };
        return [...prev.slice(-4), next];
      });
    },
    [],
  );

  const { overrides, animating, runMove, clear } = useMoveAnimation({
    onStep: () => {
      playSfx("move");
      haptic("light");
    },
    onCapture: () => {
      playSfx("capture");
      haptic("medium");
    },
    onHomeArrival: () => {
      playSfx("turn");
      haptic("success");
    },
    onDone: () => {
      setBanner(null);
    },
  });

  const cell = useMemo(() => {
    const boardSize = Math.min(
      width - 14,
      Math.max(230, height - (52 + 26 + 66 * 2 + 92 + 40)),
    );
    return boardSize / 15;
  }, [width, height]);

  const boardSize = cell * 15;

  const moves =
    state && phase === "MOVE" && state.turn.roll !== null && !animating
      ? legalMoves(state, currentSeat, state.turn.roll)
      : [];

  const boardTokens: BoardToken[] = useMemo(() => {
    if (!state) return [];
    return state.players.flatMap((p) =>
      p.tokens.map((t) => {
        const id = `${p.seat}-${t.id}`;
        const engineProgress =
          t.progress === BASE_PROGRESS ? -1 : Number(t.progress);
        const ov = overrides[id];
        return {
          id,
          seat: p.seat,
          progress: ov ? ov.progress : engineProgress,
          slot: t.id,
          stepDuration: ov?.stepDuration,
        };
      }),
    );
  }, [state, overrides]);

  const legalIds = useMemo(() => {
    if (!state || animating) return new Set<string>();
    const set = new Set<string>();
    for (const tokenId of moves) set.add(`${currentSeat}-${tokenId}`);
    return set;
  }, [moves, currentSeat, animating, state]);

  // turn-change feedback
  useEffect(() => {
    if (finished) return;
    if (lastSeat.current === null) {
      lastSeat.current = currentSeat;
      return;
    }
    if (
      lastSeat.current !== currentSeat &&
      !animating &&
      rollingSeat === null
    ) {
      playSfx("turn");
    }
    lastSeat.current = currentSeat;
  }, [currentSeat, animating, rollingSeat, finished]);

  // victory feedback
  useEffect(() => {
    if (finished && !winPlayed.current) {
      winPlayed.current = true;
      playSfx("win");
      haptic("success");
    }
  }, [finished]);

  useEffect(
    () => () => {
      if (rollTimer.current) clearTimeout(rollTimer.current);
      clear();
    },
    [clear],
  );

  const doRoll = useCallback(() => {
    if (!state || animating || rollingSeat !== null) return;
    if (state.turn.phase !== "ROLL" || state.status !== "IN_PROGRESS") return;
    const seat = state.turn.seat;
    // Offline pass-and-play supplies the roll locally; the engine validates it.
    const value = 1 + Math.floor(Math.random() * 6);
    const result = applyRoll(state, { type: "ROLL", seat, roll: value });
    if (!result.ok) return;
    setState(result.value);
    setRollingSeat(seat);
    playSfx("dice");
    haptic("light");
    if (rollTimer.current) clearTimeout(rollTimer.current);
    rollTimer.current = setTimeout(() => {
      setShownRolls((prev) => ({ ...prev, [seat]: value }));
      setRollingSeat(null);
      const passed =
        result.value.turn.phase === "ROLL" && result.value.turn.seat !== seat;
      if (passed) {
        setBanner("No legal move — turn passed");
        setTimeout(() => setBanner(null), 1400);
      }
    }, 950);
  }, [state, animating, rollingSeat]);

  const doMove = useCallback(
    (tokenId: number) => {
      if (!state || animating) return;
      const seat = state.turn.seat;
      const before = state;
      const result = applyMove(state, { type: "MOVE", seat, tokenId });
      if (!result.ok) return;
      const after = result.value;

      const tokenProgress = (s: MatchState, tokenIdToFind: number) => {
        const player = s.players.find((p) => p.seat === seat);
        const token = player?.tokens.find((t) => t.id === tokenIdToFind);
        if (!token) return -1;
        return token.progress === BASE_PROGRESS ? -1 : Number(token.progress);
      };

      const fromProgress = tokenProgress(before, tokenId);
      const toProgress = Math.max(0, tokenProgress(after, tokenId));

      const captures: { id: string; fromProgress: number }[] = [];
      for (const player of after.players) {
        if (player.seat === seat) continue;
        const prevPlayer = before.players.find((p) => p.seat === player.seat);
        for (const token of player.tokens) {
          if (token.progress !== BASE_PROGRESS) continue;
          const prev = prevPlayer?.tokens.find((t) => t.id === token.id);
          if (prev && prev.progress !== BASE_PROGRESS) {
            captures.push({
              id: `${player.seat}-${token.id}`,
              fromProgress: Number(prev.progress),
            });
          }
        }
      }

      const reachedHome = toProgress >= totalDistance;

      if (fromProgress >= 0) {
        addBurst(
          seat,
          Math.max(fromProgress, 0),
          palette[seat % palette.length],
          1.1,
        );
      }
      if (reachedHome) {
        addBurst(seat, toProgress, "#FFD75E", 2.7);
      }
      captures.forEach((capture) => {
        addBurst(
          Number(capture.id.split("-")[0]),
          capture.fromProgress,
          palette[Number(capture.id.split("-")[0]) % palette.length],
          2.3,
        );
      });

      setShownRolls((prev) => {
        const next = { ...prev };
        delete next[seat];
        return next;
      });
      setState(after);
      if (reachedHome) setBanner(`${players[seat] ?? "Player"} token home!`);
      void runMove({
        tokenId: `${seat}-${tokenId}`,
        fromProgress,
        toProgress,
        captures,
        reachedHome,
      });
    },
    [state, animating, totalDistance, palette, players, addBurst, runMove],
  );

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

  const rows = panelRows(state.players.length);
  const boardSeatColors = state.players.map(
    (p) => palette[p.seat % palette.length],
  );

  const renderPanel = (seat: number) => {
    const player = state.players.find((p) => p.seat === seat);
    if (!player) return <View key={seat} style={{ flex: 1 }} />;
    const color = palette[seat % palette.length];
    const active = seat === currentSeat && !finished;
    const homeCount = player.tokens.filter(
      (t) => t.progress !== BASE_PROGRESS && t.progress >= totalDistance,
    ).length;
    return (
      <PlayerPanel
        key={seat}
        name={players[seat] ?? `Player ${seat + 1}`}
        color={color}
        darkColor={darken(color)}
        active={active}
        tokensHome={homeCount}
        tokensTotal={player.tokens.length}
        diceValue={rollingSeat === seat ? null : (shownRolls[seat] ?? null)}
        rolling={rollingSeat === seat}
        diceDisabled={!active || finished || animating || rollingSeat !== null}
        onDicePress={active ? doRoll : undefined}
        arrow={rows.top.includes(seat) ? "up" : "down"}
      />
    );
  };

  const instruction = finished
    ? "Game over"
    : animating
      ? "Moving…"
      : rollingSeat !== null
        ? "Rolling…"
        : phase === "MOVE"
          ? moves.length > 0
            ? "Choose a token"
            : "No legal move"
          : "Tap the dice";

  return (
    <GameBackground>
      <View
        style={[
          styles.root,
          { paddingTop: (StatusBar.currentHeight ?? 0) + 4 },
        ]}
      >
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={openSavePanel}>
            <Text style={styles.backText}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.title}>PASS N PLAY</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.body}>
          <View style={styles.panelRow}>{rows.top.map(renderPanel)}</View>

          <View style={styles.boardArea}>
            <GameBoard
              size={boardSize}
              seatColors={boardSeatColors}
              tokens={boardTokens}
              legalIds={legalIds}
              onTokenPress={(id) => {
                const tokenId = Number(id.split("-")[1]);
                if (Number.isFinite(tokenId)) doMove(tokenId);
              }}
              currentSeat={currentSeat}
            />
            <GameEffects
              size={boardSize}
              cell={cell}
              effects={bursts.map((b) => ({
                ...b,
                x: b.x * cell,
                y: b.y * cell,
              }))}
              onDone={(id) =>
                setBursts((prev) => prev.filter((b) => b.id !== id))
              }
            />
          </View>

          <View style={styles.panelRow}>{rows.bottom.map(renderPanel)}</View>
        </View>

        <View style={styles.statusBar}>
          <View
            style={[
              styles.turnDot,
              { backgroundColor: palette[currentSeat % palette.length] },
            ]}
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.turnName} numberOfLines={1}>
              {finished ? "Game over" : `${currentName}'s turn`}
            </Text>
            <Text style={styles.turnHint} numberOfLines={1}>
              {banner ?? instruction}
            </Text>
          </View>
          {!finished && state.turn.roll !== null && (
            <View style={styles.rollPill}>
              <Text style={styles.rollPillText}>{state.turn.roll}</Text>
            </View>
          )}
        </View>

        {finished && (
          <View style={styles.victory}>
            <Text style={styles.victoryTitle}>VICTORY!</Text>
            <Text style={styles.victorySub}>
              {state.placements
                .map((s) => players[s] ?? `P${s + 1}`)
                .join("  ›  ") || "—"}
            </Text>
          </View>
        )}

        {showSavePanel && (
          <View style={styles.overlay}>
            <View style={styles.saveCard}>
              <Text style={styles.saveTitle}>
                Do you want to save the game?
              </Text>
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
      </View>
    </GameBackground>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  err: { color: "#fff", padding: 24, fontFamily: "Nunito_700Bold" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 6,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(8,18,38,0.75)",
    borderWidth: 2,
    borderColor: "#FFD75E",
    alignItems: "center",
    justifyContent: "center",
  },
  backText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  title: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 19,
    color: "#FFD75E",
    letterSpacing: 1,
  },
  body: {
    flex: 1,
    paddingHorizontal: 7,
    justifyContent: "space-evenly",
  },
  panelRow: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 2,
  },
  boardArea: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 10,
  },
  statusBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 10,
    marginBottom: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: "rgba(255,215,94,0.4)",
    backgroundColor: "rgba(10,22,48,0.9)",
  },
  turnDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  turnName: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 14,
    color: "#FFFFFF",
    letterSpacing: 0.3,
  },
  turnHint: {
    fontFamily: "Nunito_700Bold",
    fontSize: 11,
    color: "#A9C0EA",
  },
  rollPill: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#FFD75E",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFF3C2",
  },
  rollPillText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 17,
    color: "#3A2705",
  },
  victory: {
    position: "absolute",
    top: "38%",
    alignSelf: "center",
    paddingHorizontal: 26,
    paddingVertical: 18,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: "#FFD75E",
    backgroundColor: "rgba(9,20,44,0.94)",
    alignItems: "center",
    shadowColor: "#FFD75E",
    shadowOpacity: 0.6,
    shadowRadius: 18,
    elevation: 12,
  },
  victoryTitle: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 30,
    color: "#FFD75E",
    letterSpacing: 2,
  },
  victorySub: {
    fontFamily: "Nunito_700Bold",
    fontSize: 13,
    color: "#DCE8FF",
    marginTop: 6,
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(2,6,16,0.72)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  saveCard: {
    width: "100%",
    backgroundColor: "#122A5C",
    borderRadius: 20,
    borderWidth: 3,
    borderColor: "#FFD75E",
    padding: 20,
  },
  saveTitle: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 18,
    color: "#FFD75E",
    textAlign: "center",
    marginBottom: 14,
  },
  saveLabel: {
    color: "#DCE8FF",
    fontFamily: "Nunito_700Bold",
    fontSize: 12,
    marginBottom: 6,
  },
  saveInput: {
    height: 48,
    borderRadius: 12,
    backgroundColor: "#F4F7FF",
    paddingHorizontal: 12,
    color: "#12203a",
    fontFamily: "Nunito_700Bold",
    borderWidth: 2,
    borderColor: "#7FA4F5",
  },
  saveHint: {
    color: "#A9C0EA",
    fontFamily: "Nunito_700Bold",
    fontSize: 11,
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
  saveCancelText: { color: "#fff", fontFamily: "Nunito_700Bold" },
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
  saveSkipText: { color: "#FF8A96", fontFamily: "Nunito_700Bold" },
  saveConfirm: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#FFF3C2",
    backgroundColor: "#FFD75E",
    alignItems: "center",
    justifyContent: "center",
  },
  saveConfirmText: { color: "#3A2705", fontFamily: "Nunito_700Bold" },
});
