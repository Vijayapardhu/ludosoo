import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Platform,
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

type ModeKey = "online" | "team" | "computer" | "pass";

type Mode = { key: ModeKey; label: string; desc: string };

const ONLINE_MODES: ReadonlyArray<Mode> = [
  { key: "online", label: "ONLINE", desc: "2 · 4 · 5 · 6 players" },
  { key: "team", label: "TEAM UP", desc: "2 friends + 2 online, or 4 friends" },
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

type TabKey = "home" | "friends" | "inventory" | "profile";

function TabIcon({
  tab,
  size,
  active,
}: {
  tab: TabKey;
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
  if (tab === "inventory") {
    return (
      <Svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={stroke}
        strokeWidth={2}
      >
        <Path d="M3 8l9-5 9 5v8l-9 5-9-5z" />
        <Path d="M3 8l9 5 9-5M12 13v8" />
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

type Props = {
  onPlay?: () => void;
  onProfile?: () => void;
  onSettings?: () => void;
  onFriends?: () => void;
  displayName?: string;
  avatarIndex?: number;
};

export function HomeScreen({
  onPlay,
  onProfile,
  onSettings,
  onFriends,
  displayName,
  avatarIndex = 0,
}: Props): React.ReactNode {
  const { user } = useAuth();
  const { s, artW } = useDesignScale();
  const [toast, setToast] = useState<{
    message: string;
    kind: "info" | "success" | "error" | "warn";
  } | null>(null);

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

          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontFamily: "Nunito_800ExtraBold",
                fontSize: S(13),
                color: "#fff",
              }}
            >
              Level 1
            </Text>
            <View
              style={{
                height: S(12),
                width: S(120),
                borderRadius: S(6),
                backgroundColor: palette.blueDeep,
                borderWidth: S(2),
                borderColor: palette.gold,
                marginTop: S(3),
                overflow: "hidden",
              }}
            >
              <View
                style={{
                  width: "6%",
                  height: "100%",
                  backgroundColor: palette.gold,
                  borderRadius: S(4),
                }}
              />
            </View>
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => showToast("Notifications coming soon", "info")}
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
            >
              <Rect x="3" y="5" width="18" height="14" rx="2" />
              <Path d="M3 7l9 7 9-7" />
            </Svg>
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
              strokeWidth={2}
            >
              <Circle cx="12" cy="12" r="3" />
              <Path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" />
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
          <TouchableOpacity activeOpacity={0.92} onPress={onPlay}>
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
              onPress={() => onLocked(mode.label)}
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
              onPress={() => onLocked(mode.label)}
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
              { key: "home", label: "Home", onPress: undefined },
              { key: "friends", label: "Friends", onPress: onFriends },
              { key: "inventory", label: "Inventory", onPress: undefined },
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
                  (tab.key === "inventory"
                    ? () => showToast("Inventory is coming soon", "info")
                    : undefined)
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

function ModeTile({
  mode,
  size,
  onPress,
}: {
  mode: Mode;
  size: number;
  onPress: () => void;
}) {
  const S = (n: number) => n * size;
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onPress}>
      <LinearGradient
        colors={[palette.lockedTop, palette.lockedBottom]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={{
          width: S(172),
          height: S(112),
          borderRadius: S(16),
          borderWidth: S(3),
          borderColor: palette.lockedBorder,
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
