import React, { useEffect, useState } from "react";
import {
  Clipboard,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { GameBackground } from "../components/game/GameBackground";
import {
  GameSession,
  type FriendStateView,
  type QueueState,
} from "../ws/GameSession";
import { palette, useDesignScale } from "../theme";

type RoomPlayer = {
  seat?: number;
  /** Public display name the server puts on the seat label. */
  displayName?: string;
  connected?: boolean;
};

type Props = {
  onBack: () => void;
  queueState: QueueState | null;
  roomId: string | null;
  roomState: Record<string, unknown> | null;
  mySeat: number | null;
};

export function LobbyScreen({
  onBack,
  queueState,
  roomId,
  roomState,
  mySeat,
}: Props): React.ReactNode {
  const { s } = useDesignScale();
  const [notice, setNotice] = useState("");
  const [friendState, setFriendState] = useState<FriendStateView | null>(null);
  const [invitedUids, setInvitedUids] = useState<string[]>([]);
  const S = (value: number) => value * s;

  useEffect(() => {
    const unsubscribe = GameSession.subscribe({
      onFriends: (state) => setFriendState(state),
      onFriendResult: (result) => {
        if (result.action !== "invite") return;
        setNotice(
          result.ok
            ? result.delivered
              ? "Invite sent — waiting for them to join"
              : "They are offline right now; invite again later"
            : "Could not send that invite",
        );
      },
    });
    GameSession.syncFriends();
    return unsubscribe;
  }, []);
  const players = Array.isArray(roomState?.players)
    ? (roomState.players as RoomPlayer[])
    : [];
  const statePlayerCount = Number(roomState?.playerCount);
  const playerCount =
    queueState?.playerCount ??
    (Number.isFinite(statePlayerCount) && statePlayerCount > 0
      ? statePlayerCount
      : 4);
  const inQueue = !!queueState;
  const title = inQueue ? "QUICK MATCH" : "PRIVATE ROOM";
  const boardLabel = playerCount <= 4 ? "Classic board" : "Extended board";

  const copyCode = () => {
    if (!roomId) return;
    Clipboard.setString(roomId);
    setNotice("Room code copied");
  };

  const shareCode = async () => {
    if (!roomId) return;
    try {
      await Share.share({
        title: "Join my LudoSoo room",
        message: `Join my LudoSoo room with code ${roomId}`,
      });
    } catch {
      setNotice("Could not open the share menu");
    }
  };

  return (
    <GameBackground>
      <View style={[styles.root, { padding: S(18), paddingTop: S(52) }]}>
        <Pressable
          onPress={onBack}
          style={styles.back}
          accessibilityRole="button"
        >
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={[styles.eyebrow, { fontSize: S(12) }]}>{title}</Text>
        <Text style={[styles.title, { fontSize: S(30) }]}>
          {inQueue ? "Finding players" : "Waiting room"}
        </Text>
        <Text style={[styles.subtitle, { fontSize: S(14) }]}>
          {inQueue
            ? `${queueState.queuedPlayers} of ${playerCount} players found · ${boardLabel}`
            : `Game starts automatically when all ${playerCount} seats are filled · ${boardLabel}`}
        </Text>

        {roomId && !inQueue ? (
          <View style={[styles.codeCard, { marginTop: S(22), padding: S(14) }]}>
            <Text style={styles.codeLabel}>ROOM CODE</Text>
            <Text style={[styles.code, { fontSize: S(42) }]}>{roomId}</Text>
            <View style={[styles.actions, { gap: S(10), marginTop: S(8) }]}>
              <Pressable onPress={copyCode} style={styles.actionButton}>
                <Text style={styles.actionText}>Copy code</Text>
              </Pressable>
              <Pressable
                onPress={() => void shareCode()}
                style={styles.actionButton}
              >
                <Text style={styles.actionText}>Share invite</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {inQueue ? (
          <View
            style={[styles.queueCard, { marginTop: S(24), padding: S(18) }]}
          >
            <View style={styles.spinnerDot} />
            <Text style={[styles.queueTitle, { fontSize: S(18) }]}>
              Searching public queue
            </Text>
            <Text style={styles.queueBody}>
              You’ll be taken straight to the board when the table is full.
            </Text>
          </View>
        ) : (
          <View style={[styles.players, { marginTop: S(22), gap: S(8) }]}>
            {Array.from(
              { length: Math.max(2, Math.min(6, playerCount)) },
              (_, seat) => {
                const player = players.find(
                  (candidate) => candidate.seat === seat,
                );
                const occupied = !!player;
                const departed = occupied && player?.connected === false;
                const isMe = occupied && !departed && seat === mySeat;
                const seatName = (player?.displayName ?? "").trim();
                const label = departed
                  ? `${seatName || `Player ${seat + 1}`} left`
                  : isMe
                    ? `${seatName || "You"} (you)`
                    : occupied
                      ? seatName || `Player ${seat + 1}`
                      : "Waiting for player";
                return (
                  <View key={seat} style={styles.playerRow}>
                    <View
                      style={[
                        styles.seatBadge,
                        {
                          backgroundColor: occupied
                            ? seatColor(seat)
                            : "#0A1F57",
                        },
                      ]}
                    >
                      <Text style={styles.seatNumber}>{seat + 1}</Text>
                    </View>
                    <Text
                      style={[
                        styles.playerName,
                        !occupied && styles.waitingName,
                      ]}
                    >
                      {label}
                    </Text>
                    {isMe ? <Text style={styles.youTag}>YOU</Text> : null}
                    {seat === 0 && occupied ? (
                      <Text style={styles.hostTag}>HOST</Text>
                    ) : null}
                  </View>
                );
              },
            )}
          </View>
        )}

        {notice ? <Text style={styles.notice}>{notice}</Text> : null}

        {!inQueue && roomId && (friendState?.friends.length ?? 0) > 0 ? (
          <View style={[styles.friends, { marginTop: S(16), gap: S(6) }]}>
            <Text style={styles.friendsLabel}>INVITE A FRIEND</Text>
            {(friendState?.friends ?? []).slice(0, 4).map((friend) => {
              const invited = invitedUids.includes(friend.uid);
              return (
                <View key={friend.uid} style={styles.friendRow}>
                  <View
                    style={[
                      styles.friendDot,
                      friend.status === "online" && styles.friendDotOnline,
                      friend.status === "playing" && styles.friendDotPlaying,
                    ]}
                  />
                  <Text style={styles.friendName} numberOfLines={1}>
                    {friend.displayName}
                  </Text>
                  <Pressable
                    disabled={invited}
                    onPress={() => {
                      GameSession.inviteFriend(friend.uid, roomId);
                      setInvitedUids((prev) => [...prev, friend.uid]);
                    }}
                    style={[
                      styles.friendInvite,
                      invited && styles.friendInvited,
                    ]}
                  >
                    <Text style={styles.friendInviteText}>
                      {invited ? "SENT" : "INVITE"}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        ) : null}

        <View style={styles.spacer} />
        <Pressable
          onPress={onBack}
          style={[styles.leave, { minHeight: S(56) }]}
        >
          <Text style={[styles.leaveText, { fontSize: S(16) }]}>
            {inQueue ? "CANCEL SEARCH" : "LEAVE ROOM"}
          </Text>
        </Pressable>
      </View>
    </GameBackground>
  );
}

function seatColor(seat: number): string {
  return (
    ["#E53946", "#22A858", "#FFD21F", "#2BA3F5", "#9B5DE5", "#FF8A1F"][seat] ??
    palette.blue
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  back: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0A1F57",
    borderWidth: 2,
    borderColor: palette.gold,
    marginBottom: 18,
  },
  backText: { color: "#FFFFFF", fontSize: 32, lineHeight: 34, marginTop: -4 },
  eyebrow: {
    color: palette.gold,
    fontFamily: "Nunito_800ExtraBold",
    letterSpacing: 1.5,
  },
  title: { color: "#FFFFFF", fontFamily: "LilitaOne_400Regular", marginTop: 4 },
  subtitle: { color: "#DCE8FF", lineHeight: 21, marginTop: 6 },
  codeCard: {
    borderRadius: 18,
    alignItems: "center",
    backgroundColor: "#0A1F57",
    borderWidth: 2,
    borderColor: palette.gold,
  },
  codeLabel: {
    color: "#DCE8FF",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
  },
  code: {
    color: palette.gold,
    fontFamily: "LilitaOne_400Regular",
    letterSpacing: 7,
  },
  actions: { flexDirection: "row", width: "100%" },
  actionButton: {
    flex: 1,
    minHeight: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#173F9E",
    borderWidth: 1,
    borderColor: "#7FA4F5",
  },
  actionText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" },
  players: { flexDirection: "column" },
  playerRow: {
    minHeight: 56,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#4F7BE0",
    backgroundColor: "#173F9E",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 10,
  },
  seatBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  seatNumber: { color: "#FFFFFF", fontSize: 13, fontWeight: "900" },
  playerName: {
    flex: 1,
    color: "#FFFFFF",
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 15,
  },
  waitingName: { color: "#B9CBF5" },
  youTag: { color: "#86F2B9", fontSize: 10, fontWeight: "900" },
  hostTag: { color: palette.gold, fontSize: 10, fontWeight: "900" },
  queueCard: {
    borderRadius: 18,
    backgroundColor: "#0A1F57",
    borderWidth: 2,
    borderColor: "#4F7BE0",
    alignItems: "center",
  },
  spinnerDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: palette.gold,
    marginBottom: 12,
  },
  queueTitle: { color: "#FFFFFF", fontFamily: "LilitaOne_400Regular" },
  queueBody: {
    color: "#B9CBF5",
    fontSize: 13,
    textAlign: "center",
    marginTop: 6,
  },
  notice: {
    color: "#86F2B9",
    fontSize: 12,
    marginTop: 10,
    textAlign: "center",
  },
  spacer: { flex: 1 },
  friends: { flexDirection: "column" },
  friendsLabel: {
    color: "#9CC2FF",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  friendRow: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#4F7BE0",
    backgroundColor: "#12337F",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 10,
  },
  friendDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#5C79C4",
  },
  friendDotOnline: { backgroundColor: "#22A858" },
  friendDotPlaying: { backgroundColor: "#F5B82E" },
  friendName: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  friendInvite: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1.5,
    borderColor: "#F5B82E",
  },
  friendInvited: { borderColor: "#22A858", opacity: 0.7 },
  friendInviteText: { color: "#FFFFFF", fontSize: 11, fontWeight: "900" },
  leave: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#FF9AA3",
    backgroundColor: "#7F2437",
    alignItems: "center",
    justifyContent: "center",
  },
  leaveText: {
    color: "#FFFFFF",
    fontFamily: "LilitaOne_400Regular",
    letterSpacing: 0.6,
  },
});
