/**
 * LudoBoard — classic 4-player Ludo board (15x15 grid) for React Native.
 * Renders track cells, home bases, and tokens positioned by progress.
 * progress: -1 = base, 0..trackLength-1 = track, >=trackLength = home/finished.
 */
import React from "react";
import { View, Text, StyleSheet } from "react-native";

const SIZE = 15;
const CELL = 22;

// Classic 4-player Ludo track (52 cells), 4 arms of 13, going clockwise.
// Arms are offset so they don't overlap.
const TRACK_PATH: [number, number][] = [];
// Arm 0: top, col 6, rows 0..12
for (let r = 0; r < 13; r++) TRACK_PATH.push([r, 6]);
// Arm 1: right, row 6, cols 14..2
for (let c = 14; c >= 2; c--) TRACK_PATH.push([6, c]);
// Arm 2: bottom, col 8, rows 14..2
for (let r = 14; r >= 2; r--) TRACK_PATH.push([r, 8]);
// Arm 3: left, row 8, cols 0..12
for (let c = 0; c <= 12; c++) TRACK_PATH.push([8, c]);

// Home base regions (6x6 corners) by player seat.
const HOME_BASES: { seat: number; r0: number; c0: number; color: string }[] = [
  { seat: 0, r0: 0, c0: 0, color: "#ed1b24" }, // red top-left
  { seat: 1, r0: 0, c0: 9, color: "#019b46" }, // green top-right
  { seat: 2, r0: 9, c0: 9, color: "#fbdf1a" }, // yellow bottom-right
  { seat: 3, r0: 9, c0: 0, color: "#06a0ff" }, // blue bottom-left
];

const PLAYER_COLORS = ["#ed1b24", "#019b46", "#fbdf1a", "#06a0ff"];

type Token = { id: number; progress: number };
type Player = { seat: number; id: string; tokens: Token[]; forfeited: boolean };

type Props = {
  rulesetId: string;
  trackLength: number;
  totalDistance: number;
  players: Player[];
  myUid: string | null;
};

