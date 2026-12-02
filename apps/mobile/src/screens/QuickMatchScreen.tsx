import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { GameBackground } from "../components/game/GameBackground";
import { palette, useDesignScale } from "../theme";

const PLAYER_COUNTS = [2, 4, 5, 6] as const;

type Props = {
  connected: boolean;
  error?: string | null;
  onBack: () => void;
  onSearch: (playerCount: number) => void;
};

export function QuickMatchScreen({
  connected,
  error,
  onBack,
  onSearch,
}: Props): React.ReactNode {
  const { s } = useDesignScale();
  const [playerCount, setPlayerCount] = useState<number>(4);
  const S = (value: number) => value * s;

  return (
    <GameBackground>
      <View style={[styles.root, { padding: S(18), paddingTop: S(54) }]}>
        <Pressable
          onPress={onBack}
          style={styles.back}
          accessibilityRole="button"
        >
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={[styles.eyebrow, { fontSize: S(12) }]}>PUBLIC MATCH</Text>
        <Text style={[styles.title, { fontSize: S(32) }]}>Quick match</Text>
        <Text style={[styles.subtitle, { fontSize: S(15) }]}>
          Choose a full table. The match starts when every seat is filled.
        </Text>

        <View style={[styles.connection, { marginTop: S(24) }]}>
          <View
            style={[
              styles.dot,
              { backgroundColor: connected ? "#56E39F" : "#FF8A8A" },
            ]}
          />
          <Text style={styles.connectionText}>
            {connected
              ? "Online service connected"
              : "Connecting to online service"}
          </Text>
        </View>

        <View style={[styles.options, { gap: S(10), marginTop: S(24) }]}>
          {PLAYER_COUNTS.map((count) => {
            const selected = playerCount === count;
            return (
              <Pressable
                key={count}
                onPress={() => setPlayerCount(count)}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                style={[
                  styles.option,
                  {
                    minHeight: S(70),
                    borderRadius: S(16),
                    paddingHorizontal: S(16),
                    borderColor: selected ? palette.gold : "#4F7BE0",
                    backgroundColor: selected ? "#214FA6" : "#102B5D",
                  },
                ]}
              >
                <View>
                  <Text style={[styles.optionTitle, { fontSize: S(19) }]}>
                    {count} players
                  </Text>
                  <Text style={[styles.optionNote, { fontSize: S(12) }]}>
                    {count <= 4 ? "Classic board" : "Extended board"}
                  </Text>
                </View>
                <View
                  style={[
                    styles.radio,
                    { borderColor: selected ? palette.gold : "#9AB4EF" },
                  ]}
                >
                  {selected ? <View style={styles.radioFill} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        {error ? (
          <Text
            accessibilityRole="alert"
            style={[styles.error, { marginTop: S(14) }]}
          >
            {error}
          </Text>
        ) : null}

        <View style={styles.spacer} />
        <Pressable
          onPress={() => connected && onSearch(playerCount)}
          disabled={!connected}
          accessibilityRole="button"
          style={[
            styles.search,
            {
              minHeight: S(58),
              borderRadius: S(16),
              opacity: connected ? 1 : 0.58,
            },
          ]}
        >
          <Text style={[styles.searchText, { fontSize: S(18) }]}>
            FIND PLAYERS
          </Text>
        </Pressable>
      </View>
    </GameBackground>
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
    marginBottom: 22,
  },
  backText: { color: "#FFFFFF", fontSize: 32, lineHeight: 34, marginTop: -4 },
  eyebrow: {
    color: palette.gold,
    fontFamily: "Nunito_800ExtraBold",
    letterSpacing: 1.6,
  },
  title: { color: "#FFFFFF", fontFamily: "LilitaOne_400Regular", marginTop: 4 },
  subtitle: { color: "#DCE8FF", lineHeight: 22, marginTop: 8 },
  connection: { flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  connectionText: { color: "#DCE8FF", fontSize: 12, fontWeight: "700" },
  options: { flexDirection: "column" },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 2,
  },
  optionTitle: { color: "#FFFFFF", fontFamily: "LilitaOne_400Regular" },
  optionNote: { color: "#B9CBF5", marginTop: 2 },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  radioFill: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: palette.gold,
  },
  error: { color: "#FFD1D1", fontSize: 13, fontWeight: "700" },
  spacer: { flex: 1 },
  search: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.gold,
    borderWidth: 2,
    borderColor: "#FFF1BD",
  },
  searchText: {
    color: "#2B1A00",
    fontFamily: "LilitaOne_400Regular",
    letterSpacing: 0.5,
  },
});
