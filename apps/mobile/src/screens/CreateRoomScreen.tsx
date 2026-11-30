import React, { useState } from "react";
import { View, Text, TouchableOpacity, FlatList, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Rect, Path } from "react-native-svg";
import { useAuth } from "../auth/AuthContext";
import { GameSession } from "../ws/GameSession";
import { GameButton } from "../components/ui/GameButton";
import { colors, spacing, typography, radii } from "../theme";

type RoomMode = {
  key: string;
  label: string;
  desc: string;
  playerCounts: number[];
};

const MODES: RoomMode[] = [
  {
    key: "classic",
    label: "Classic",
    desc: "Standard 4-player board",
    playerCounts: [2, 3, 4],
  },
  {
    key: "extended-6p-v1",
    label: "Extended 6p",
    desc: "Radial board · 6 players",
    playerCounts: [6],
  },
  {
    key: "extended-8p-v1",
    label: "Extended 8p",
    desc: "Radial board · 8 players",
    playerCounts: [8],
  },
  {
    key: "extended-5p-on-6p",
    label: "5 on 6p",
    desc: "5 players on 6p board",
    playerCounts: [5],
  },
  {
    key: "extended-7p-on-8p",
    label: "7 on 8p",
    desc: "7 players on 8p board",
    playerCounts: [7],
  },
];

export function CreateRoomScreen({
  onBack,
  onCreate,
}: {
  onBack: () => void;
  onCreate: (rulesetId: string, playerCount: number) => void;
}): React.ReactNode {
  const { user } = useAuth();
  const [selectedMode, setSelectedMode] = useState<RoomMode>(MODES[0]);
  const [playerCount, setPlayerCount] = useState<number>(4);
  const [rulesetId, setRulesetId] = useState("classic-v1");
  const [extraTurnOnSix, setExtraTurnOnSix] = useState(true);
  const [threeSixesRule, setThreeSixesRule] = useState(true);

  const validCounts = selectedMode.playerCounts;
  const isCountValid = validCounts.includes(playerCount);

  const handleCreate = async () => {
    if (!isCountValid) return;
    onCreate(rulesetId, playerCount);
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
          <Text style={styles.title}>Create Room</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Game Mode</Text>
          <FlatList
            data={MODES}
            renderItem={({ item }) => {
              const selected = selectedMode.key === item.key;
              return (
                <TouchableOpacity
                  key={item.key}
                  style={[
                    styles.modeTile,
                    selected && styles.modeTileSelected,
                  ]}
                  onPress={() => {
                    setSelectedMode(item);
                    const firstValid = item.playerCounts[0];
                    setPlayerCount(firstValid);
                    setRulesetId(item.key === "classic" ? "classic-v1" : item.key);
                  }}
                >
                  <Text style={[styles.modeLabel, selected && styles.modeLabelSelected]}>
                    {item.label}
                  </Text>
                  <Text style={styles.modeDesc}>{item.desc}</Text>
                </TouchableOpacity>
              );
            }}
            keyExtractor={(item) => item.key}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.modeList}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Players</Text>
          <View style={styles.chipRow}>
            {[2, 3, 4, 5, 6, 7, 8].map((count) => {
              const selected = playerCount === count;
              const valid = validCounts.includes(count);
              return (
                <TouchableOpacity
                  key={count}
                  style={[
                    styles.chip,
                    selected && styles.chipSelected,
                    !valid && styles.chipDisabled,
                  ]}
                  onPress={valid ? () => setPlayerCount(count) : undefined}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                    {count}
                  </Text>
                  {!valid && <Text style={styles.chipLocked}>Locked</Text>}
                </TouchableOpacity>
              );
            })}
          </View>
          {!isCountValid && (
            <Text style={styles.invalidCount}>
              {selectedMode.label} only supports {validCounts.join(", ")} players
            </Text>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Rules</Text>
          <View style={styles.toggleRow}>
            <ToggleRow
              label="Extra turn on 6"
              value={extraTurnOnSix}
              onToggle={setExtraTurnOnSix}
            />
            <ToggleRow
              label="3 sixes = skip turn"
              value={threeSixesRule}
              onToggle={setThreeSixesRule}
            />
          </View>
        </View>

        <GameButton
          title="CREATE ROOM"
          onPress={handleCreate}
          disabled={!isCountValid}
        />
      </View>
    </View>
  );
}

function ToggleRow({
  label,
  value,
  onToggle,
}: {
  label: string;
  value: boolean;
  onToggle: (v: boolean) => void;
}) {
  return (
    <View style={styles.toggleRowItem}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <TouchableOpacity
        style={[styles.toggle, value && styles.toggleOn]}
        onPress={() => onToggle(!value)}
      >
        <View style={styles.toggleKnob} />
      </TouchableOpacity>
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
  sectionTitle: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 18,
    color: colors.text.primary,
    marginBottom: spacing[3],
  },
  modeList: {
    paddingHorizontal: -spacing[2],
  },
  modeTile: {
    width: 120,
    padding: spacing[4],
    borderRadius: radii.lg,
    backgroundColor: colors.bg.elevated,
    borderWidth: 2,
    borderColor: colors.border.subtle,
    marginHorizontal: spacing[2],
  },
  modeTileSelected: {
    borderColor: colors.gold,
    backgroundColor: colors.card.highlight,
  },
  modeLabel: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 20,
    color: colors.text.primary,
    marginBottom: spacing[1],
  },
  modeLabelSelected: {
    color: colors.gold,
  },
  modeDesc: {
    fontSize: 12,
    color: colors.text.muted,
    fontFamily: "Nunito_700Bold",
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: spacing[2],
  },
  chip: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg.elevated,
    borderWidth: 2,
    borderColor: colors.border.subtle,
  },
  chipSelected: {
    borderColor: colors.gold,
    backgroundColor: colors.card.highlight,
  },
  chipDisabled: {
    borderColor: colors.border.subtle,
    opacity: 0.5,
  },
  chipText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 20,
    color: colors.text.primary,
  },
  chipTextSelected: {
    color: colors.gold,
  },
  chipLocked: {
    position: "absolute",
    bottom: -14,
    fontSize: 10,
    color: colors.text.muted,
    fontFamily: "Nunito_700Bold",
  },
  invalidCount: {
    fontFamily: "Nunito_700Bold",
    fontSize: 13,
    color: colors.error,
    marginTop: spacing[2],
    textAlign: "center",
  },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  toggleRowItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
  },
  toggleLabel: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 14,
    color: colors.text.primary,
  },
  toggle: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.border.subtle,
    borderWidth: 2,
    borderColor: colors.gold,
  },
  toggleOn: {
    backgroundColor: colors.gold,
  },
  toggleKnob: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#fff",
    position: "absolute",
    left: 2,
    top: 2,
  },
});
