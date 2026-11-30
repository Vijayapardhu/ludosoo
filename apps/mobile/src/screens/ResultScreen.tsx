import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { GameButton } from "../components/ui/GameButton";
import { colors, spacing, typography, radii } from "../theme";

export function ResultScreen({
  standings,
  onRematch,
  onHome,
}: {
  standings: Array<{ uid: string; place: number; stats?: Record<string, number> }>;
  onRematch: () => void;
  onHome: () => void;
}): React.ReactNode {
  const [confetti, setConfetti] = useState(true);

  const winner = standings[0];
  const isWinner = winner && winner.uid === "current"; // placeholder - server provides uid

  useEffect(() => {
    setConfetti(true);
    setTimeout(() => setConfetti(false), 3000);
  }, []);

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#2A62D6", "#123C9C", "#0A2159"]}
        start={{ x: 0.25, y: 0.05 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.content}>
        {confetti && <ConfettiOverlay />}

        <View style={styles.ribbon}>
          <Text style={styles.ribbonText}>
            {isWinner ? "YOU WIN" : "MATCH ENDED"}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Standings</Text>
          <View style={styles.standingsList}>
            {standings.map((s, i) => (
              <View key={s.uid} style={styles.standingRow}>
                <View style={styles.placeBadge}>
                  <Text style={styles.placeText}>{i + 1}</Text>
                </View>
                <View style={styles.playerInfo}>
                  <Text style={styles.playerName}>
                    Player {i + 1}
                  </Text>
                  <Text style={styles.playerPlace}>Place {i + 1}</Text>
                </View>
                <View style={styles.wins}>
                  <Text style={styles.winsLabel}>Wins</Text>
                  <Text style={styles.winsValue}>
                    {s.stats?.games_won ?? "-"}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Statistics</Text>
          <View style={styles.statsRow}>
            <StatTile label="Games Won" value={standings[0]?.stats?.games_won ?? "-"} />
            <StatTile label="Tokens Captured" value={standings[0]?.stats?.tokens_captured ?? "-"} />
            <StatTile label="Tokens Lost" value={standings[0]?.stats?.tokens_lost ?? "-"} />
            <StatTile label="Win Streak" value={standings[0]?.stats?.win_streak ?? "-"} />
          </View>
        </View>

        <View style={styles.controls}>
          <GameButton title="Rematch" variant="blue" onPress={onRematch} />
          <GameButton title="Home" variant="ghost" onPress={onHome} />
        </View>
      </View>
    </View>
  );
}

function StatTile({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <View style={styles.statTile}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

function ConfettiOverlay() {
  return (
    <View style={styles.confetti}>
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
        <View
          key={i}
          style={[
            styles.confettiPiece,
            {
              left: Math.random() * 100,
              top: -20,
              backgroundColor:
                i % 3 === 0
                  ? colors.gold
                  : i % 3 === 1
                  ? colors.red
                  : colors.blue,
            },
          ]}
        />
      ))}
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
  ribbon: {
    backgroundColor: colors.red,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    alignSelf: "center",
    borderRadius: 4,
    marginBottom: spacing[4],
  },
  ribbonText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 32,
    color: colors.text.inverse,
    letterSpacing: 1,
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
  standingsList: {
    gap: spacing[2],
  },
  standingRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.bg.elevated,
    borderRadius: radii.md,
    padding: spacing[3],
    marginBottom: spacing[2],
  },
  placeBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.gold,
    marginRight: spacing[3],
  },
  placeText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 18,
    color: colors.text.inverse,
  },
  playerInfo: {
    flex: 1,
  },
  playerName: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 15,
    color: colors.text.primary,
  },
  playerPlace: {
    fontSize: 12,
    color: colors.text.muted,
    fontFamily: "Nunito_700Bold",
  },
  wins: {
    alignItems: "flex-end",
  },
  winsLabel: {
    fontSize: 11,
    color: colors.text.muted,
    fontFamily: "Nunito_700Bold",
  },
  winsValue: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.text.primary,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  statTile: {
    width: 72,
    backgroundColor: colors.bg.elevated,
    borderRadius: radii.md,
    padding: spacing[3],
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  statLabel: {
    fontSize: 10,
    color: colors.text.muted,
    fontFamily: "Nunito_700Bold",
    textAlign: "center",
    marginBottom: spacing[1],
  },
  statValue: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.text.primary,
    textAlign: "center",
  },
  controls: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    maxWidth: 340,
    alignSelf: "center",
    gap: spacing[3],
  },
  confetti: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 120,
  },
  confettiPiece: {
    width: 10,
    height: 10,
    position: "absolute",
    borderRadius: 2,
  },
});
