import React, { useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path } from "react-native-svg";
import { BottomNav } from "../components/BottomNav";
import { GameInput } from "../components/ui/GameInput";
import {
  GameSession,
  type FriendResultView,
  type FriendStateView,
} from "../ws/GameSession";
import { useDesignScale } from "../theme";

const AVATAR_PALETTE = ["#2BA3F5", "#E53946", "#22A858", "#FFD21F", "#9B5DE5"];

type Props = {
  onBack?: () => void;
  onHome?: () => void;
  onProfile?: () => void;
  onFriends?: () => void;
  /** Invite a friend into a match (App creates/uses the room). */
  onInviteFriend?: (uid: string, name: string) => void;
};

function failureText(result: FriendResultView): string {
  switch (result.failure) {
    case "invalid_code":
      return "Friend codes are 6 letters or numbers";
    case "unknown_code":
      return "No player has that code";
    case "self_request":
      return "That is your own code";
    case "already_friends":
      return "You are already friends";
    case "request_exists":
      return "Request already sent — waiting for them";
    case "request_not_found":
      return "That request is no longer available";
    case "not_friends":
      return "They are not on your friend list";
    case "not_in_room":
      return "Create a room before inviting";
    default:
      return result.message ?? "Something went wrong. Try again.";
  }
}

