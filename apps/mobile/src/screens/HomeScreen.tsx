import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Rect, Path, Defs, Pattern } from "react-native-svg";
import { useAuth } from "../auth/AuthContext";
import { GameSession } from "../ws/GameSession";
import { GameButton } from "../components/ui/GameButton";
import { GameTile } from "../components/ui/GameTile";
import { Toast } from "../components/ui/Toast";
import { Avatar } from "../components/ui/Avatar";
import { DevPanel } from "../components/DevPanel";
import { colors, spacing, radii, typography } from "../theme";

type Mode = {
  key: string;
  label: string;
  desc: string;
  icon: string;
  locked: boolean;
  badge?: string;
  wide?: boolean;
};

const MODES: Mode[] = [
  {
    key: "online",
    label: "ONLINE",
    desc: "2 · 4 · 5 · 6 players",
    icon: "globe",
    locked: true,
    badge: "SOON",
  },
  {
    key: "team",
    label: "TEAM UP",
    desc: "2v2 / 3v3 / 4v4",
    icon: "team",
    locked: true,
    badge: "SOON",
  },
  {
    key: "friends",
    label: "FRIENDS",
    desc: "Create or join a room",
    icon: "heart",
    locked: false,
  },
  {
    key: "computer",
    label: "COMPUTER",
    desc: "Offline vs bots · 2-6 players",
    icon: "computer",
    locked: true,
    badge: "SOON",
  },
  {
    key: "passnplay",
    label: "PASS N PLAY",
    desc: "One device · 2-6 players",
    icon: "phones",
    locked: true,
    badge: "SOON",
    wide: true,
  },
];

