/**
 * Sprint 4.1/4.2/4.4 — Home screen (post-sign-in).
 * Shows user info, create/join room buttons with ruleset + player-count selection,
 * room lobby with player list, sign out. Gameplay UI rendered by GameScreen.
 * Sprint 4.4: extended board support — ruleset selector (classic-v1/extended-6p-v1/extended-8p-v1)
 * and player count input passed to GameSession.createRoom.
 */
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  Button,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import { useAuth } from "../auth/AuthContext";
import { GameSession } from "../ws/GameSession";
import { GameScreen } from "./GameScreen";

type RulesetOption = {
  readonly value: string;
  readonly label: string;
  readonly playerCounts: readonly number[];
};

const RULESETS: readonly RulesetOption[] = [
  { value: "classic-v1", label: "Classic (2-4p)", playerCounts: [2, 3, 4] },
  { value: "extended-6p-v1", label: "Extended 6p", playerCounts: [6] },
  { value: "extended-8p-v1", label: "Extended 8p", playerCounts: [8] },
  { value: "extended-5p-on-6p", label: "5p on 6p board", playerCounts: [5] },
  { value: "extended-7p-on-8p", label: "7p on 8p board", playerCounts: [7] },
];

export function HomeScreen(): React.JSX.Element {
  const { user, isGuest, signOut } = useAuth();
  const [roomId, setRoomId] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [roomPlayers, setRoomPlayers] = useState<
    Array<{ seat: number; uid: string; forfeited: boolean }>
  >([]);
  const [inRoom, setInRoom] = useState(false);
  const [started, setStarted] = useState(false);
  const [selectedRuleset, setSelectedRuleset] = useState<string>("classic-v1");
  const [playerCount, setPlayerCount] = useState<number>(2);

  const rulesetOpt = RULESETS.find((r) => r.value === selectedRuleset);

  useEffect(() => {
    GameSession.init(
      (state) => {
        // Update lobby player list from authoritative room state.
        const players = GameSession.getRoomPlayers();
        setRoomPlayers(players);
        setInRoom(true);
        // Reflect server-selected ruleset/playerCount in UI.
        const s = state as { rulesetId?: string; playerCount?: number };
        if (s.rulesetId) setSelectedRuleset(s.rulesetId);
        if (s.playerCount !== undefined) setPlayerCount(s.playerCount);
      },
      (event) => {
        // Match events (turn start, move, capture, finish, match end).
        if (event.kind === "match.end") {
          setStatus(
            `Match complete. Standings: ${JSON.stringify(event.standings)}`,
          );
        }
      },
      (code, message) => {
        setStatus(`${code}: ${message}`);
      },
    );
  }, []);

  const wrap = async (fn: () => Promise<void>) => {
    try {
      setStatus(null);
      await fn();
    } catch (e) {
      setStatus((e as Error).message);
    }
  };

  const handleCreateRoom = () => {
    const count = playerCount ?? rulesetOpt?.playerCounts[0] ?? 2;
    void wrap(async () => GameSession.createRoom(selectedRuleset, count));
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Ludosoo</Text>
      <Text style={styles.subtitle}>
        {user
          ? isGuest
            ? `Guest (${user.uid})`
            : `Signed in: ${user.email ?? user.uid}`
          : "Not signed in"}
      </Text>
      <Text style={styles.muted}>
        {`WS: ${GameSession.isConnected() ? "connected" : "disconnected"}`}
      </Text>
      <Text style={styles.muted}>{`UID: ${GameSession.getUid() ?? "—"}`}</Text>

      {status ? <Text style={styles.error}>{status}</Text> : null}

      {!inRoom ? (
        <>
          <Text style={styles.sectionLabel}>Ruleset:</Text>
          <View style={styles.rulesetRow}>
            {RULESETS.map((r) => (
              <TouchableOpacity
                key={r.value}
                style={[
                  styles.rulesetBtn,
                  selectedRuleset === r.value && styles.rulesetBtnActive,
                ]}
                onPress={() => setSelectedRuleset(r.value)}
              >
                <Text style={styles.rulesetBtnText}>{r.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {rulesetOpt && (
            <>
              <Text style={styles.sectionLabel}>Players:</Text>
              <View style={styles.rulesetRow}>
                {rulesetOpt.playerCounts.map((c) => (
                  <TouchableOpacity
                    key={String(c)}
                    style={[
                      styles.rulesetBtn,
                      playerCount === c && styles.rulesetBtnActive,
                    ]}
                    onPress={() => setPlayerCount(c)}
                  >
                    <Text style={styles.rulesetBtnText}>{String(c)}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}
          <View style={styles.row}>
            <TextInput
              style={styles.input}
              placeholder="room id (join)"
              value={roomId}
              onChangeText={setRoomId}
            />
            <Button
              title="Join"
              onPress={() =>
                void wrap(async () => GameSession.joinRoom(roomId))
              }
            />
          </View>
          <Button title="Create Room" onPress={handleCreateRoom} />
        </>
      ) : started ? (
        <GameScreen
          onLeave={() => {
            setStarted(false);
            setInRoom(false);
          }}
        />
      ) : (
        <>
          <Text style={styles.sectionLabel}>Room lobby</Text>
          <Text
            style={styles.muted}
          >{`Room ID: ${GameSession.getRoomId() ?? "—"}`}</Text>
          <Text style={styles.muted}>
            {`Ruleset: ${GameSession.getRoomState()?.rulesetId ?? "—"} • Players: ${roomPlayers.length}`}
          </Text>
          <View style={styles.lobby}>
            {roomPlayers.map((p) => (
              <Text key={p.seat} style={styles.playerRow}>
                {`Seat ${p.seat}: ${p.uid}${p.forfeited ? " (left)" : ""}`}
              </Text>
            ))}
          </View>
          <Button title="Start Game" onPress={() => setStarted(true)} />
          <Button
            title="Leave Room"
            onPress={() =>
              void wrap(async () => {
                await GameSession.leaveRoom();
                setInRoom(false);
                setStarted(false);
              })
            }
          />
        </>
      )}
      <Button title="Sign out" onPress={() => void wrap(() => signOut())} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 12 },
  title: { fontSize: 28, fontWeight: "bold", marginBottom: 8 },
  subtitle: { fontSize: 16, marginBottom: 4 },
  muted: { fontSize: 12, color: "#666", marginBottom: 12 },
  error: { color: "red", fontSize: 14, marginBottom: 8 },
  sectionLabel: {
    fontSize: 14,
    fontWeight: "600",
    marginTop: 8,
    marginBottom: 6,
  },
  row: { flexDirection: "row", gap: 8, alignItems: "center", marginBottom: 8 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 8,
    borderRadius: 4,
  },
  rulesetRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
    marginBottom: 8,
  },
  rulesetBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 6,
    backgroundColor: "#fff",
  },
  rulesetBtnActive: {
    backgroundColor: "#2196f3",
    borderColor: "#1565c0",
  },
  rulesetBtnText: { fontSize: 14 },
  lobby: { gap: 8, marginTop: 12 },
  lobbyTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 4 },
  playerRow: {
    fontSize: 16,
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
});