export function FriendsScreen({
  onBack,
  onHome,
  onProfile,
  onFriends,
  onInviteFriend,
}: Props): React.ReactNode {
  void onBack;
  const { s } = useDesignScale();
  const [friends, setFriends] = useState<FriendStateView | null>(null);
  const [codeInput, setCodeInput] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const unsubscribe = GameSession.subscribe({
      onFriends: (state) => setFriends(state),
      onFriendResult: (result) => {
        setBusy(false);
        if (result.ok) {
          if (result.action === "request") {
            setCodeInput("");
            setNotice(
              result.autoAccepted
                ? `${result.targetName ?? "They"} added you back — you are friends now`
                : `Request sent to ${result.targetName ?? "your friend"}`,
            );
          } else if (result.action === "respond") {
            setNotice(
              result.autoAccepted ? "Friend added" : "Request declined",
            );
          } else if (result.action === "remove") {
            setNotice("Friend removed");
          } else if (result.action === "invite") {
            setNotice(
              result.delivered
                ? "Invite sent — waiting for them to join"
                : "Invite queued, but they are offline right now",
            );
          }
          return;
        }
        setNotice(failureText(result));
      },
    });
    GameSession.syncFriends();
    return unsubscribe;
  }, []);

  const addFriend = () => {
    const code = codeInput.trim().toUpperCase();
    if (code.length !== 6) {
      setNotice("Friend codes are 6 letters or numbers");
      return;
    }
    setBusy(true);
    GameSession.addFriend(code);
  };

  const shareCode = async () => {
    const code = friends?.code ?? "";
    if (!code) return;
    try {
      await Share.share({
        title: "Add me on LudoSoo",
        message: `Add me on LudoSoo — my friend code is ${code}`,
      });
    } catch {
      setNotice("Could not open the share menu");
    }
  };

  const friendList = friends?.friends ?? [];
  const incoming = friends?.incoming ?? [];
  const outgoing = friends?.outgoing ?? [];

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#2A62D6", "#123C9C", "#0A2159"]}
        start={{ x: 0.25, y: 0.05 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: s * 110 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.topBar}>
          <Text style={styles.title}>Friends</Text>
        </View>

        {/* Your share code */}
        <Pressable
          onPress={() => void shareCode()}
          style={[styles.codeCard, { marginTop: s * 12 }]}
        >
          <View style={styles.codeInfo}>
            <Text style={styles.codeLabel}>YOUR FRIEND CODE</Text>
            <Text style={styles.codeValue}>
              {friends?.code ? friends.code : "······"}
            </Text>
          </View>
          <View style={styles.shareBtn}>
            <Text style={styles.shareBtnText}>SHARE</Text>
          </View>
        </Pressable>

        {/* Add by code */}
        <View style={styles.addRow}>
          <GameInput
            scale={s}
            containerStyle={styles.addInput}
            value={codeInput}
            onChangeText={(text) => setCodeInput(text.toUpperCase())}
            placeholder="Friend code"
            maxLength={6}
            autoCapitalize="characters"
            autoCorrect={false}
            onSubmitEditing={addFriend}
            returnKeyType="send"
          />
          <Pressable
            onPress={addFriend}
            disabled={busy}
            style={[styles.addBtn, busy && styles.addBtnBusy]}
          >
            <Text style={styles.addBtnText}>ADD</Text>
          </Pressable>
        </View>

        {notice ? <Text style={styles.notice}>{notice}</Text> : null}

        {incoming.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>FRIEND REQUESTS</Text>
            {incoming.map((request) => (
              <View key={request.requestId} style={styles.requestRow}>
                <View style={styles.trainerInfo}>
                  <Text style={styles.friendName}>{request.displayName}</Text>
                  <Text style={styles.statusText}>wants to be friends</Text>
                </View>
                <Pressable
                  onPress={() =>
                    GameSession.respondFriend(request.requestId, true)
                  }
                  style={[styles.pillBtn, styles.acceptBtn]}
                >
                  <Text style={styles.pillText}>ACCEPT</Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    GameSession.respondFriend(request.requestId, false)
                  }
                  style={[styles.pillBtn, styles.declineBtn]}
                >
                  <Text style={styles.pillText}>X</Text>
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {friendList.length > 0
              ? `FRIENDS · ${friendList.length}`
              : "FRIENDS"}
          </Text>
          {friendList.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>No friends yet</Text>
              <Text style={styles.emptyText}>
                Share your code, or enter a friend’s code above.
              </Text>
            </View>
          ) : (
            friendList.map((friend, index) => (
              <View key={friend.uid} style={styles.friendRow}>
                <View
                  style={[
                    styles.avatar,
                    {
                      backgroundColor:
                        AVATAR_PALETTE[index % AVATAR_PALETTE.length],
                    },
                  ]}
                >
                  <Svg width={20} height={24} viewBox="0 0 28 34">
                    <Circle cx="14" cy="17" r="6" fill="#fff" />
                    <Path
                      d="M8 16h12l4 16H4z"
                      fill="none"
                      stroke="#fff"
                      strokeWidth={2}
                    />
                  </Svg>
                </View>
                <View style={styles.trainerInfo}>
                  <Text style={styles.friendName}>{friend.displayName}</Text>
                  <View style={styles.statusWrap}>
                    <View
                      style={[
                        styles.statusDot,
                        friend.status === "online" && styles.statusOnline,
                        friend.status === "playing" && styles.statusPlaying,
                      ]}
                    />
                    <Text style={styles.statusText}>
                      {friend.status === "online"
                        ? "Online"
                        : friend.status === "playing"
                          ? "In a match"
                          : "Offline"}
                    </Text>
                  </View>
                </View>
                {onInviteFriend ? (
                  <Pressable
                    onPress={() =>
                      onInviteFriend(friend.uid, friend.displayName)
                    }
                    style={styles.inviteBtn}
                  >
                    <Text style={styles.inviteBtnText}>INVITE</Text>
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={() => GameSession.removeFriend(friend.uid)}
                  style={styles.removeBtn}
                  accessibilityLabel={`Remove ${friend.displayName}`}
                >
                  <Svg
                    width={16}
                    height={16}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#FF8A96"
                    strokeWidth={2.5}
                  >
                    <Path d="M5 5l14 14M19 5L5 19" />
                  </Svg>
                </Pressable>
              </View>
            ))
          )}
        </View>

        {outgoing.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>SENT REQUESTS</Text>
            {outgoing.map((request) => (
              <View key={request.requestId} style={styles.outgoingRow}>
                <Text style={styles.friendName}>{request.displayName}</Text>
                <Text style={styles.pendingText}>PENDING</Text>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>

      <BottomNav
        active="friends"
        onHome={onHome}
        onFriends={onFriends}
        onProfile={onProfile}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 20 },
  topBar: { flexDirection: "row", alignItems: "center", gap: 12 },
  title: {
    flex: 1,
    fontFamily: "LilitaOne_400Regular",
    fontSize: 28,
    color: "#FFD34D",
  },
  codeCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    backgroundColor: "#0A2159",
    borderWidth: 2,
    borderColor: "#FFD34D",
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  codeInfo: { flex: 1 },
  codeLabel: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    color: "#9CC2FF",
  },
  codeValue: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 26,
    letterSpacing: 5,
    color: "#FFD34D",
  },
  shareBtn: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: "#173F9E",
    borderWidth: 2,
    borderColor: "#7FA4F5",
  },
  shareBtnText: { color: "#fff", fontWeight: "900", fontSize: 12 },
  addRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
  },
  addInput: {
    flex: 1,
  },
  addBtn: {
    height: 48,
    paddingHorizontal: 18,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#22A858",
    borderWidth: 2,
    borderColor: "#86F2B9",
  },
  addBtnBusy: { opacity: 0.6 },
  addBtnText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 15,
    color: "#fff",
  },
  notice: {
    marginTop: 10,
    fontSize: 13,
    fontWeight: "800",
    color: "#FFE9A8",
  },
  section: { marginTop: 18 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1.2,
    color: "#9CC2FF",
    marginBottom: 8,
  },
  empty: {
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#4F7BE0",
    backgroundColor: "#12337F",
    padding: 16,
  },
  emptyTitle: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 18,
    color: "#fff",
  },
  emptyText: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: "700",
    color: "#DCE8FF",
  },
  friendRow: {
    minHeight: 64,
    borderRadius: 16,
    backgroundColor: "#173F9E",
    borderWidth: 2,
    borderColor: "#4F7BE0",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  requestRow: {
    minHeight: 60,
    borderRadius: 16,
    backgroundColor: "#12337F",
    borderWidth: 2,
    borderColor: "#FFD34D",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  outgoingRow: {
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: "#12337F",
    borderWidth: 1,
    borderColor: "#4F7BE0",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    marginBottom: 8,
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
  trainerInfo: { flex: 1 },
  friendName: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 18,
    letterSpacing: 0.4,
    color: "#fff",
  },
  statusWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 2,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#5C79C4",
  },
  statusOnline: { backgroundColor: "#22A858" },
  statusPlaying: { backgroundColor: "#F5B82E" },
  statusText: { fontSize: 12, fontWeight: "800", color: "#DCE8FF" },
  inviteBtn: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 2,
    borderColor: "#F5B82E",
  },
  inviteBtnText: { fontSize: 12, fontWeight: "900", color: "#fff" },
  removeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FF8A96",
  },
  pillBtn: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 2,
  },
  acceptBtn: { backgroundColor: "#167B41", borderColor: "#86F2B9" },
  declineBtn: { backgroundColor: "#7F2437", borderColor: "#FF9AA3" },
  pillText: { color: "#fff", fontWeight: "900", fontSize: 12 },
  pendingText: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1,
    color: "#9CC2FF",
  },
});
