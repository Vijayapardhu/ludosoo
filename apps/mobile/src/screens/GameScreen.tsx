/**
 * Sprint 4.3/4.4 — Game screen (classic + extended modes).
 * Renders player seats, tokens, dice, legal moves, turn indicators.
 * Connects roll/move to GameSession (WS → server-authoritative).
 * UI reconciles with authoritative state from server; animations never control outcomes.
 * Sprint 4.4: ruleset-aware — uses getRuleset() for trackLength/totalDistance/startSquares.
 */
import React, { useState, useEffect } from "react";
import { View, Text, Button, StyleSheet, TouchableOpacity } from "react-native";
import { useAuth } from "../auth/AuthContext";
import { GameSession } from "../ws/GameSession";
import { getRuleset, type Ruleset } from "@ludo/game-engine";
import { LudoBoard } from "../components/LudoBoard";
import { DevPanel } from "../components/DevPanel";
import { ScreenBackground } from "../components/ScreenBackground";

type Token = { id: number; progress: number };

type Player = {
  seat: number;
  id: string;
  tokens: Token[];
  forfeited: boolean;
};

type MatchState = {
  rulesetId: string;
  playerCount: number;
  status: string;
  turn: {
    seat: number;
    phase: string;
    roll: number | null;
    consecutiveSixes: number;
  };
  players: Player[];
  matchSequence: number;
};

const CELL = 34;

function isOccupied(id?: string | null): boolean {
  return !!id && !id.startsWith("__placeholder");
}

