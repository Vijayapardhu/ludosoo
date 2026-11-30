import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  TextInput,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path } from "react-native-svg";
import { colors, spacing, radii, typography } from "../theme";
import { BottomNav } from "../components/BottomNav";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

export type Friend = {
  uid: string;
  name: string;
  status: "online" | "playing" | "offline";
  avatarColor: string;
};

const SEED_FRIENDS: Friend[] = [
  { uid: "f1", name: "Arjun", status: "online", avatarColor: "#2BA3F5" },
  { uid: "f2", name: "Priya", status: "playing", avatarColor: "#E53946" },
  { uid: "f3", name: "Rohan", status: "offline", avatarColor: "#22A858" },
  { uid: "f4", name: "Sneha", status: "online", avatarColor: "#FFD21F" },
  { uid: "f5", name: "Karan", status: "offline", avatarColor: "#9B5DE5" },
];

const AVATAR_PALETTE = ["#2BA3F5", "#E53946", "#22A858", "#FFD21F", "#9B5DE5"];

type Props = {
  onBack?: () => void;
  onHome?: () => void;
  onProfile?: () => void;
  onFriends?: () => void;
  onInvite?: (friend: Friend) => void;
  onAddFriend?: (name: string) => void;
};

export function FriendsScreen({
  onBack,
  onHome,
  onProfile,
  onFriends,
  onInvite,
  onAddFriend,
}: Props): React.ReactNode {
  void onBack; // back arrow removed; navigation handled by bottom nav
  const [friends, setFriends] = useState<Friend[]>(SEED_FRIENDS);
  const [newName, setNewName] = useState("");
  const [invited, setInvited] = useState<Record<string, boolean>>({});

  const addFriend = () => {
    const name = newName.trim();
    if (!name) return;
    const uid = `local_${Date.now()}`;
    const avatarColor =
      AVATAR_PALETTE[friends.length % AVATAR_PALETTE.length] ?? "#2BA3F5";
    const friend: Friend = { uid, name, status: "offline", avatarColor };
    setFriends((prev) => [friend, ...prev]);
    setNewName("");
    onAddFriend?.(name);
  };

  const removeFriend = (uid: string) => {
    setFriends((prev) => prev.filter((f) => f.uid !== uid));
  };

  const invite = (f: Friend) => {
    setInvited((prev) => ({ ...prev, [f.uid]: true }));
    onInvite?.(f);
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#2A62D6", "#123C9C", "#0A2159"]}
        start={{ x: 0.25, y: 0.05 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.topBar}>
        <Text style={styles.title}>Friends</Text>
      </View>

      {/* Add friend */}
      <View style={styles.addRow}>
        <TextInput
          style={styles.addInput}
          placeholder="Add friend by name"
          placeholderTextColor="#9CC2FF"
          value={newName}
          onChangeText={setNewName}
          onSubmitEditing={addFriend}
        />
        <TouchableOpacity style={styles.addFriendBtn} onPress={addFriend}>
          <Text style={styles.addFriendBtnText}>+ Add Friend</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.list}>
        {friends.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No friends yet. Add one above.</Text>
          </View>
        ) : (
          friends.map((f) => (
            <View key={f.uid} style={styles.friendRow}>
              <View style={[styles.avatar, { backgroundColor: f.avatarColor }]}>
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
              <View style={styles.info}>
                <Text style={styles.friendName}>{f.name}</Text>
                <View style={styles.statusWrap}>
                  <View
                    style={[
                      styles.statusDot,
                      f.status === "online" && styles.statusOnline,
                      f.status === "playing" && styles.statusPlaying,
                    ]}
                  />
                  <Text style={styles.statusText}>
                    {f.status === "online"
                      ? "Online"
                      : f.status === "playing"
                        ? "Playing"
                        : "Offline"}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={[
                  styles.inviteBtn,
                  invited[f.uid] && styles.inviteBtnSent,
                ]}
                onPress={() => invite(f)}
                disabled={invited[f.uid]}
              >
                <Text style={styles.inviteBtnText}>
                  {invited[f.uid] ? "Invited" : "Invite"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.removeBtn}
                onPress={() => removeFriend(f.uid)}
              >
                <Svg
                  width={18}
                  height={18}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#FF8A96"
                  strokeWidth={2}
                >
                  <Path d="M5 5l14 14M19 5L5 19" />
                </Svg>
              </TouchableOpacity>
            </View>
          ))
        )}
      </View>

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
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 20,
    paddingHorizontal: 16,
  },
  title: {
    flex: 1,
    fontFamily: "LilitaOne_400Regular",
    fontSize: 28,
    color: "#FFD34D",
  },
  addRow: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
  },
  addInput: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#173F9E",
    borderWidth: 2,
    borderColor: "#7FA4F5",
    paddingHorizontal: 12,
    color: "#fff",
    fontWeight: "700",
  },
  addFriendBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 0,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: "#173F9E",
    borderWidth: 2,
    borderColor: "#7FA4F5",
    justifyContent: "center",
  },
  addFriendBtnText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 14,
    color: "#fff",
  },
  list: {
    flex: 1,
    paddingHorizontal: 16,
    paddingBottom: 90,
  },
  empty: {
    marginTop: 24,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#DCE8FF",
  },
  friendRow: {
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
  info: { flex: 1 },
  friendName: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 19,
    letterSpacing: 0.5,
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
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 2,
    borderColor: "#F5B82E",
  },
  inviteBtnSent: { borderColor: "#22A858", opacity: 0.7 },
  inviteBtnText: { fontSize: 12, fontWeight: "800", color: "#fff" },
  removeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FF8A96",
  },
});
