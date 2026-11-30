import React from "react";
import { View, Text, TouchableOpacity, FlatList, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path } from "react-native-svg";
import { GameButton } from "../components/ui/GameButton";
import { Avatar } from "../components/ui/Avatar";
import { colors, spacing, typography, radii } from "../theme";

type Friend = {
  id: string;
  name: string;
  status: "online" | "offline" | "playing";
  avatarIndex: number;
};

const MOCK_FRIENDS: Friend[] = [
  { id: "f1", name: "Arjun", status: "online", avatarIndex: 0 },
  { id: "f2", name: "Priya", status: "playing", avatarIndex: 1 },
  { id: "f3", name: "Rohan", status: "offline", avatarIndex: 2 },
  { id: "f4", name: "Sneha", status: "online", avatarIndex: 3 },
  { id: "f5", name: "Karan", status: "offline", avatarIndex: 4 },
];

export function FriendsScreen({
  onBack,
}: {
  onBack: () => void;
}): React.ReactNode {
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
          <Text style={styles.title}>Friends</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Your Friends</Text>
            <Text style={styles.countText}>
              {MOCK_FRIENDS.length} friends
            </Text>
          </View>
          <FlatList
            data={MOCK_FRIENDS}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.friendRow} onPress={() => {}}>
                <Avatar index={item.avatarIndex} size={44} />
                <View style={styles.friendInfo}>
                  <Text style={styles.friendName}>{item.name}</Text>
                  <View style={styles.statusRow}>
                    <View
                      style={[
                        styles.statusDot,
                        item.status === "online"
                          ? styles.statusOnline
                          : item.status === "playing"
                          ? styles.statusPlaying
                          : styles.statusOffline,
                      ]}
                    />
                    <Text style={styles.statusText}>
                      {item.status === "online"
                        ? "Online"
                        : item.status === "playing"
                        ? "In a match"
                        : "Offline"}
                    </Text>
                  </View>
                </View>
                <GameButton
                  title="Invite"
                  variant="ghost"
                  size="sm"
                  onPress={() => {}}
                />
              </TouchableOpacity>
            )}
            keyExtractor={(item) => item.id}
          />
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Add Friend</Text>
          </View>
          <View style={styles.addFriendRow}>
            <View style={styles.inputWrap}>
              <TextInputPlaceholder />
            </View>
            <GameButton title="Add" variant="blue" onPress={() => {}} />
          </View>
          <Text style={styles.hintText}>
            Share your room code with friends to play together.
          </Text>
        </View>
      </View>
    </View>
  );
}

function TextInputPlaceholder() {
  return (
    <View style={styles.fakeInput} />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    flex: 1,
    justifyContent: "flex-start",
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
  title: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 32,
    color: colors.text.primary,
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
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: spacing[4],
  },
  sectionTitle: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 18,
    color: colors.text.primary,
  },
  countText: {
    fontFamily: "Nunito_700Bold",
    fontSize: 14,
    color: colors.text.secondary,
  },
  friendRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.bg.elevated,
    borderRadius: radii.md,
    padding: spacing[3],
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  friendInfo: {
    flex: 1,
    marginHorizontal: spacing[3],
  },
  friendName: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 15,
    color: colors.text.primary,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    marginTop: spacing[1],
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusOnline: { backgroundColor: colors.success },
  statusPlaying: { backgroundColor: colors.gold },
  statusOffline: { backgroundColor: colors.text.disabled },
  statusText: {
    fontSize: 11,
    color: colors.text.secondary,
    fontFamily: "Nunito_700Bold",
  },
  addFriendRow: {
    flexDirection: "row",
    gap: spacing[2],
  },
  inputWrap: {
    flex: 1,
  },
  fakeInput: {
    height: 48,
    backgroundColor: colors.bg.elevated,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  hintText: {
    fontFamily: "Nunito_700Bold",
    fontSize: 13,
    color: colors.text.muted,
    textAlign: "center",
    marginTop: spacing[3],
  },
});