export function GameScreen({
  onLeave,
  onMatchEnd,
}: {
  onLeave?: () => void;
  onMatchEnd?: (standings: any[]) => void;
}): React.JSX.Element {
  const { user, signOut } = useAuth();
  const [status, setStatus] = useState<string | null>(null);
  const [matchState, setMatchState] = useState<MatchState | null>(null);
  const [selectedToken, setSelectedToken] = useState<number | null>(null);
  const [myTurn, setMyTurn] = useState(false);
  const [diceRolled, setDiceRolled] = useState(false);
  const [legalMoves, setLegalMoves] = useState<number[]>([]);
  const [ruleset, setRuleset] = useState<Ruleset | null>(null);
  const uid = GameSession.getUid();

  useEffect(() => {
    GameSession.init(
      (state) => {
        setMatchState(state as MatchState);
        const rsId =
          (state as { rulesetId?: string }).rulesetId ?? "classic-v1";
        const rs = getRuleset(rsId as import("@ludo/game-engine").RulesetId);
        setRuleset(rs ?? null);
        setStatus(null);
      },
      (event) => {
        if (event.kind === "match.end") {
          setStatus(
            `Match complete. Standings: ${JSON.stringify(event.standings)}`,
          );
          onMatchEnd?.(event.standings as any[]);
        }
      },
      (code, message) => {
        setStatus(`${code}: ${message}`);
      },
    );
  }, []);

  useEffect(() => {
    if (!matchState || !ruleset) return;
    const seat = matchState.players.find((p) => p.id === uid)?.seat;
    setMyTurn(
      seat !== undefined &&
        matchState.turn.seat === seat &&
        matchState.turn.phase === "ROLL",
    );
    // Recompute legal moves when a roll exists and it's my turn
    if (
      seat !== undefined &&
      matchState.turn.phase === "MOVE" &&
      matchState.turn.roll !== null
    ) {
      const player = matchState.players.find((p) => p.seat === seat);
      if (player && matchState.turn.roll !== null) {
        // Legal moves computed client-side for display only; server re-validates.
        // Finished tokens (progress >= totalDistance) are not movable.
        const legal = player.tokens
          .filter((t) => t.progress < ruleset.totalDistance)
          .map((t) => t.id);
        setLegalMoves(legal);
        if (selectedToken !== null && !legal.includes(selectedToken)) {
          setSelectedToken(null);
        }
      }
    } else {
      setLegalMoves([]);
      setSelectedToken(null);
    }
  }, [matchState, selectedToken, uid, ruleset]);

  const wrap = async (fn: () => Promise<void>) => {
    try {
      setStatus(null);
      await fn();
    } catch (e) {
      setStatus((e as Error).message);
    }
  };

  const handleRoll = () => {
    if (!matchState || !myTurn) return;
    const seat = matchState.players.find(
      (p) => p.id === GameSession.getUid(),
    )!.seat;
    GameSession.roll(seat, matchState.matchSequence);
    setSelectedToken(null);
    setLegalMoves([]);
  };

  const handleSelect = (tokenId: number) => {
    setSelectedToken(tokenId);
  };

  const handleMove = () => {
    if (!matchState || selectedToken === null || !myTurn) return;
    const seat = matchState.players.find(
      (p) => p.id === GameSession.getUid(),
    )!.seat;
    GameSession.move(
      seat,
      selectedToken,
      matchState.turn.roll!,
      matchState.matchSequence,
    );
    setSelectedToken(null);
    setLegalMoves([]);
  };

  if (!matchState || !ruleset) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Ludosoo</Text>
        <Text>Joining match…</Text>
      </View>
    );
  }

  const mySeat = matchState.players.find((p) => p.id === uid)?.seat;
  const currentPlayer = matchState.players[matchState.turn.seat];
  const trackLength = ruleset.trackLength;
  const starOffset = 8;
  const stars = ruleset.startSquares.map((s) => (s + starOffset) % trackLength);

  return (
    <ScreenBackground>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Ludosoo</Text>
          <DevPanel
            uid={GameSession.getUid()}
            fcmToken={null}
            wsConnected={GameSession.isConnected()}
          />
          <View style={styles.headerButtons}>
            <Button title="Back" onPress={() => onLeave?.()} />
            <Button
              title="Leave Room"
              onPress={() =>
                void wrap(async () => {
                  await GameSession.leaveRoom();
                  onLeave?.();
                })
              }
            />
            <Button
              title="Close Game"
              onPress={() =>
                void wrap(async () => {
                  await GameSession.leaveRoom();
                  onLeave?.();
                })
              }
            />
            <Button
              title="Sign out"
              onPress={() => void wrap(() => signOut())}
            />
          </View>
        </View>

        <View style={styles.statusBar}>
          {status ? <Text style={styles.error}>{status}</Text> : null}
          <Text style={styles.muted}>
            {`Turn: Seat ${matchState.turn.seat} (${isOccupied(currentPlayer?.id) ? "Player" : "not occupied"}) - ${
              matchState.turn.phase === "ROLL" ? "Roll dice" : "Move token"
            }`}
          </Text>
          {matchState.turn.roll !== null && (
            <Text style={styles.diceLabel}>Dice: {matchState.turn.roll}</Text>
          )}
        </View>

        <View style={styles.players}>
          {matchState.players.map((p) => (
            <View key={p.seat} style={styles.playerCard}>
              <Text style={styles.playerName}>
                {isOccupied(p.id) ? `Player ${p.seat + 1}` : "Waiting..."}
              </Text>
              {p.forfeited && <Text style={styles.forfeited}> (left)</Text>}
              <View style={styles.tokensRow}>
                {p.tokens.map((t) => (
                  <TouchableOpacity
                    key={t.id}
                    style={[
                      styles.token,
                      t.progress < 0 ? styles.tokenBase : styles.tokenOnTrack,
                      selectedToken === t.id && styles.tokenSelected,
                      myTurn &&
                      matchState.turn.phase === "MOVE" &&
                      legalMoves.includes(t.id)
                        ? styles.tokenLegal
                        : {},
                    ]}
                    onPress={() => handleSelect(t.id)}
                  >
                    <Text style={styles.tokenText}>{t.id}</Text>
                    {t.progress >= ruleset.totalDistance && (
                      <Text style={styles.finished}>✓</Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))}
        </View>

        <View style={styles.controls}>
          {myTurn && matchState.turn.phase === "ROLL" && (
            <Button title="Roll Dice" onPress={handleRoll} />
          )}
          {myTurn &&
            matchState.turn.phase === "MOVE" &&
            matchState.turn.roll !== null && (
              <View style={styles.moveControls}>
                <Text style={styles.muted}>Select a token to move:</Text>
                <Button title="Move" onPress={handleMove} />
              </View>
            )}
          {!myTurn && <Text style={styles.muted}>Waiting for opponent…</Text>}
        </View>

        <View style={styles.board}>
          <LudoBoard
            rulesetId={ruleset.rulesetId}
            trackLength={trackLength}
            totalDistance={ruleset.totalDistance}
            players={matchState.players}
            myUid={uid}
          />
        </View>
      </View>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 12, backgroundColor: "#fafafa" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  headerButtons: { flexDirection: "row", gap: 8 },
  title: { fontSize: 24, fontWeight: "bold" },
  statusBar: { gap: 6, marginBottom: 12 },
  muted: { fontSize: 12, color: "#666" },
  error: { color: "#b00020", fontSize: 12, marginBottom: 8 },
  diceLabel: { fontSize: 18, fontWeight: "bold", color: "#d32f2f" },
  players: { gap: 10, marginBottom: 12 },
  playerCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 8,
    backgroundColor: "#e3f2fd",
    borderRadius: 8,
  },
  playerName: { fontSize: 14, fontWeight: "600" },
  forfeited: { fontSize: 12, color: "#999" },
  tokensRow: { flexDirection: "row", gap: 6, marginTop: 6 },
  token: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  tokenBase: { backgroundColor: "#eee", borderColor: "#999" },
  tokenOnTrack: { backgroundColor: "#2196f3", borderColor: "#1565c0" },
  tokenSelected: { borderColor: "#ff9800", borderWidth: 3 },
  tokenLegal: { backgroundColor: "#4caf50", borderColor: "#2e7d32" },
  tokenText: { fontSize: 10, fontWeight: "bold", color: "#fff" },
  finished: { position: "absolute", top: 2, left: 2, fontSize: 10 },
  controls: { gap: 10, marginBottom: 12 },
  moveControls: { gap: 8 },
  board: { alignItems: "center", justifyContent: "center", marginVertical: 8 },
  trackRow: { flexDirection: "row", flexWrap: "wrap", gap: 2 },
  trackCell: {
    width: 28,
    height: 28,
    borderWidth: 1,
    borderColor: "#ddd",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  trackStar: { backgroundColor: "#fff3e0", borderColor: "#ff9800" },
  trackOccupied: { borderColor: "#b00020", borderWidth: 2 },
  trackCellText: { fontSize: 10, color: "#333" },
});
