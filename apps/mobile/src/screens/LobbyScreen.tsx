import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { useAuth } from "../auth/AuthContext";
import { GameSession } from "../ws/GameSession";
import { GameButton } from "../components/ui/GameButton";
import { Avatar } from "../components/ui/Avatar";
import { colors, spacing, typography, radii } from "../theme";

export function LobbyScreen({
  onBack,
  onStart,
}: {
  onBack: () => void;
  onStart: () => void;
}): React.ReactNode {
  const { user } = useAuth();
  const roomState = GameSession.getRoomState();
  const roomPlayers = GameSession.getRoomPlayers();
  const roomId = GameSession.getRoomId() || "";
  const uid = GameSession.getUid() || "";
  const [isHost, setIsHost] = useState(false);

  useEffect(() => {
    setIsHost(roomPlayers[0]?.uid === uid);
  }, [roomPlayers, uid]);

  const isReady = roomPlayers[0]?.uid === uid ? true : false;

  const playerSeats = Array.from({ length: 6 }, (_, i) => {
    const player = roomPlayers.find((p) => p.seat === i);
    return {
      seat: i,
      player,
      isEmpty: !player || player.uid.startsWith("__placeholder"),
    };
  });

  const handleCopyCode = () => {
    // Clipboard copy handled natively; show toast
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#2A62D6", "#123C9C", "#0A2159"]}
        start={{ x: 0.25, y: 0.05 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={onBack}>
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.5}>
              <Path d="M19 12H5M5 12l7 7M5 12l7-7" />
            </Svg>
          </TouchableOpacity>
          <View style={styles.roomInfo}>
            <Text style={styles.roomLabel}>Room Code</Text>
            <View style={styles.codePill}>
              <Text style={styles.roomCode}>{roomId}</Text>
              <TouchableOpacity style={styles.copyBtn} onPress={handleCopyCode}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={colors.gold} strokeWidth={2}>
                  <Rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <Path d="M5 5h6V5M5 5V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5z" />
                </Svg>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.seatsHeader}>
            <Text style={styles.seatsTitle}>Players</Text>
            <Text style={styles.countText}>
              {roomPlayers.filter((p) => !p.uid.startsWith("__placeholder")).length}/6
            </Text>
          </View>
          <View style={styles.seatsGrid}>
            {playerSeats.map((seat) => (
              <TouchableOpacity
                key={seat.seat}
                style={[
                  styles.seatCard,
                  seat.isEmpty && styles.seatEmpty,
                  !seat.isEmpty && styles.seatFilled,
                ]}
                onPress={seat.isEmpty ? undefined : undefined}
              >
                {seat.player ? (
                  <View style={styles.filledSeat}>
                    <Avatar index={seat.seat} size={44} />
                    <Text style={styles.playerName}>
                      {seat.player.uid.length > 8
                        ? seat.player.uid.slice(0, 8) + "..."
                        : seat.player.uid}
                    </Text>
                    {seat.player.uid === uid && (
                      <View style={styles.crownWrap}>
                        <Svg width={16} height={12} viewBox="0 0 24 24" fill="#F5B82E">
                          <Path d="M12 2L15 6H18L20 8H14L16 12H13L12 10H11L10 12H9L7 8H4L5 6H8L12 2Z" />
                        </Svg>
                        <Text style={styles.hostText}>Host</Text>
                      </View>
                    )}
                  </View>
                ) : (
                  <View style={styles.emptySeat}>
                    <Text style={styles.emptyText}>Waiting…</Text>
                    <Text style={styles.inviteText}>Invite</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.controls}>
          {isHost && roomPlayers.filter((p) => !p.uid.startsWith("__placeholder")).length >= 2 ? (
            <GameButton
              title="START GAME"
              onPress={onStart}
            />
          ) : (
            <GameButton
              title="READY"
              variant="blue"
              onPress={() => {}}
            />
          )}
          <GameButton
            title="Leave Room"
            variant="danger"
            onPress={onBack}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    flex: 1,
    justifyContent: "center",
    padding: spacing[5],
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing[5],
    paddingHorizontal: spacing[4],
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.blueDeeper,
    borderWidth: 2,
    borderColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing[3],
  },
  roomInfo: {
    flex: 1,
  },
  roomLabel: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 13,
    color: colors.text.muted,
  },
  codePill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.bg.elevated,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.gold,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
  },
  roomCode: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 24,
    color: colors.gold,
    letterSpacing: 1,
  },
  copyBtn: {
    marginLeft: spacing[2],
  },
  card: {
    backgroundColor: colors.card.bg,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.card.border,
    padding: spacing[5],
    width: "100%",
    maxWidth: 340,
    alignSelf: "center",
    marginBottom: spacing[4],
  },
  seatsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: spacing[3],
  },
  seatsTitle: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 18,
    color: colors.text.primary,
  },
  countText: {
    fontFamily: "Nunito_700Bold",
    fontSize: 14,
    color: colors.text.secondary,
  },
  seatsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: spacing[3],
  },
  seatCard: {
    width: 88,
    height: 100,
    borderRadius: radii.lg,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg.elevated,
    borderWidth: 2,
    borderColor: colors.border.subtle,
  },
  seatEmpty: {
    borderColor: colors.border.subtle,
  },
  seatFilled: {
    borderColor: colors.gold,
    backgroundColor: colors.card.highlight,
  },
  emptySeat: {
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 13,
    color: colors.text.muted,
  },
  inviteText: {
    fontSize: 11,
    color: colors.text.muted,
    marginTop: spacing[1],
  },
  filledSeat: {
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  playerName: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 13,
    color: colors.text.primary,
    marginTop: spacing[2],
    maxWidth: 60,
    textAlign: "center",
  },
  crownWrap: {
    position: "absolute",
    top: -6,
    right: -6,
    alignItems: "center",
  },
  hostText: {
    fontSize: 8,
    color: colors.gold,
    fontWeight: "800",
    marginTop: 2,
  },
  controls: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    maxWidth: 340,
    alignSelf: "center",
    gap: spacing[3],
  },
});
