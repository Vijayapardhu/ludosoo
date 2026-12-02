import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Platform,
  Clipboard,
  TextInput,
  Dimensions,
  Animated,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Ellipse, Path, Rect } from "react-native-svg";
import { useAuth } from "../auth/AuthContext";
import { GameSession } from "../ws/GameSession";
import { Toast } from "../components/ui/Toast";
import { DevPanel } from "../components/DevPanel";
import { GameBackground } from "../components/GameBackground";
import { AVATAR_COLORS, palette, useDesignScale } from "../theme";

const PAWN_PATH = "M14 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM8 16h12l4 16H4z";
const HEART_PATH =
  "M12 21s-8-5-9.5-10A5 5 0 0 1 12 7a5 5 0 0 1 9.5 4C20 16 12 21 12 21z";
const SHIELD_PATH = "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z";
const SHIELD_CHECK = "M8.5 12l2.5 2.5L16 9.5";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

type ModeKey = "online" | "team" | "computer" | "pass";

type Mode = { key: ModeKey; label: string; desc: string };

const ONLINE_MODES: ReadonlyArray<Mode> = [
  { key: "online", label: "ONLINE", desc: "2 · 4 · 5 · 6 players" },
  { key: "team", label: "TEAM UP", desc: "Coming soon" },
];

const OFFLINE_MODES: ReadonlyArray<Mode> = [
  { key: "computer", label: "COMPUTER", desc: "Vs bots · 2-6 players" },
  { key: "pass", label: "PASS N PLAY", desc: "One device · 2-6 players" },
];

function ModeIcon({ mode, size }: { mode: ModeKey; size: number }) {
  const stroke = "#fff";
  if (mode === "online") {
    return (
      <Svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={stroke}
        strokeWidth={1.8}
      >
        <Circle cx="12" cy="12" r="9" />
        <Ellipse cx="12" cy="12" rx="4" ry="9" />
        <Path d="M3 12h18" />
      </Svg>
    );
  }
  if (mode === "team") {
    return (
      <Svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={stroke}
        strokeWidth={1.8}
      >
        <Circle cx="8" cy="8" r="3" />
        <Circle cx="16" cy="8" r="3" />
        <Path d="M2 20c0-4 3-6 6-6s6 2 6 6M12 20c0-4 3-6 6-6s4 2 4 6" />
      </Svg>
    );
  }
  if (mode === "computer") {
    return (
      <Svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={stroke}
        strokeWidth={1.8}
      >
        <Rect x="3" y="4" width="18" height="12" rx="2" />
        <Path d="M8 20h8M12 16v4" />
      </Svg>
    );
  }
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={stroke}
      strokeWidth={1.8}
    >
      <Rect x="2" y="6" width="8" height="13" rx="2" />
      <Rect x="14" y="6" width="8" height="13" rx="2" />
      <Path d="M10 11h4M12 9l2 2-2 2" />
    </Svg>
  );
}

type Props = {
  onQuickMatch?: () => void;
  onCreateRoom?: (rulesetId: string, playerCount: number) => void;
  onJoinRoom?: (roomId: string) => void;
  onProfile?: () => void;
  onSettings?: () => void;
  onNotifications?: () => void;
  unreadNotifications?: number;
  onFriends?: () => void;
  onPassNPlay?: (
    mode: "quick" | "teamup",
    players: number,
    step?: "lobby" | "setup",
  ) => void;
  displayName?: string;
  avatarIndex?: number;
};

