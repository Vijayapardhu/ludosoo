import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path } from "react-native-svg";
import { colors, spacing, radii, typography } from "../theme";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const BACK_PATH = "M10 6l-6 6 6 6M4 12h10a6 6 0 0 1 6 6";

type Friend = {
  uid: string;
  name: string;
  status: "online" | "playing" | "offline";
  avatarColor: string;
};

const FRIENDS: Friend[] = [
  { uid: "f1", name: "Arjun", status: "online", avatarColor: "#2BA3F5" },
  { uid: "f2", name: "Priya", status: "playing", avatarColor: "#E53946" },
  { uid: "f3", name: "Rohan", status: "offline", avatarColor: "#22A858" },
  { uid: "f4", name: "Sneha", status: "online", avatarColor: "#FFD21F" },
  { uid: "f5", name: "Karan", status: "offline", avatarColor: "#9B5DE5" },
];

type Props = { onBack: () => void };

export function FriendsScreen({ onBack }: Props): React.ReactNode {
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
            <Path d={BACK_PATH} />
          </Svg>
        </TouchableOpacity>
        <Text style={styles.title}>Friends</Text>
      </View>

      <View style={styles.list}>
        {FRIENDS.map((f) => (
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
            <TouchableOpacity style={styles.inviteBtn} onPress={() => {}}>
              <Text style={styles.inviteBtnText}>Invite</Text>
            </TouchableOpacity>
          </View>
        ))}
        <View style={styles.addRow}>
          <TouchableOpacity style={styles.addFriendBtn} onPress={() => {}}>
            <Text style={styles.addFriendBtnText}>+ Add Friend</Text>
          </TouchableOpacity>
        </View>
      </View>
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
  list: {
    flex: 1,
    paddingHorizontal: 16,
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
  info: {
    flex: 1,
  },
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
  statusOnline: {
    backgroundColor: "#22A858",
  },
  statusPlaying: {
    backgroundColor: "#F5B82E",
  },
  statusText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#DCE8FF",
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
  addRow: {
    paddingHorizontal: 16,
    marginTop: 10,
  },
  addFriendBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: "#173F9E",
    borderWidth: 2,
    borderColor: "#7FA4F5",
    justifyContent: "center",
  },
  addFriendBtnText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 20,
    color: "#fff",
  },
});
