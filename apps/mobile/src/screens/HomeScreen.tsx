/**
 * Sprint 4.1 — Home screen (post-sign-in).
 * Shows user info, create/join room buttons, sign out.
 * Room gameplay UI comes in Sprint 4.3.
 */
import React, { useState } from "react";
import { View, Text, TextInput, Button, StyleSheet } from "react-native";
import { useAuth } from "../auth/AuthContext";
import { GameSession } from "../ws/GameSession";

export function HomeScreen(): React.JSX.Element {
  const { user, isGuest, signOut } = useAuth();
  const [roomId, setRoomId] = useState("");
  const [status, setStatus] = useState<string | null>(null);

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
      <Text
        style={styles.muted}
      >{`WS: ${GameSession.isConnected() ? "connected" : "disconnected"}`}</Text>
      <Text style={styles.muted}>{`UID: ${GameSession.getUid() ?? "—"}`}</Text>

      {status ? <Text style={styles.error}>{status}</Text> : null}

      <View style={styles.row}>
        <TextInput
          style={styles.input}
          placeholder="room id"
          value={roomId}
          onChangeText={setRoomId}
        />
        <Button
          title="Join"
          onPress={() => void wrap(async () => GameSession.joinRoom(roomId))}
        />
      </View>
      <Button
        title="Create Room"
        onPress={() =>
          void wrap(async () => GameSession.createRoom("classic-v1", 2))
        }
      />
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
});