export function HomeScreen({
  onQuickMatch,
  onCreateRoom,
  onJoinRoom,
  onProfile,
  onSettings,
  onNotifications,
  unreadNotifications = 0,
  onFriends,
  onPassNPlay,
  displayName,
  avatarIndex = 0,
}: Props): React.ReactNode {
  const { user } = useAuth();
  const { s, artW } = useDesignScale();
  const [toast, setToast] = useState<{
    message: string;
    kind: "info" | "success" | "error" | "warn";
  } | null>(null);
  const [showJoinCreateSheet, setShowJoinCreateSheet] = useState(false);
  const [showPassSheet, setShowPassSheet] = useState(false);
  const [passMode, setPassMode] = useState<"quick" | "teamup">("quick");
  const [passPlayers, setPassPlayers] = useState(4);
  const sheetAnim = useRef(new Animated.Value(400)).current;

  useEffect(() => {
    if (showJoinCreateSheet || showPassSheet) {
      sheetAnim.setValue(400);
      Animated.spring(sheetAnim, {
        toValue: 0,
        useNativeDriver: true,
        friction: 9,
        tension: 65,
      }).start();
    }
  }, [showJoinCreateSheet, showPassSheet, sheetAnim]);
  const [code, setCode] = useState("");
  const digits = code.split("").slice(0, 6);
  const [activeTab, setActiveTab] = useState("join" as "join" | "create");
  const [playerCount, setPlayerCount] = useState(4);
  const [teamUp, setTeamUp] = useState(false);

  const showToast = (
    message: string,
    kind: "info" | "success" | "error" | "warn" = "info",
  ) => {
    setToast({ message, kind });
    setTimeout(() => setToast(null), 2600);
  };

  const S = (n: number) => n * s;
  const name = (displayName ?? user?.displayName ?? "").trim();
  const initial = name ? name.charAt(0).toUpperCase() : "P";
  const avatarColor =
    AVATAR_COLORS[avatarIndex % AVATAR_COLORS.length] ?? AVATAR_COLORS[0];

  const handleJoinPaste = async () => {
    try {
      const clipboardContent = await Clipboard.getString();
      const digitsOnly = clipboardContent.replace(/\D/g, "").slice(0, 6);
      if (digitsOnly.length === 6) {
        setCode(digitsOnly);
        void onJoinRoom?.(digitsOnly);
      } else {
        setCode(digitsOnly);
      }
    } catch {
      showToast("Clipboard empty or not readable", "warn");
    }
  };

  const onJoin = () => {
    if (code.length === 6) {
      void onJoinRoom?.(code);
      setShowJoinCreateSheet(false);
    }
  };

  const onCreate = () => {
    if (teamUp) {
      showToast("Team rooms are not available yet", "info");
      return;
    }
    const rulesetId =
      playerCount <= 4
        ? "classic-v1"
        : playerCount === 5
          ? "extended-5p-on-6p"
          : "extended-6p-v1";
    void onCreateRoom?.(rulesetId, playerCount);
    setShowJoinCreateSheet(false);
  };

  const onLocked = (label: string) =>
    showToast(`${label} is coming soon`, "info");

  const tabBarHeight = S(84);

  return (
    <GameBackground>
      {toast && (
        <Toast
          message={toast.message}
          kind={toast.kind}
          visible
          onHide={() => setToast(null)}
        />
      )}

      {/* Join/Create Sheet */}
      {showJoinCreateSheet && (
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 999,
          }}
        >
          <TouchableOpacity
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0,0,0,0.55)",
            }}
            activeOpacity={1}
            onPress={() => setShowJoinCreateSheet(false)}
          />
          <Animated.View
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              transform: [{ translateY: sheetAnim }],
            }}
          >
            <View
              style={{
                backgroundColor: "#1D52C9",
                borderTopWidth: S(3),
                borderTopColor: palette.gold,
                borderTopLeftRadius: S(28),
                borderTopRightRadius: S(28),
                paddingTop: S(44),
                paddingHorizontal: S(16),
                paddingBottom: S(30),
                shadowColor: "#000",
                shadowOffset: { width: 0, height: -8 },
                shadowOpacity: 0.45,
                shadowRadius: 24,
              }}
            >
              <View
                style={{
                  width: S(44),
                  height: S(5),
                  borderRadius: S(3),
                  backgroundColor: "#7FA4F5",
                  alignSelf: "center",
                  marginBottom: S(16),
                }}
              />
              <View
                style={{
                  position: "absolute",
                  top: -S(19),
                  left: S(SCREEN_WIDTH / 2),
                  transform: [{ translateX: -SCREEN_WIDTH / 2 }],
                  backgroundColor: "#D7263D",
                  paddingHorizontal: S(32),
                  paddingVertical: S(5),
                  borderRadius: S(6),
                }}
              >
                <Text
                  style={{
                    fontFamily: "LilitaOne_400Regular",
                    fontSize: S(22),
                    color: "#fff",
                    letterSpacing: S(1),
                  }}
                >
                  FRIENDS
                </Text>
              </View>
              {/* Segment control */}
              <View
                style={{
                  flexDirection: "row",
                  backgroundColor: "#0A1F57",
                  borderRadius: S(14),
                  padding: S(4),
                  gap: S(4),
                  marginBottom: S(14),
                }}
              >
                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={() => setActiveTab("create")}
                  style={{
                    flex: 1,
                    height: S(40),
                    borderRadius: S(10),
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor:
                      activeTab === "create" ? "#F5B82E" : undefined,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: "LilitaOne_400Regular",
                      fontSize: S(18),
                      color: activeTab === "create" ? "#2B1A00" : "#B9CBF5",
                    }}
                  >
                    Create Room
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={() => setActiveTab("join")}
                  style={{
                    flex: 1,
                    height: S(40),
                    borderRadius: S(10),
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor:
                      activeTab === "join" ? "#F5B82E" : undefined,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: "LilitaOne_400Regular",
                      fontSize: S(18),
                      color: activeTab === "join" ? "#2B1A00" : "#B9CBF5",
                    }}
                  >
                    Join Room
                  </Text>
                </TouchableOpacity>
              </View>

              {/* JOIN TAB */}
              {activeTab === "join" && (
                <View>
                  <Text
                    style={{
                      fontSize: S(13),
                      fontWeight: "800",
                      color: "#DCE8FF",
                      marginBottom: S(6),
                    }}
                  >
                    Room code
                  </Text>
                  <View
                    style={{
                      flexDirection: "row",
                      gap: S(8),
                      justifyContent: "space-between",
                      marginBottom: S(10),
                    }}
                  >
                    {[0, 1, 2, 3, 4, 5].map((i) => (
                      <View
                        key={i}
                        style={{
                          width: S(46),
                          height: S(58),
                          borderRadius: S(12),
                          borderWidth: S(3),
                          borderColor:
                            i < digits.length ? palette.gold : "#7FA4F5",
                          backgroundColor: "#F4F7FF",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {i < digits.length && (
                          <Text
                            style={{
                              fontFamily: "LilitaOne_400Regular",
                              fontSize: S(20),
                              color: "#2B1A00",
                            }}
                          >
                            {digits[i]}
                          </Text>
                        )}
                      </View>
                    ))}
                  </View>
                  <Text
                    style={{
                      fontSize: S(12),
                      fontWeight: "800",
                      color: "#DCE8FF",
                      marginBottom: S(14),
                    }}
                  >
                    Enter the 6-digit code from your friend, or paste it.
                  </Text>
                  <View style={{ marginTop: S(14) }}>
                    <TouchableOpacity
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        height: S(48),
                        borderRadius: S(12),
                        backgroundColor: "#173F9E",
                        borderWidth: S(2),
                        borderColor: "#7FA4F5",
                        justifyContent: "center",
                        paddingHorizontal: S(10),
                        shadowColor: "#000",
                        shadowOffset: { width: 0, height: S(3) },
                        shadowOpacity: 1,
                        shadowRadius: 0,
                      }}
                      onPress={handleJoinPaste}
                    >
                      <Text
                        style={{
                          fontFamily: "LilitaOne_400Regular",
                          fontSize: S(17),
                          color: "#fff",
                        }}
                      >
                        Paste Code
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <TouchableOpacity
                    style={{
                      width: "100%",
                      height: S(56),
                      marginTop: S(18),
                      borderRadius: S(14),
                      backgroundColor: "#E59A0B",
                      borderWidth: S(3),
                      borderColor: "#fff3c4",
                      alignItems: "center",
                      justifyContent: "center",
                      shadowColor: "#000",
                      shadowOffset: { width: 0, height: S(4) },
                      shadowOpacity: 1,
                      shadowRadius: 0,
                    }}
                    onPress={onJoin}
                  >
                    <Text
                      style={{
                        fontFamily: "LilitaOne_400Regular",
                        fontSize: S(24),
                        letterSpacing: S(0.5),
                        color: "#2B1A00",
                      }}
                    >
                      JOIN
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* CREATE TAB */}
              {activeTab === "create" && (
                <View>
                  <Text
                    style={{
                      fontSize: S(13),
                      fontWeight: "800",
                      color: "#DCE8FF",
                      marginBottom: S(6),
                    }}
                  >
                    Board
                  </Text>
                  <View
                    style={{
                      flexDirection: "row",
                      gap: S(6),
                      marginBottom: S(12),
                    }}
                  >
                    {/* 2p/3p/4p share one classic board; 5p/6p use extended boards. Team Up needs 4p or 6p. */}
                    {(teamUp ? [4, 6] : [2, 3, 4, 5, 6]).map((n) => {
                      const selected = playerCount === n;
                      return (
                        <TouchableOpacity
                          key={n}
                          activeOpacity={0.9}
                          style={{
                            flex: 1,
                            height: S(48),
                            borderRadius: S(12),
                            borderWidth: S(2),
                            borderColor: selected ? palette.gold : "#7FA4F5",
                            backgroundColor: selected ? "#F5B82E" : "#173F9E",
                            alignItems: "center",
                            justifyContent: "center",
                            marginLeft: n === 5 ? S(4) : 0,
                          }}
                          onPress={() => setPlayerCount(n)}
                        >
                          <Text
                            style={{
                              fontFamily: "LilitaOne_400Regular",
                              fontSize: S(14),
                              color: selected ? "#fff" : "#B9CBF5",
                            }}
                          >
                            {n}p
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  <View style={{ marginBottom: S(12) }}>
                    <TouchableOpacity
                      activeOpacity={0.9}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: S(12),
                        paddingVertical: S(12),
                        paddingHorizontal: S(12),
                        borderRadius: S(14),
                        borderWidth: S(2),
                        borderColor: teamUp ? palette.gold : "#7FA4F5",
                        backgroundColor: teamUp ? "#F5B82E" : "#173F9E",
                        shadowColor: "#000",
                        shadowOffset: { width: 0, height: S(3) },
                        shadowOpacity: 1,
                        shadowRadius: 0,
                      }}
                      onPress={() => {
                        const next = !teamUp;
                        setTeamUp(next);
                        if (next && playerCount !== 4 && playerCount !== 6)
                          setPlayerCount(4);
                      }}
                    >
                      {/* Icon badge */}
                      <View
                        style={{
                          width: S(44),
                          height: S(44),
                          borderRadius: S(12),
                          alignItems: "center",
                          justifyContent: "center",
                          backgroundColor: teamUp ? "#2B1A00" : "#0A1F57",
                          borderWidth: S(2),
                          borderColor: teamUp ? "#fff3c4" : "#7FA4F5",
                        }}
                      >
                        <Svg
                          width={S(24)}
                          height={S(24)}
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke={teamUp ? palette.gold : "#7FA4F5"}
                          strokeWidth={2}
                        >
                          <Circle cx="9" cy="8" r="3" />
                          <Circle cx="17" cy="9" r="2.5" />
                          <Path d="M3 20c0-4 3-6 6-6s6 2 6 6M15 14c3 0 6 1 6 5" />
                        </Svg>
                      </View>
                      {/* Label */}
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{
                            fontFamily: "LilitaOne_400Regular",
                            fontSize: S(16),
                            color: teamUp ? "#2B1A00" : "#fff",
                          }}
                        >
                          Team Up
                        </Text>
                        <Text
                          style={{
                            fontSize: S(11),
                            fontWeight: "700",
                            color: teamUp ? "#2B1A00" : "#B9CBF5",
                            marginTop: S(2),
                          }}
                        >
                          {teamUp ? "Play in teams" : "Free-for-all"}
                        </Text>
                      </View>
                      {/* Toggle switch */}
                      <View
                        style={{
                          width: S(52),
                          height: S(30),
                          borderRadius: S(15),
                          backgroundColor: teamUp ? "#2B1A00" : "#0A1F57",
                          borderWidth: S(2),
                          borderColor: teamUp ? "#fff3c4" : "#7FA4F5",
                          padding: S(2),
                          justifyContent: "center",
                        }}
                      >
                        <View
                          style={{
                            width: S(22),
                            height: S(22),
                            borderRadius: S(11),
                            backgroundColor: teamUp ? palette.gold : "#B9CBF5",
                            alignSelf: teamUp ? "flex-end" : "flex-start",
                          }}
                        />
                      </View>
                    </TouchableOpacity>
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.9}
                    style={{
                      width: "100%",
                      height: S(56),
                      borderRadius: S(14),
                      backgroundColor: "#E59A0B",
                      borderWidth: S(3),
                      borderColor: "#fff3c4",
                      alignItems: "center",
                      justifyContent: "center",
                      shadowColor: "#000",
                      shadowOffset: { width: 0, height: S(4) },
                      shadowOpacity: 1,
                      shadowRadius: 0,
                    }}
                    onPress={onCreate}
                  >
                    <Text
                      style={{
                        fontFamily: "LilitaOne_400Regular",
                        fontSize: S(24),
                        letterSpacing: S(0.5),
                        color: "#2B1A00",
                      }}
                    >
                      CREATE
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </Animated.View>
        </View>
      )}

      {/* Pass N Play Sheet */}
      {showPassSheet && (
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 999,
          }}
        >
          <TouchableOpacity
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0,0,0,0.55)",
            }}
            activeOpacity={1}
            onPress={() => setShowPassSheet(false)}
          />
          <Animated.View
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              transform: [{ translateY: sheetAnim }],
            }}
          >
            <View
              style={{
                backgroundColor: "#1D52C9",
                borderTopWidth: S(3),
                borderTopColor: palette.gold,
                borderTopLeftRadius: S(28),
                borderTopRightRadius: S(28),
                paddingTop: S(44),
                paddingHorizontal: S(16),
                paddingBottom: S(30),
                shadowColor: "#000",
                shadowOffset: { width: 0, height: -8 },
                shadowOpacity: 0.45,
                shadowRadius: 24,
              }}
            >
              <View
                style={{
                  width: S(44),
                  height: S(5),
                  borderRadius: S(3),
                  backgroundColor: "#7FA4F5",
                  alignSelf: "center",
                  marginBottom: S(16),
                }}
              />
              <View
                style={{
                  position: "absolute",
                  top: -S(19),
                  left: S(SCREEN_WIDTH / 2),
                  transform: [{ translateX: -SCREEN_WIDTH / 2 }],
                  backgroundColor: "#D7263D",
                  paddingHorizontal: S(32),
                  paddingVertical: S(5),
                  borderRadius: S(6),
                }}
              >
                <Text
                  style={{
                    fontFamily: "LilitaOne_400Regular",
                    fontSize: S(22),
                    color: "#fff",
                    letterSpacing: S(1),
                  }}
                >
                  PASS N PLAY
                </Text>
              </View>

              <Text
                style={{
                  fontSize: S(13),
                  fontWeight: "800",
                  color: "#DCE8FF",
                  marginBottom: S(6),
                }}
              >
                Mode
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  backgroundColor: "#0A1F57",
                  borderRadius: S(14),
                  padding: S(4),
                  gap: S(4),
                  marginBottom: S(14),
                }}
              >
                {(
                  [
                    { key: "quick", label: "Quick" },
                    { key: "teamup", label: "Team Up" },
                  ] as const
                ).map((m) => (
                  <TouchableOpacity
                    key={m.key}
                    activeOpacity={0.9}
                    onPress={() => {
                      setPassMode(m.key);
                      if (
                        m.key === "teamup" &&
                        passPlayers !== 4 &&
                        passPlayers !== 6
                      )
                        setPassPlayers(4);
                    }}
                    style={{
                      flex: 1,
                      height: S(40),
                      borderRadius: S(10),
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor:
                        passMode === m.key ? "#F5B82E" : undefined,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: "LilitaOne_400Regular",
                        fontSize: S(18),
                        color: passMode === m.key ? "#2B1A00" : "#B9CBF5",
                      }}
                    >
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text
                style={{
                  fontSize: S(13),
                  fontWeight: "800",
                  color: "#DCE8FF",
                  marginBottom: S(6),
                }}
              >
                Players
              </Text>
              <View style={{ flexDirection: "row", gap: S(8) }}>
                {[2, 3, 4, 5, 6].map((n) => {
                  const disabled = passMode === "teamup" && n !== 4 && n !== 6;
                  const selected = passPlayers === n;
                  return (
                    <TouchableOpacity
                      key={n}
                      disabled={disabled}
                      activeOpacity={0.9}
                      onPress={() => setPassPlayers(n)}
                      style={{
                        flex: 1,
                        height: S(48),
                        borderRadius: S(12),
                        backgroundColor: selected ? "#E59A0B" : "#173F9E",
                        borderWidth: S(2),
                        borderColor: selected ? "#fff3c4" : "#7FA4F5",
                        alignItems: "center",
                        justifyContent: "center",
                        opacity: disabled ? 0.35 : 1,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: "LilitaOne_400Regular",
                          fontSize: S(20),
                          color: selected ? "#2B1A00" : "#fff",
                        }}
                      >
                        {n}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text
                style={{
                  fontSize: S(12),
                  fontWeight: "800",
                  color: "#DCE8FF",
                  marginTop: S(12),
                }}
              >
                {passMode === "quick"
                  ? "Quick: first token home wins."
                  : "Team Up: 4 or 6 players, partners alternate seats."}
              </Text>

              <TouchableOpacity
                style={{
                  width: "100%",
                  height: S(56),
                  marginTop: S(18),
                  borderRadius: S(14),
                  backgroundColor: "#E59A0B",
                  borderWidth: S(3),
                  borderColor: "#fff3c4",
                  alignItems: "center",
                  justifyContent: "center",
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: S(4) },
                  shadowOpacity: 1,
                  shadowRadius: 0,
                }}
                onPress={() => {
                  setShowPassSheet(false);
                  void onPassNPlay?.(passMode, passPlayers, "lobby");
                }}
              >
                <Text
                  style={{
                    fontFamily: "LilitaOne_400Regular",
                    fontSize: S(24),
                    letterSpacing: S(0.5),
                    color: "#2B1A00",
                  }}
                >
                  CONTINUE
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{ alignSelf: "center", marginTop: S(14), padding: S(6) }}
                onPress={() => {
                  setShowPassSheet(false);
                  void onPassNPlay?.(passMode, passPlayers, "setup");
                }}
              >
                <Text
                  style={{
                    fontSize: S(13),
                    fontWeight: "800",
                    color: "#B9CBF5",
                  }}
                >
                  Resume saved game
                </Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      )}

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          width: artW,
          alignSelf: "center",
          paddingBottom: tabBarHeight + S(8),
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Top bar */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: S(10),
            paddingTop: S(18),
            paddingHorizontal: S(16),
          }}
        >
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onProfile}
            style={{
              width: S(52),
              height: S(52),
              borderRadius: S(26),
              borderWidth: S(3),
              borderColor: palette.gold,
              backgroundColor: avatarColor,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text
              style={{
                fontFamily: "LilitaOne_400Regular",
                fontSize: S(24),
                color: "#fff",
              }}
            >
              {initial}
            </Text>
          </TouchableOpacity>

          <View style={{ flex: 1 }} />

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onNotifications}
            accessibilityLabel={
              unreadNotifications > 0
                ? `Notifications, ${unreadNotifications} unread`
                : "Notifications"
            }
            style={{
              width: S(44),
              height: S(44),
              borderRadius: S(22),
              backgroundColor: palette.blueDeep,
              borderWidth: S(2),
              borderColor: palette.gold,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Svg
              width={S(22)}
              height={S(22)}
              viewBox="0 0 24 24"
              fill="none"
              stroke="#fff"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <Path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6zM10 19a2 2 0 0 0 4 0" />
            </Svg>
            {unreadNotifications > 0 ? (
              <View
                style={{
                  position: "absolute",
                  top: S(-3),
                  right: S(-3),
                  minWidth: S(18),
                  height: S(18),
                  borderRadius: S(9),
                  paddingHorizontal: S(4),
                  backgroundColor: palette.danger,
                  borderWidth: S(1.5),
                  borderColor: "#FF9AA5",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    fontFamily: "Nunito_800ExtraBold",
                    fontSize: S(10),
                    color: "#FFFFFF",
                  }}
                >
                  {unreadNotifications > 9 ? "9+" : unreadNotifications}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onSettings}
            style={{
              width: S(44),
              height: S(44),
              borderRadius: S(22),
              backgroundColor: palette.blueDeep,
              borderWidth: S(2),
              borderColor: palette.gold,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Svg
              width={S(22)}
              height={S(22)}
              viewBox="0 0 24 24"
              fill="none"
              stroke="#fff"
              strokeWidth={1.9}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <Path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
              <Circle cx="12" cy="12" r="3" />
            </Svg>
          </TouchableOpacity>
        </View>

        {/* Logo */}
        <View style={{ alignItems: "center", marginTop: S(14) }}>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "center",
              gap: S(8),
              height: S(38),
            }}
          >
            {[palette.red, palette.green, palette.yellow, palette.sky].map(
              (color) => (
                <Svg
                  key={color}
                  width={S(30)}
                  height={S(38)}
                  viewBox="0 0 28 34"
                >
                  <Path
                    d={PAWN_PATH}
                    fill={color}
                    stroke="#fff"
                    strokeWidth={2}
                  />
                </Svg>
              ),
            )}
          </View>
          <Text
            style={{
              fontFamily: "LilitaOne_400Regular",
              fontSize: S(56),
              lineHeight: S(60),
              letterSpacing: S(0.5),
              color: palette.goldBright,
              textShadowColor: palette.goldShadow,
              textShadowOffset: { width: 0, height: S(4) },
              textShadowRadius: 0,
            }}
          >
            LUDOSOO
          </Text>
          <Text
            style={{
              fontFamily: "Nunito_800ExtraBold",
              fontSize: S(14),
              color: palette.textSecondary,
              marginTop: S(2),
            }}
          >
            Fair dice. Real strategy.
          </Text>
        </View>

        {/* Play with friends */}
        <View style={{ paddingHorizontal: S(16), marginTop: S(21) }}>
          <TouchableOpacity
            activeOpacity={0.92}
            onPress={() => setShowJoinCreateSheet(true)}
          >
            <LinearGradient
              colors={[palette.goldBright, palette.goldDark]}
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: 1 }}
              style={{
                height: S(96),
                borderRadius: S(18),
                borderWidth: S(3),
                borderColor: palette.goldBorder,
                flexDirection: "row",
                alignItems: "center",
                gap: S(14),
                paddingHorizontal: S(18),
                shadowColor: palette.goldShadow,
                shadowOffset: { width: 0, height: S(5) },
                shadowOpacity: 1,
                shadowRadius: 0,
                elevation: 6,
              }}
            >
              <View
                style={{
                  width: S(60),
                  height: S(60),
                  borderRadius: S(30),
                  backgroundColor: palette.blueDark,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Svg width={S(34)} height={S(34)} viewBox="0 0 24 24">
                  <Path
                    d={HEART_PATH}
                    fill={palette.red}
                    stroke="#fff"
                    strokeWidth={1.5}
                  />
                </Svg>
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontFamily: "LilitaOne_400Regular",
                    fontSize: S(28),
                    lineHeight: S(30),
                    letterSpacing: S(0.5),
                    color: palette.goldText,
                  }}
                >
                  PLAY WITH FRIENDS
                </Text>
                <Text
                  style={{
                    fontFamily: "Nunito_800ExtraBold",
                    fontSize: S(13),
                    color: palette.goldText,
                  }}
                >
                  Create or join a private room
                </Text>
              </View>
              <Svg
                width={S(26)}
                height={S(26)}
                viewBox="0 0 24 24"
                fill="none"
                stroke={palette.goldText}
                strokeWidth={3}
              >
                <Path d="M9 5l7 7-7 7" />
              </Svg>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Play online */}
        <Text
          style={{
            marginTop: S(20),
            marginLeft: S(20),
            fontFamily: "Nunito_800ExtraBold",
            fontSize: S(12),
            letterSpacing: S(1.5),
            color: palette.textMuted,
          }}
        >
          PLAY ONLINE
        </Text>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            paddingHorizontal: S(16),
            marginTop: S(8),
          }}
        >
          {ONLINE_MODES.map((mode) => (
            <ModeTile
              key={mode.key}
              mode={mode}
              size={s}
              locked={mode.key !== "online"}
              onPress={() =>
                mode.key === "online" ? onQuickMatch?.() : onLocked(mode.label)
              }
            />
          ))}
        </View>

        {/* Play offline */}
        <Text
          style={{
            marginTop: S(16),
            marginLeft: S(20),
            fontFamily: "Nunito_800ExtraBold",
            fontSize: S(12),
            letterSpacing: S(1.5),
            color: palette.textMuted,
          }}
        >
          PLAY OFFLINE
        </Text>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            paddingHorizontal: S(16),
            marginTop: S(8),
          }}
        >
          {OFFLINE_MODES.map((mode) => (
            <ModeTile
              key={mode.key}
              mode={mode}
              size={s}
              locked={mode.key !== "pass"}
              onPress={() => {
                if (mode.key === "pass") setShowPassSheet(true);
                else onLocked(mode.label);
              }}
            />
          ))}
        </View>

        {/* Fairness */}
        <View
          style={{
            marginHorizontal: S(16),
            marginTop: S(24),
            height: S(64),
            borderRadius: S(14),
            backgroundColor: palette.blueDeep,
            borderWidth: S(2),
            borderColor: "#4F7BE0",
            flexDirection: "row",
            alignItems: "center",
            gap: S(12),
            paddingHorizontal: S(14),
          }}
        >
          <Svg
            width={S(30)}
            height={S(30)}
            viewBox="0 0 24 24"
            fill="none"
            stroke={palette.gold}
            strokeWidth={2}
          >
            <Path d={SHIELD_PATH} />
            <Path d={SHIELD_CHECK} />
          </Svg>
          <Text
            style={{
              flex: 1,
              fontFamily: "Nunito_800ExtraBold",
              fontSize: S(13),
              lineHeight: S(17),
              color: palette.textSecondary,
            }}
          >
            Every roll is verifiable. Check the fairness report after each
            match.
          </Text>
        </View>

        {__DEV__ ? (
          <View style={{ marginTop: S(12) }}>
            <DevPanel
              uid={GameSession.getUid()}
              fcmToken={null}
              wsConnected={GameSession.isConnected()}
            />
          </View>
        ) : null}
      </ScrollView>

      {/* Bottom tab bar */}
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: tabBarHeight,
          backgroundColor: palette.blueDeep,
          borderTopWidth: S(3),
          borderTopColor: palette.gold,
          paddingBottom: S(Platform.OS === "android" ? 14 : 8),
        }}
      >
        <View
          style={{
            width: artW,
            alignSelf: "center",
            flex: 1,
            flexDirection: "row",
          }}
        >
          {(
            [
              { key: "friends", label: "Friends", onPress: onFriends },
              { key: "home", label: "Home", onPress: undefined },
              { key: "profile", label: "Profile", onPress: onProfile },
            ] as const
          ).map((tab) => {
            const active = tab.key === "home";
            return (
              <TouchableOpacity
                key={tab.key}
                activeOpacity={0.8}
                style={{
                  flex: 1,
                  alignItems: "center",
                  justifyContent: "center",
                  gap: S(3),
                }}
                onPress={
                  tab.onPress ??
                  (() => showToast(`${tab.label} is coming soon`, "info"))
                }
              >
                <TabIcon tab={tab.key} size={S(28)} active={active} />
                <Text
                  style={{
                    fontFamily: "Nunito_800ExtraBold",
                    fontSize: S(12),
                    color: active ? palette.gold : palette.textMuted,
                  }}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </GameBackground>
  );
}

function TabIcon({
  tab,
  size,
  active,
}: {
  tab: "home" | "friends" | "profile";
  size: number;
  active: boolean;
}) {
  const stroke = active ? palette.gold : palette.textMuted;
  if (tab === "home") {
    return (
      <Svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={stroke}
        strokeWidth={2}
      >
        <Path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
      </Svg>
    );
  }
  if (tab === "friends") {
    return (
      <Svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={stroke}
        strokeWidth={2}
      >
        <Circle cx="9" cy="8" r="3" />
        <Circle cx="17" cy="9" r="2.5" />
        <Path d="M3 20c0-4 3-6 6-6s6 2 6 6M15 14c3 0 6 1 6 5" />
      </Svg>
    );
  }
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={stroke}
      strokeWidth={2}
    >
      <Circle cx="12" cy="8" r="4" />
      <Path d="M4 21c0-5 4-7 8-7s8 2 8 7" />
    </Svg>
  );
}

function ModeTile({
  mode,
  size,
  onPress,
  locked = true,
}: {
  mode: Mode;
  size: number;
  onPress: () => void;
  locked?: boolean;
}) {
  const S = (n: number) => n * size;
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onPress}>
      <LinearGradient
        colors={
          locked
            ? [palette.lockedTop, palette.lockedBottom]
            : [palette.cardTop, palette.cardBottom]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={{
          width: S(172),
          height: S(112),
          borderRadius: S(16),
          borderWidth: S(3),
          borderColor: locked ? palette.lockedBorder : palette.gold,
          alignItems: "center",
          justifyContent: "center",
          gap: S(4),
          shadowColor: palette.blueShadow,
          shadowOffset: { width: 0, height: S(5) },
          shadowOpacity: 1,
          shadowRadius: 0,
          elevation: 5,
        }}
      >
        <View
          style={{
            position: "absolute",
            top: S(-11),
            right: S(-6),
            backgroundColor: palette.blueDeep,
            borderWidth: S(2),
            borderColor: palette.gold,
            borderRadius: S(10),
            paddingHorizontal: S(8),
            paddingVertical: S(1),
            display: locked ? "flex" : "none",
          }}
        >
          <Text
            style={{
              fontFamily: "Nunito_800ExtraBold",
              fontSize: S(11),
              color: "#fff",
            }}
          >
            SOON
          </Text>
        </View>
        <ModeIcon mode={mode.key} size={S(40)} />
        <Text
          style={{
            fontFamily: "LilitaOne_400Regular",
            fontSize: S(19),
            letterSpacing: S(0.5),
            color: "#fff",
            textShadowColor: "rgba(0,0,0,0.4)",
            textShadowOffset: { width: 0, height: S(2) },
            textShadowRadius: 0,
          }}
        >
          {mode.label}
        </Text>
        <Text
          style={{
            fontFamily: "Nunito_800ExtraBold",
            fontSize: S(11),
            color: palette.textSecondary,
            textAlign: "center",
            paddingHorizontal: S(6),
          }}
        >
          {mode.desc}
        </Text>
      </LinearGradient>
    </TouchableOpacity>
  );
}
