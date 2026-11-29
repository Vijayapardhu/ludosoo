/**
 * Sprint 4.1/4.2 — Home screen (post-sign-in).
 * Shows user info, create/join room buttons, room lobby with player list,
 * sign out. Room gameplay UI comes in Sprint 4.3.
 */
import React, { useState, useEffect } from "react";
import { View, Text, TextInput, Button, StyleSheet } from "react-native";
import { useAuth } from "../auth/AuthContext";
import { GameSession } from "../ws/GameSession";

export function HomeScreen(): React.JSX.Element {
  const { user, isGuest, signOut } = useAuth();
  const [roomId, setRoomId] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [roomPlayers, setRoomPlayers] = useState<
    Array<{ seat: number; uid: string; forfeited: boolean }>
  >([]);
  const [inRoom, setInRoom] = useState(false);

  useEffect(() => {
    GameSession.init(
      (state) => {
        // Update lobby player list from authoritative room state.
        const players = GameSession.getRoomPlayers();
        setRoomPlayers(players);
        setInRoom(true);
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

      {inRoom ? (
        <View style={styles.lobby}>
          <Text style={styles.lobbyTitle}>Room: {GameSession.getRoomId()}</Text>
          <Text style={styles.subtitle}>Players:</Text>
          {roomPlayers.map((p) => (
            <Text key={p.seat} style={styles.playerRow}>
              Seat {p.seat}: {p.uid}
              {p.forfeited ? " (left)" : ""}
            </Text>
          ))}
          <Button
            title="Leave Room"
            onPress={() => void wrap(async () => GameSession.leaveRoom())}
          />
        </View>
      ) : (
        <>
          <View style={styles.row}>
            <TextInput
              style={styles.input}
              placeholder="room id"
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
          <Button
            title="Create Room"
            onPress={() =>
              void wrap(async () => GameSession.createRoom("classic-v1", 2))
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
  row: { flexDirection: "row", gap: 8, alignItems: "center", marginBottom: 8 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 8,
    borderRadius: 4,
  },
  lobby: { gap: 8, marginTop: 12 },
  lobbyTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 4 },
  playerRow: {
    fontSize: 16,
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
});
