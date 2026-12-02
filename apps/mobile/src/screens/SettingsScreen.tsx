import React, { useEffect, useState } from "react";
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import { useAuth } from "../auth/AuthContext";
import { BottomNav } from "../components/BottomNav";
import { GameBackground } from "../components/game/GameBackground";
import { GameSession } from "../ws/GameSession";
import { haptic } from "../game/sound";
import {
  getNotifications,
  loadNotifications,
  subscribeNotifications,
  unreadCount,
  type NotificationEntry,
} from "../notifications/inbox";
import {
  getPreferences,
  setPreference,
  subscribePreferences,
  type Preferences,
} from "../settings/preferences";
import { palette, useDesignScale } from "../theme";

type Props = {
  onBack: () => void;
  onHome?: () => void;
  onFriends?: () => void;
  onProfile?: () => void;
  onNotifications: () => void;
  displayName?: string;
};

function BackArrow({ size }: { size: number }): React.ReactElement {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M15 5l-7 7 7 7"
        stroke="#FFFFFF"
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function Chevron({ size }: { size: number }): React.ReactElement {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 5l7 7-7 7"
        stroke="#9CC2FF"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function GoogleGlyph({ size }: { size: number }): React.ReactElement {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z"
        fill="#4285F4"
      />
      <Path
        d="M12 22c2.7 0 5-.9 6.6-2.5l-3.2-2.5c-.9.6-2 1-3.4 1a5.9 5.9 0 0 1-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z"
        fill="#34A853"
      />
      <Path
        d="M6.4 13.9a6 6 0 0 1 0-3.8V7.5H3.1a10 10 0 0 0 0 9l3.3-2.6z"
        fill="#FBBC05"
      />
      <Path
        d="M12 6c1.5 0 2.8.5 3.8 1.5l2.8-2.8A10 10 0 0 0 3.1 7.5l3.3 2.6A5.9 5.9 0 0 1 12 6z"
        fill="#EA4335"
      />
    </Svg>
  );
}

function BellGlyph({ size }: { size: number }): React.ReactElement {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6zM10 19a2 2 0 0 0 4 0"
        stroke="#9CC2FF"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function Toggle({
  value,
  size,
  label,
}: {
  value: boolean;
  size: number;
  label: string;
}): React.ReactElement {
  const width = size;
  const height = size * 0.58;
  return (
    <View
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      style={[
        styles.track,
        {
          width,
          height,
          borderRadius: height / 2,
          backgroundColor: value ? "#22A858" : "#2A3A5C",
          borderColor: value ? "#7CE3A1" : "#4A5A80",
        },
      ]}
    >
      <View
        style={[
          styles.knob,
          {
            width: height - 6,
            height: height - 6,
            borderRadius: (height - 6) / 2,
            transform: [{ translateX: value ? width - height : 0 }],
          },
        ]}
      />
    </View>
  );
}

export function SettingsScreen({
  onBack,
  onHome,
  onFriends,
  onProfile,
  onNotifications,
  displayName,
}: Props): React.ReactNode {
  const { user, isGuest, signOut, linkGuestWithGoogle, refreshAuthState } =
    useAuth();
  const design = useDesignScale();
  const { width, height } = useWindowDimensions();
  const s = Math.min(width / 390, 1.4);
  const S = (n: number) => n * s;

  const [prefs, setPrefs] = useState<Preferences>(getPreferences());
  const [inbox, setInbox] =
    useState<readonly NotificationEntry[]>(getNotifications());
  const [notice, setNotice] = useState("");
  const [linkBusy, setLinkBusy] = useState(false);
  const [friendsCount, setFriendsCount] = useState(0);

  useEffect(() => {
    void loadNotifications().then(setInbox);
    const unsubscribePrefs = subscribePreferences(setPrefs);
    const unsubscribeInbox = subscribeNotifications(setInbox);
    const unsubscribeSession = GameSession.subscribe({
      onFriends: (state) => setFriendsCount(state?.friends.length ?? 0),
    });
    GameSession.syncFriends();
    return () => {
      unsubscribePrefs();
      unsubscribeInbox();
      unsubscribeSession();
    };
  }, []);

  const unread = unreadCount(inbox);

  const toggle = (key: keyof Preferences, label: string) => {
    haptic("selection");
    setPreference(key, !prefs[key]);
    setNotice(
      key === "sound"
        ? `Sound effects ${prefs.sound ? "off" : "on"}`
        : key === "haptics"
          ? `Haptics ${prefs.haptics ? "off" : "on"}`
          : `In-app alerts ${prefs.alerts ? "off" : "on"}`,
    );
    void label;
  };

  const linkGoogle = async () => {
    setLinkBusy(true);
    setNotice("");
    try {
      await linkGuestWithGoogle();
      await refreshAuthState();
      setNotice("Google linked - your progress is permanent");
    } catch (err) {
      const raw = (err as Error)?.message ?? "";
      setNotice(
        /cancel/i.test(raw)
          ? ""
          : /already-in-use/i.test(raw)
            ? "That Google account is already used by another LudoSoo profile"
            : raw || "Could not link the account",
      );
    } finally {
      setLinkBusy(false);
    }
  };

  const tabBarHeight = S(84);
  const accountName =
    (displayName ?? "").trim() ||
    (user?.displayName ?? "").trim() ||
    (user?.email ? user.email.split("@")[0]! : "Player");

  return (
    <GameBackground>
      <View style={[styles.root, { paddingTop: StatusBar.currentHeight ?? 0 }]}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingBottom: tabBarHeight + S(16),
            minHeight: height - (StatusBar.currentHeight ?? 0),
          }}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.header, { paddingHorizontal: S(16) }]}>
            <TouchableOpacity
              onPress={onBack}
              accessibilityLabel="Back"
              style={[
                styles.backBtn,
                { width: S(40), height: S(40), borderRadius: S(20) },
              ]}
            >
              <BackArrow size={S(22)} />
            </TouchableOpacity>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.kicker, { fontSize: S(10) }]}>
                PREFERENCES
              </Text>
              <Text style={[styles.title, { fontSize: S(30) }]}>Settings</Text>
            </View>
          </View>

          <View style={[styles.accountCard, { margin: S(16) }]}>
            <View
              style={[
                styles.avatar,
                { width: S(48), height: S(48), borderRadius: S(16) },
              ]}
            >
              <Text style={[styles.avatarText, { fontSize: S(22) }]}>
                {accountName.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text
                style={[styles.accountName, { fontSize: S(16) }]}
                numberOfLines={1}
              >
                {accountName}
              </Text>
              <Text style={[styles.accountMeta, { fontSize: S(11.5) }]}>
                {isGuest
                  ? "Guest account - link Google to keep progress"
                  : `Signed in${user?.email ? ` as ${user.email}` : ""}`}
              </Text>
            </View>
            <View
              style={[
                styles.badge,
                { backgroundColor: isGuest ? "#8A5B00" : "#1B5E33" },
              ]}
            >
              <Text style={[styles.badgeText, { fontSize: S(9) }]}>
                {isGuest ? "GUEST" : "SYNCED"}
              </Text>
            </View>
          </View>

          {isGuest ? (
            <TouchableOpacity
              style={[
                styles.googleBtn,
                { marginHorizontal: S(16), height: S(50) },
              ]}
              onPress={() => void linkGoogle()}
              disabled={linkBusy}
            >
              <GoogleGlyph size={S(20)} />
              <Text style={[styles.googleText, { fontSize: S(14) }]}>
                {linkBusy ? "Linking..." : "Link with Google"}
              </Text>
            </TouchableOpacity>
          ) : null}

          {notice ? (
            <Text
              style={[
                styles.notice,
                { marginHorizontal: S(16), marginTop: S(10), fontSize: S(12) },
              ]}
            >
              {notice}
            </Text>
          ) : null}

          <Text
            style={[
              styles.sectionLabel,
              { fontSize: S(11), marginLeft: S(20) },
            ]}
          >
            GAME
          </Text>
          <View style={[styles.card, { marginHorizontal: S(16) }]}>
            <TouchableOpacity
              style={[styles.row, { height: S(58) }]}
              onPress={() => toggle("sound", "Sound effects")}
              accessibilityLabel="Toggle sound effects"
            >
              <View style={styles.rowText}>
                <Text style={[styles.rowTitle, { fontSize: S(14) }]}>
                  Sound effects
                </Text>
                <Text style={[styles.rowHint, { fontSize: S(11) }]}>
                  Dice, moves, captures, wins
                </Text>
              </View>
              <Toggle value={prefs.sound} size={S(50)} label="Sound effects" />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.row, styles.rowDivider, { height: S(58) }]}
              onPress={() => toggle("haptics", "Haptics")}
              accessibilityLabel="Toggle haptics"
            >
              <View style={styles.rowText}>
                <Text style={[styles.rowTitle, { fontSize: S(14) }]}>
                  Haptics
                </Text>
                <Text style={[styles.rowHint, { fontSize: S(11) }]}>
                  Vibration on rolls and moves
                </Text>
              </View>
              <Toggle value={prefs.haptics} size={S(50)} label="Haptics" />
            </TouchableOpacity>
          </View>

          <Text
            style={[
              styles.sectionLabel,
              { fontSize: S(11), marginLeft: S(20) },
            ]}
          >
            ALERTS
          </Text>
          <View style={[styles.card, { marginHorizontal: S(16) }]}>
            <TouchableOpacity
              style={[styles.row, { height: S(58) }]}
              onPress={onNotifications}
              accessibilityLabel="Open notifications"
            >
              <View style={styles.rowIcon}>
                <BellGlyph size={S(20)} />
              </View>
              <View style={styles.rowText}>
                <Text style={[styles.rowTitle, { fontSize: S(14) }]}>
                  Notifications
                </Text>
                <Text style={[styles.rowHint, { fontSize: S(11) }]}>
                  {inbox.length === 0
                    ? "Nothing yet"
                    : unread > 0
                      ? `${unread} unread`
                      : "All caught up"}
                </Text>
              </View>
              {unread > 0 ? (
                <View
                  style={[styles.unreadDot, { width: S(10), height: S(10) }]}
                />
              ) : null}
              <Chevron size={S(18)} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.row, styles.rowDivider, { height: S(58) }]}
              onPress={() => toggle("alerts", "In-app alerts")}
              accessibilityLabel="Toggle in-app alerts"
            >
              <View style={styles.rowText}>
                <Text style={[styles.rowTitle, { fontSize: S(14) }]}>
                  In-app alerts
                </Text>
                <Text style={[styles.rowHint, { fontSize: S(11) }]}>
                  Pop-ups for match invites
                </Text>
              </View>
              <Toggle value={prefs.alerts} size={S(50)} label="In-app alerts" />
            </TouchableOpacity>
          </View>

          <Text
            style={[
              styles.sectionLabel,
              { fontSize: S(11), marginLeft: S(20) },
            ]}
          >
            ACCOUNT
          </Text>
          <View style={[styles.card, { marginHorizontal: S(16) }]}>
            <TouchableOpacity
              style={[styles.row, { height: S(52) }]}
              onPress={onProfile}
            >
              <Text style={[styles.rowTitle, { fontSize: S(14) }]}>
                Edit profile
              </Text>
              <Chevron size={S(18)} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.row, styles.rowDivider, { height: S(52) }]}
              onPress={onFriends}
            >
              <Text style={[styles.rowTitle, { fontSize: S(14) }]}>
                Manage friends
              </Text>
              <Text style={[styles.rowHint, { fontSize: S(11) }]}>
                {friendsCount} added
              </Text>
              <Chevron size={S(18)} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.row, styles.rowDivider, { height: S(52) }]}
              onPress={() => void signOut()}
            >
              <Text
                style={[styles.rowTitle, styles.danger, { fontSize: S(14) }]}
              >
                Sign out
              </Text>
            </TouchableOpacity>
          </View>

          <View
            style={[
              styles.versionRow,
              { marginHorizontal: S(16), marginTop: S(14) },
            ]}
          >
            <Text style={[styles.versionText, { fontSize: S(11) }]}>
              LudoSoo v1.0.0
            </Text>
          </View>
        </ScrollView>

        <BottomNav
          active="home"
          artW={design.artW}
          tabBarHeight={tabBarHeight}
          onHome={onHome ?? onBack}
          onFriends={onFriends}
          onProfile={onProfile}
        />
      </View>
    </GameBackground>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 18,
  },
  backBtn: {
    backgroundColor: palette.blueDeep,
    borderWidth: 2,
    borderColor: palette.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  kicker: {
    fontFamily: "Nunito_800ExtraBold",
    color: "#9CC2FF",
    letterSpacing: 1.8,
  },
  title: {
    fontFamily: "LilitaOne_400Regular",
    color: "#FFE9A8",
  },
  accountCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 16,
    backgroundColor: "rgba(8,24,66,0.72)",
    borderWidth: 1.5,
    borderColor: "rgba(245,184,46,0.55)",
    padding: 12,
  },
  avatar: {
    backgroundColor: palette.blue,
    borderWidth: 2,
    borderColor: palette.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontFamily: "LilitaOne_400Regular",
    color: "#FFFFFF",
  },
  accountName: {
    fontFamily: "LilitaOne_400Regular",
    color: "#FFFFFF",
  },
  accountMeta: {
    fontFamily: "Nunito_700Bold",
    color: "#B9CBF5",
  },
  badge: {
    borderRadius: 6,
    borderWidth: 1,
    borderColor: palette.goldBright,
    paddingHorizontal: 7,
    paddingVertical: 1,
  },
  badgeText: {
    fontFamily: "Nunito_800ExtraBold",
    color: "#FFFFFF",
    letterSpacing: 1,
  },
  googleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#DFE7F5",
  },
  googleText: {
    fontFamily: "Nunito_800ExtraBold",
    color: "#1F2B45",
  },
  notice: {
    fontFamily: "Nunito_800ExtraBold",
    color: "#FFE9A8",
  },
  sectionLabel: {
    marginTop: 18,
    marginBottom: 8,
    fontFamily: "Nunito_800ExtraBold",
    color: "#9CC2FF",
    letterSpacing: 1.6,
  },
  card: {
    borderRadius: 14,
    backgroundColor: "rgba(6,20,43,0.66)",
    borderWidth: 1,
    borderColor: "#24457F",
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
  },
  rowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#24457F",
  },
  rowIcon: { alignItems: "center", justifyContent: "center" },
  rowText: { flex: 1, minWidth: 0 },
  rowTitle: {
    fontFamily: "Nunito_800ExtraBold",
    color: "#FFFFFF",
  },
  rowHint: {
    fontFamily: "Nunito_700Bold",
    color: "#8FA6D6",
  },
  danger: { color: "#FF9AA5" },
  unreadDot: {
    borderRadius: 5,
    backgroundColor: palette.danger,
    borderWidth: 1,
    borderColor: "#FF9AA5",
  },
  track: {
    justifyContent: "center",
    padding: 3,
    borderWidth: 1.5,
  },
  knob: {
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 2,
    elevation: 2,
  },
  versionRow: { alignItems: "center" },
  versionText: {
    fontFamily: "Nunito_700Bold",
    color: "#8FA6D6",
  },
});
