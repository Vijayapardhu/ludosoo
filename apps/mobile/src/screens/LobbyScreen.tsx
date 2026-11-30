import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path } from "react-native-svg";
import { GameSession } from "../ws/GameSession";
import { colors, spacing, radii, typography } from "../theme";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const HOST_PATH = "M3 8l4 4 5-7 5 7 4-4-2 11H5z";

type Player = {
  uid: string;
  name: string;
  color: string;
  ready: boolean;
  host?: boolean;
};

const MOCK_PLAYERS: Player[] = [
  { uid: "you", name: "You", color: "#2BA3F5", ready: true, host: true },
  { uid: "p2", name: "Player 2", color: "#E53946", ready: false },
  { uid: "p3", name: "Waiting...", color: "#0A1F57", ready: false },
  { uid: "p4", name: "Waiting...", color: "#0A1F57", ready: false },
];

type Props = { onBack: () => void; onStart: () => void };

export function LobbyScreen({ onBack, onStart }: Props): React.ReactNode {
  const [roomCode, setRoomCode] = useState("500329");

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#2A62D6", "#123C9C", "#0A2159"]}
        start={{ x: 0.25, y: 0.05 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack}>
          <Svg
            width={20}
            height={20}
            viewBox="0 0 24 24"
            fill="none"
            stroke="#fff"
            strokeWidth={3}
          >
            <Path d="M15 5l-7 7 7 7" />
          </Svg>
        </TouchableOpacity>
        <Text style={styles.title}>ROOM</Text>
        <View style={styles.modeChip}>Classic · 4 players</View>
      </View>

      <View style={styles.roomCard}>
        <Text style={styles.roomLabel}>ROOM CODE</Text>
        <Text style={styles.roomCode}>{roomCode}</Text>
        <View style={styles.codeActions}>
          <TouchableOpacity style={styles.codeBtn} onPress={() => {}}>
            <Text style={styles.codeBtnText}>Copy</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.codeBtn} onPress={() => {}}>
            <Text style={styles.codeBtnText}>Share</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.playersWrap}>
        {MOCK_PLAYERS.map((p, i) => (
          <View key={p.uid} style={styles.playerRow}>
            <View style={[styles.avatar, { backgroundColor: p.color }]}>
              {p.uid === "you" ||
              p.uid === "p2" ||
              p.uid === "p3" ||
              p.uid === "p4" ? (
                <Svg width={20} height={24} viewBox="0 0 28 34">
                  <Path
                    d="M14 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM8 16h12l4 16H4z"
                    fill="#fff"
                  />
                </Svg>
              ) : (
                <Text style={styles.avatarPlaceholder}>?</Text>
              )}
            </View>
            <Text
              style={[
                styles.name,
                p.ready ? styles.nameReady : styles.nameNotReady,
              ]}
            >
              {p.name}
            </Text>
            {p.host ? (
              <Svg width={22} height={22} viewBox="0 0 24 24" fill="#FFD34D">
                <Path d={HOST_PATH} />
              </Svg>
            ) : null}
            {p.ready ? (
              <View style={styles.readyChipOk}>
                <Text style={styles.readyChipText}>Ready</Text>
              </View>
            ) : p.uid === "you" ? (
              <View style={styles.readyChipWaiting}>
                <Text style={styles.readyChipText}>Ready</Text>
              </View>
            ) : (
              <TouchableOpacity style={styles.inviteBtn} onPress={() => {}}>
                <Text style={styles.inviteBtnText}>Invite</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
      </View>

      <View style={styles.bottomWrap}>
        <TouchableOpacity style={styles.btnStart} onPress={onStart}>
          <Text style={styles.btnStartText}>START GAME</Text>
        </TouchableOpacity>
        <Text style={styles.startHint}>
          Start unlocks when all players are ready.
        </Text>
        <TouchableOpacity style={styles.btnLeave} onPress={onBack}>
          <Text style={styles.btnLeaveText}>Leave Room</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    position: "absolute",
    top: 20,
    left: 16,
    right: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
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
  title: {
    flex: 1,
    fontFamily: "LilitaOne_400Regular",
    fontSize: 28,
    color: "#FFD34D",
  },
  modeChip: {
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: "#0A1F57",
    borderWidth: 2,
    borderColor: "#FF6B7A",
  },
  roomCard: {
    position: "absolute",
    left: 16,
    right: 16,
    top: 84,
    borderRadius: 18,
    backgroundColor: "#0A1F57",
    borderWidth: 3,
    borderColor: "#F5B82E",
    padding: 12,
    alignItems: "center",
  },
  roomLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: "#DCE8FF",
  },
  roomCode: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 44,
    letterSpacing: 8,
    color: "#FFD34D",
    marginTop: 4,
  },
  codeActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 6,
  },
  codeBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#173F9E",
    borderWidth: 2,
    borderColor: "#7FA4F5",
    alignItems: "center",
    justifyContent: "center",
  },
  codeBtnText: {
    fontSize: 16,
    color: "#fff",
  },
  playersWrap: {
    position: "absolute",
    left: 16,
    right: 16,
    top: 290,
  },
  playerRow: {
    height: 64,
    borderRadius: 16,
    backgroundColor: "#173F9E",
    borderWidth: 2,
    borderColor: "#4F7BE0",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 10,
    marginBottom: 10,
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
  avatarPlaceholder: {
    color: "#B9CBF5",
    fontSize: 20,
  },
  name: {
    flex: 1,
    fontFamily: "LilitaOne_400Regular",
    fontSize: 19,
    letterSpacing: 0.5,
    color: "#fff",
  },
  nameReady: {
    color: "#fff",
  },
  nameNotReady: {
    color: "#B9CBF5",
  },
  readyChipOk: {
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: "#12663A",
  },
  readyChipWaiting: {
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: "#0A1F57",
    borderWidth: 2,
    borderColor: "#F5B82E",
  },
  readyChipText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#fff",
  },
  inviteBtn: {
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 2,
    borderColor: "#F5B82E",
  },
  inviteBtnText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#fff",
  },
  bottomWrap: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 28,
    gap: 8,
  },
  btnStart: {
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
  btnStartText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 24,
    letterSpacing: 0.5,
    color: "#2B1A00",
  },
  startHint: {
    fontSize: 12,
    fontWeight: "800",
    color: "#DCE8FF",
    textAlign: "center",
    marginVertical: 8,
  },
  btnLeave: {
    width: "100%",
    height: 48,
    borderRadius: 14,
    backgroundColor: "#0A1F57",
    borderWidth: 2,
    borderColor: "#FF6B7A",
    alignItems: "center",
    justifyContent: "center",
  },
  btnLeaveText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 19,
    letterSpacing: 0.5,
    color: "#FFB3BB",
  },
});
