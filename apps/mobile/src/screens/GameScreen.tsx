import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { colors, spacing, radii, typography } from "../theme";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const MENU_PATH = "M4 6h16M4 12h16M4 18h16";
const SOUND_PATH = "M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6";
const EMOJI_PATH = "M8 14c1 1.5 2.5 2 4 2s3-.5 4-2M9 9.5h.01M15 9.5h.01";

type PlayerBar = {
  color: string;
  name: string;
  home: string;
};

type Props = { onLeave: () => void; onMatchEnd: (standings: any[]) => void };

export function GameScreen({ onLeave, onMatchEnd }: Props): React.ReactNode {
  const players: PlayerBar[] = [
    { color: "#E53946", name: "Player 2", home: "0/4 home" },
    { color: "#22A858", name: "Player 3", home: "0/4 home" },
    { color: "#2BA3F5", name: "You", home: "0/4 home" },
    { color: "#FFD21F", name: "Player 4", home: "0/4 home" },
  ];

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#2A62D6", "#123C9C", "#0A2159"]}
        start={{ x: 0.25, y: 0.05 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.iconBtn} onPress={onLeave}>
          <Svg
            width={22}
            height={22}
            viewBox="0 0 24 24"
            fill="none"
            stroke="#fff"
            strokeWidth={2.4}
          >
            <Path d={MENU_PATH} />
          </Svg>
        </TouchableOpacity>
        <View style={styles.modeChip}>Classic · 4 players</View>
        <TouchableOpacity style={styles.iconBtn} onPress={() => {}}>
          <Svg
            width={22}
            height={22}
            viewBox="0 0 24 24"
            fill="none"
            stroke="#fff"
            strokeWidth={2}
          >
            <Path d={SOUND_PATH} />
          </Svg>
        </TouchableOpacity>
      </View>

      {/* Player bars - top */}
      <View style={styles.playerRowTop}>
        {players.slice(0, 2).map((p) => (
          <View key={p.name} style={styles.playerBar}>
            <View style={[styles.avatar, { backgroundColor: p.color }]}>
              <Svg width={20} height={24} viewBox="0 0 28 34">
                <Path
                  d="M14 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM8 16h12l4 16H4z"
                  fill="#fff"
                />
              </Svg>
            </View>
            <View style={styles.playerInfo}>
              <Text style={styles.playerName}>{p.name}</Text>
              <Text style={styles.playerHome}>{p.home}</Text>
            </View>
          </View>
        ))}
      </View>

      {/* Board */}
      <View style={styles.boardWrap}>
        <Svg
          viewBox="0 0 15 15"
          width={358}
          height={358}
          style={styles.boardSvg}
        >
          <defs>
            <path
              id="s"
              d="M0-.38L.11-.12.38-.1.17.07.24.34 0 .19-.24.34-.17.07-.38-.1-.11-.12z"
              fill="#F5B82E"
            />
          </defs>
          <rect width="15" height="15" fill="#fff" />
          <g fill="#E53946">
            <rect width="6" height="6" />
            <rect x="1" y="7" width="5" height="1" />
            <rect x="1" y="6" width="1" height="1" />
          </g>
          <g fill="#22A858">
            <rect x="9" width="6" height="6" />
            <rect x="7" y="1" width="1" height="5" />
            <rect x="8" y="1" width="1" height="1" />
          </g>
          <g fill="#FFD21F">
            <rect x="9" y="9" width="6" height="6" />
            <rect x="9" y="7" width="5" height="1" />
            <rect x="13" y="8" width="1" height="1" />
          </g>
          <g fill="#2BA3F5">
            <rect y="9" width="6" height="6" />
            <rect x="7" y="9" width="1" height="5" />
            <rect x="6" y="13" width="1" height="1" />
          </g>
          <g fill="#fff">
            <rect x="1" y="1" width="4" height="4" rx=".3" />
            <rect x="10" y="1" width="4" height="4" rx=".3" />
            <rect x="10" y="10" width="4" height="4" rx=".3" />
            <rect x="1" y="10" width="4" height="4" rx=".3" />
          </g>
          <path
            fill="none"
            stroke="#B8C2DC"
            strokeWidth=".06"
            d="M0 7H6M0 8H6M1 6V9M2 6V9M3 6V9M4 6V9M5 6V9M9 7H15M9 8H15M10 6V9M11 6V9M12 6V9M13 6V9M14 6V9M7 0V6M8 0V6M6 1H9M6 2H9M6 3H9M6 4H9M6 5H9M7 9V15M8 9V15M6 10H9M6 11H9M6 12H9M6 13H9M6 14H9"
          />
          <polygon points="6,6 7.5,7.5 6,9" fill="#E53946" />
          <polygon points="6,6 9,6 7.5,7.5" fill="#22A858" />
          <polygon points="9,6 9,9 7.5,7.5" fill="#FFD21F" />
          <polygon points="6,9 9,9 7.5,7.5" fill="#2BA3F5" />
          <use href="#s" x="2.5" y="8.5" />
          <use href="#s" x="6.5" y="2.5" />
          <use href="#s" x="12.5" y="6.5" />
          <use href="#s" x="8.5" y="12.5" />
          <circle
            cx="2"
            cy="2"
            r=".52"
            fill="#E53946"
            stroke="#fff"
            strokeWidth=".13"
          />
          <circle
            cx="4"
            cy="2"
            r=".52"
            fill="#E53946"
            stroke="#fff"
            strokeWidth=".13"
          />
          <circle
            cx="2"
            cy="4"
            r=".52"
            fill="#E53946"
            stroke="#fff"
            strokeWidth=".13"
          />
          <circle
            cx="1.5"
            cy="6.5"
            r=".52"
            fill="#E53946"
            stroke="#fff"
            strokeWidth=".13"
          />
          <circle
            cx="11"
            cy="2"
            r=".52"
            fill="#22A858"
            stroke="#fff"
            strokeWidth=".13"
          />
          <circle
            cx="13"
            cy="2"
            r=".52"
            fill="#22A858"
            stroke="#fff"
            strokeWidth=".13"
          />
          <circle
            cx="11"
            cy="4"
            r=".52"
            fill="#22A858"
            stroke="#fff"
            strokeWidth=".13"
          />
          <circle
            cx="8.5"
            cy="1.5"
            r=".52"
            fill="#22A858"
            stroke="#fff"
            strokeWidth=".13"
          />
          <circle
            cx="11"
            cy="11"
            r=".52"
            fill="#FFD21F"
            stroke="#fff"
            strokeWidth=".13"
          />
          <circle
            cx="13"
            cy="11"
            r=".52"
            fill="#FFD21F"
            stroke="#fff"
            strokeWidth=".13"
          />
          <circle
            cx="11"
            cy="13"
            r=".52"
            fill="#FFD21F"
            stroke="#fff"
            strokeWidth=".13"
          />
          <circle
            cx="13.5"
            cy="8.5"
            r=".52"
            fill="#FFD21F"
            stroke="#fff"
            strokeWidth=".13"
          />
          <circle
            cx="2"
            cy="11"
            r=".52"
            fill="#2BA3F5"
            stroke="#fff"
            strokeWidth=".13"
          />
          <circle
            cx="4"
            cy="11"
            r=".52"
            fill="#2BA3F5"
            stroke="#fff"
            strokeWidth=".13"
          />
          <circle
            cx="2"
            cy="13"
            r=".52"
            fill="#2BA3F5"
            stroke="#fff"
            strokeWidth=".13"
          />
          <circle
            cx="6.5"
            cy="11.5"
            r=".52"
            fill="#2BA3F5"
            stroke="#fff"
            strokeWidth=".13"
          />
          <circle
            cx="6.5"
            cy="11.5"
            r=".9"
            fill="none"
            stroke="#FFD34D"
            strokeWidth=".15"
          />
        </Svg>
      </View>

      {/* Player bars - bottom */}
      <View style={styles.playerRowBottom}>
        {players.slice(2).map((p) => (
          <View key={p.name} style={styles.playerBar}>
            <View style={[styles.avatar, { backgroundColor: p.color }]}>
              <Svg width={20} height={24} viewBox="0 0 28 34">
                <Path
                  d="M14 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM8 16h12l4 16H4z"
                  fill="#fff"
                />
              </Svg>
            </View>
            <View style={styles.playerInfo}>
              <Text style={styles.playerName}>{p.name}</Text>
              <Text style={styles.playerHome}>{p.home}</Text>
            </View>
          </View>
        ))}
      </View>

      {/* Turn indicator */}
      <Text style={styles.turnIndicator}>
        Your turn. Tap a glowing token to move.
      </Text>

      {/* Dice */}
      <View style={styles.diceWrap}>
        <Svg width={64} height={64} viewBox="0 0 64 64">
          <rect width="64" height="64" rx="12" fill="#fff" />
          <g fill="#173F9E">
            <circle cx="18" cy="18" r="6" />
            <circle cx="46" cy="18" r="6" />
            <circle cx="18" cy="46" r="6" />
            <circle cx="46" cy="46" r="6" />
          </g>
        </Svg>
      </View>

      <Text style={styles.rollInfo}>Rolled 4 · 22s left</Text>

      {/* Emoji button */}
      <TouchableOpacity style={styles.emojiBtn} onPress={() => {}}>
        <Svg
          width={26}
          height={26}
          viewBox="0 0 24 24"
          fill="none"
          stroke="#fff"
          strokeWidth={2}
        >
          <Circle cx="12" cy="12" r="9" />
          <Path d={EMOJI_PATH} />
        </Svg>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    position: "absolute",
    top: 16,
    left: 16,
    right: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#0A1F57",
    borderWidth: 2,
    borderColor: "#F5B82E",
    alignItems: "center",
    justifyContent: "center",
  },
  modeChip: {
    borderRadius: 14,
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: "#0A1F57",
    borderWidth: 3,
    borderColor: "#4F7BE0",
  },
  playerRowTop: {
    position: "absolute",
    top: 76,
    left: 16,
    right: 16,
    flexDirection: "row",
    gap: 12,
  },
  playerBar: {
    flex: 1,
    height: 54,
    borderRadius: 14,
    backgroundColor: "#0A1F57",
    borderWidth: 3,
    borderColor: "#4F7BE0",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 8,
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
  playerInfo: {
    flex: 1,
    minWidth: 0,
  },
  playerName: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 16,
    lineHeight: 18,
    color: "#fff",
  },
  playerHome: {
    fontSize: 12,
    fontWeight: "800",
    color: "#DCE8FF",
  },
  boardWrap: {
    position: "absolute",
    top: 144,
    left: 16,
    borderRadius: 12,
    overflow: "hidden",
    lineHeight: 0,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
  },
  boardSvg: {
    width: 358,
    height: 358,
    borderRadius: 8,
  },
  playerRowBottom: {
    position: "absolute",
    top: 520,
    left: 16,
    right: 16,
    flexDirection: "row",
    gap: 12,
  },
  turnIndicator: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 596,
    textAlign: "center",
    fontSize: 16,
    fontWeight: "800",
    color: "#fff",
  },
  diceWrap: {
    position: "absolute",
    left: 147,
    top: 636,
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 5,
    borderColor: "#F5B82E",
    backgroundColor: "#0A1F57",
    alignItems: "center",
    justifyContent: "center",
  },
  rollInfo: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 742,
    textAlign: "center",
    fontSize: 13,
    fontWeight: "800",
    color: "#DCE8FF",
  },
  emojiBtn: {
    position: "absolute",
    left: 24,
    bottom: 56,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#0A1F57",
    borderWidth: 2,
    borderColor: "#F5B82E",
    alignItems: "center",
    justifyContent: "center",
  },
});