function Icon({ name }: { name: string }) {
  const stroke = "#fff";
  if (name === "globe") {
    return (
      <Svg
        width={46}
        height={46}
        viewBox="0 0 24 24"
        fill="none"
        stroke={stroke}
        strokeWidth={1.8}
      >
        <Circle cx="12" cy="12" r="9" />
        <Path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
      </Svg>
    );
  }
  if (name === "team") {
    return (
      <Svg
        width={46}
        height={46}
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
  if (name === "heart") {
    return (
      <Svg
        width={46}
        height={46}
        viewBox="0 0 24 24"
        fill="#E53946"
        stroke="#fff"
        strokeWidth={1.5}
      >
        <Path d="M12 21s-8-5-9.5-10A5 5 0 0 1 12 7a5 5 0 0 1 9.5 4C20 16 12 21 12 21z" />
      </Svg>
    );
  }
  if (name === "computer") {
    return (
      <Svg
        width={44}
        height={44}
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
  if (name === "phones") {
    return (
      <Svg
        width={44}
        height={44}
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
  return (
    <Svg
      width={36}
      height={36}
      viewBox="0 0 24 24"
      fill="none"
      stroke={stroke}
      strokeWidth={1.8}
    >
      <Rect x="3" y="3" width="18" height="18" rx="4" />
      <Circle cx="8" cy="8" r="1.3" fill="#fff" />
      <Circle cx="16" cy="16" r="1.3" fill="#fff" />
      <Circle cx="12" cy="12" r="1.3" fill="#fff" />
    </Svg>
  );
}

export function HomeScreen({
  onPlay,
  onProfile,
  onSettings,
  onFriends,
}: {
  onPlay?: () => void;
  onProfile?: () => void;
  onSettings?: () => void;
  onFriends?: () => void;
}): React.ReactNode {
  const { user, isGuest } = useAuth();
  const [toast, setToast] = useState<{
    message: string;
    kind: "info" | "success" | "error" | "warn";
  } | null>(null);

  const showToast = (message: string, kind: "info" | "success" | "error" | "warn" = "info") => {
    setToast({ message, kind });
    setTimeout(() => setToast(null), 3000);
  };

  const onTilePress = (key: string) => {
    if (key === "friends") {
      onPlay?.();
    } else {
      showToast(
        key === "passnplay" ? "PASS N PLAY coming soon" : key.toUpperCase() + " coming soon",
        "info",
      );
    }
  };

  const onNotificationsPress = () => {
    showToast("Notifications coming soon", "info");
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#2A62D6", "#123C9C", "#0A2159"]}
        start={{ x: 0.25, y: 0.05 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <Pattern
            id="checker"
            x="0"
            y="0"
            width="72"
            height="72"
            patternUnits="userSpaceOnUse"
          >
            <Rect x="0" y="0" width="36" height="36" fill="rgba(255,255,255,0.03)" />
            <Rect x="36" y="36" width="36" height="36" fill="rgba(255,255,255,0.03)" />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#checker)" />
      </Svg>

      {toast && (
        <Toast
          message={toast.message}
          kind={toast.kind}
          visible
          onHide={() => setToast(null)}
        />
      )}

      {/* Top bar */}
      <View style={styles.topBar}>
        <View style={styles.avatarWrap}>
          <Avatar index={0} size={52} />
        </View>
        <View style={styles.levelWrap}>
          <Text style={styles.levelText}>Level 1</Text>
          <View style={styles.xpBar}>
            <View style={styles.xpFill} />
          </View>
        </View>
        <TouchableOpacity style={styles.iconBtn} onPress={onNotificationsPress}>
          <Svg
            width={22}
            height={22}
            viewBox="0 0 24 24"
            fill="none"
            stroke="#fff"
            strokeWidth={2}
          >
            <Rect x="3" y="5" width="18" height="14" rx="2" />
            <Path d="M3 7l9 7 9-7" />
          </Svg>
        </TouchableOpacity>
        <TouchableOpacity style={styles.iconBtn} onPress={() => onSettings?.()}>
          <Svg
            width={22}
            height={22}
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
      <View style={styles.logoWrap}>
        <View style={styles.pawns}>
          {["#E53946", "#22A858", "#FFD21F", "#2BA3F5"].map((c, i) => (
            <Svg key={i} width={30} height={38} viewBox="0 0 28 34">
              <Path
                d="M14 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM8 16h12l4 16H4z"
                fill={c}
                stroke="#fff"
                strokeWidth={2}
              />
            </Svg>
          ))}
        </View>
        <Text style={styles.logo}>LUDOSOO</Text>
        <Text style={styles.tagline}>Fair dice. Real strategy.</Text>
      </View>

      {/* Tiles */}
      <View style={styles.tilesGrid}>
        {MODES.filter((m) => !m.wide).map((m) => (
          <GameTile
            key={m.key}
            label={m.label}
            icon={<Icon name={m.icon} />}
            locked={m.locked}
            badge={m.badge}
            onPress={() => onTilePress(m.key)}
          />
        ))}
      </View>
      {MODES.filter((m) => m.wide).map((m) => (
        <GameTile
          key={m.key}
          label={m.label}
          icon={<Icon name={m.icon} />}
          locked={m.locked}
          badge={m.badge}
          wide
          onPress={() => onTilePress(m.key)}
        />
      ))}

      {/* Fairness banner */}
      <View style={styles.fairnessBanner}>
        <Svg
          width={30}
          height={30}
          viewBox="0 0 24 24"
          fill="none"
          stroke={colors.gold}
          strokeWidth={2}
        >
          <Path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z" />
          <Path d="M8.5 12l2.5 2.5L16 9.5" />
        </Svg>
        <Text style={styles.fairnessText}>
          Every roll is verifiable. Check the fairness report after each match.
        </Text>
      </View>

      <DevPanel
        uid={GameSession.getUid()}
        fcmToken={null}
        wsConnected={GameSession.isConnected()}
      />

      {/* Bottom tab bar */}
      <View style={styles.tabBar}>
        {[
          { label: "Home", active: true, icon: "home" },
          { label: "Friends", active: false, icon: "friends" },
          { label: "Profile", active: false, icon: "profile" },
        ].map((t) => (
          <TouchableOpacity
            key={t.label}
            style={styles.tabItem}
            onPress={
              t.label === "Profile"
                ? onProfile
                : t.label === "Friends"
                  ? onFriends
                  : undefined
            }
          >
            <Svg
              width={28}
              height={28}
              viewBox="0 0 24 24"
              fill={t.active ? colors.gold : "none"}
              stroke={t.active ? "none" : colors.text.muted}
              strokeWidth={2.5}
            >
              {t.icon === "home" && (
                <Path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
              )}
              {t.icon === "friends" && (
                <g>
                  <Circle cx="8" cy="8" r="3" />
                  <Circle cx="16" cy="8" r="3" />
                </g>
              )}
              {t.icon === "profile" && <Circle cx="12" cy="8" r="4" />}
            </Svg>
            <Text style={[styles.tabLabel, t.active && styles.tabLabelActive]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 18,
    paddingHorizontal: spacing[4],
  },
  avatarWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 3,
    borderColor: colors.gold,
    overflow: "hidden",
    backgroundColor: "#E85D3A",
    alignItems: "center",
    justifyContent: "center",
  },
  levelWrap: { flex: 1 },
  levelText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#fff",
    fontFamily: "Nunito_800ExtraBold",
  },
  xpBar: {
    height: 12,
    width: 120,
    borderRadius: 6,
    backgroundColor: colors.blueDeeper,
    borderWidth: 2,
    borderColor: colors.gold,
    marginTop: 3,
    overflow: "hidden",
  },
  xpFill: {
    width: "6%",
    height: "100%",
    backgroundColor: colors.gold,
    borderRadius: 4,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.blueDeeper,
    borderWidth: 2,
    borderColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  logoWrap: { alignItems: "center", marginTop: spacing[5] },
  pawns: {
    flexDirection: "row",
    gap: 8,
    height: 38,
    justifyContent: "center",
  },
  logo: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 56,
    lineHeight: 60,
    color: colors.goldLight,
    textShadowColor: "#7A4A00",
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 0,
    marginTop: 4,
  },
  tagline: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.text.secondary,
    marginTop: 4,
    fontFamily: "Nunito_800ExtraBold",
  },
  tilesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginTop: spacing[6],
    paddingHorizontal: spacing[4],
  },
  fairnessBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: spacing[5],
    height: 64,
    borderRadius: 14,
    backgroundColor: colors.blueDeeper,
    borderWidth: 2,
    borderColor: "#4F7BE0",
    paddingHorizontal: 14,
    marginHorizontal: spacing[4],
  },
  fairnessText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "800",
    color: colors.text.secondary,
    lineHeight: 17,
    fontFamily: "Nunito_800ExtraBold",
  },
  tabBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 84,
    backgroundColor: colors.blueDeeper,
    borderTopWidth: 3,
    borderTopColor: colors.gold,
    flexDirection: "row",
    paddingBottom: Platform.OS === "android" ? 24 : 8,
  },
  tabItem: { flex: 1, alignItems: "center", justifyContent: "center", gap: 3 },
  tabLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.text.muted,
    fontFamily: "Nunito_800ExtraBold",
  },
  tabLabelActive: { color: colors.gold },
});