export function LudoBoard({
  rulesetId,
  trackLength,
  totalDistance,
  players,
  myUid,
}: Props): React.JSX.Element {
  // Build cell map: track index -> [r,c]
  const trackMap = new Map<number, [number, number]>();
  for (let i = 0; i < trackLength && i < TRACK_PATH.length; i++) {
    trackMap.set(i, TRACK_PATH[i]);
  }

  // Tokens by cell
  const tokensAt = new Map<string, { seat: number; tokenId: number }[]>();
  const baseTokens: { seat: number; tokenId: number; idx: number }[] = [];
  const homeTokens: { seat: number; tokenId: number }[] = [];

  players.forEach((p) => {
    p.tokens.forEach((t) => {
      if (t.progress < 0) {
        baseTokens.push({
          seat: p.seat,
          tokenId: t.id,
          idx: baseTokens.length,
        });
      } else if (t.progress >= totalDistance) {
        homeTokens.push({ seat: p.seat, tokenId: t.id });
      } else if (t.progress < trackLength) {
        const cell = trackMap.get(t.progress);
        if (cell) {
          const key = `${cell[0]},${cell[1]}`;
          if (!tokensAt.has(key)) tokensAt.set(key, []);
          tokensAt.get(key)!.push({ seat: p.seat, tokenId: t.id });
        }
      } else {
        // home column (trackLength..totalDistance-1): place near center
        homeTokens.push({ seat: p.seat, tokenId: t.id });
      }
    });
  });

  // Render 15x15 grid
  const rows = [];
  for (let r = 0; r < SIZE; r++) {
    const cells = [];
    for (let c = 0; c < SIZE; c++) {
      // Determine home base
      const hb = HOME_BASES.find(
        (h) => r >= h.r0 && r < h.r0 + 6 && c >= h.c0 && c < h.c0 + 6,
      );
      const isTrack = TRACK_PATH.some(([rr, cc]) => rr === r && cc === c);
      const trackIdx = TRACK_PATH.findIndex(([rr, cc]) => rr === r && cc === c);
      const inTrack = trackIdx >= 0 && trackIdx < trackLength;

      let bg = "#f5f5f5";
      if (hb) bg = hb.color + "33"; // light tint
      if (isTrack) bg = "#ffffff";

      const key = `${r},${c}`;
      const toks = tokensAt.get(key) ?? [];

      cells.push(
        <View key={key} style={[styles.cell, { backgroundColor: bg }]}>
          {isTrack && trackIdx >= 0 && (
            <Text style={styles.cellNum}>{trackIdx % 10}</Text>
          )}
          {toks.length > 0 && (
            <View style={styles.tokenStack}>
              {toks.map((t, i) => (
                <View
                  key={i}
                  style={[
                    styles.tokenDot,
                    { backgroundColor: PLAYER_COLORS[t.seat % 4] },
                  ]}
                >
                  <Text style={styles.tokenDotText}>{t.tokenId}</Text>
                </View>
              ))}
            </View>
          )}
        </View>,
      );
    }
    rows.push(
      <View key={r} style={styles.row}>
        {cells}
      </View>,
    );
  }

  return (
    <View style={styles.board}>
      {rows}
      {/* Home bases overlay: colored corner squares */}
      {HOME_BASES.map((hb) => (
        <View
          key={hb.seat}
          style={[
            styles.homeBase,
            {
              top: hb.r0 * CELL,
              left: hb.c0 * CELL,
              backgroundColor: hb.color,
            },
          ]}
        >
          <Text style={styles.homeBaseText}>P{hb.seat + 1}</Text>
          {/* base tokens */}
          <View style={styles.baseTokens}>
            {baseTokens
              .filter((bt) => bt.seat === hb.seat)
              .map((bt, i) => (
                <View
                  key={i}
                  style={[
                    styles.tokenDot,
                    { backgroundColor: PLAYER_COLORS[bt.seat % 4] },
                  ]}
                >
                  <Text style={styles.tokenDotText}>{bt.tokenId}</Text>
                </View>
              ))}
          </View>
        </View>
      ))}
      {/* Center home area */}
      <View style={styles.center}>
        <Text style={styles.centerText}>HOME</Text>
        <View style={styles.baseTokens}>
          {homeTokens.map((ht, i) => (
            <View
              key={i}
              style={[
                styles.tokenDot,
                { backgroundColor: PLAYER_COLORS[ht.seat % 4] },
              ]}
            >
              <Text style={styles.tokenDotText}>{ht.tokenId}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    width: SIZE * CELL,
    height: SIZE * CELL,
    position: "relative",
    borderWidth: 2,
    borderColor: "#333",
    backgroundColor: "#f5f5f5",
  },
  row: { flexDirection: "row" },
  cell: {
    width: CELL,
    height: CELL,
    borderWidth: 0.5,
    borderColor: "#ccc",
    alignItems: "center",
    justifyContent: "center",
  },
  cellNum: { fontSize: 8, color: "#999" },
  tokenStack: {
    position: "absolute",
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
  },
  tokenDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
    margin: 1,
    borderWidth: 1,
    borderColor: "#000",
  },
  tokenDotText: { fontSize: 8, color: "#fff", fontWeight: "bold" },
  homeBase: {
    position: "absolute",
    width: 6 * CELL,
    height: 6 * CELL,
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.85,
    borderRadius: 4,
  },
  homeBaseText: { fontSize: 16, fontWeight: "bold", color: "#fff" },
  baseTokens: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    marginTop: 4,
    gap: 2,
  },
  center: {
    position: "absolute",
    top: 6 * CELL,
    left: 6 * CELL,
    width: 3 * CELL,
    height: 3 * CELL,
    backgroundColor: "#ddd",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
  },
  centerText: { fontSize: 10, fontWeight: "bold", color: "#333" },
});
