import React, { useEffect, useMemo, useState } from "react";
import {
  Modal,
  ScrollView,
  Share,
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
import { GameInput } from "../components/ui/GameInput";
import { savePlayerProfile } from "../offline/playerProfile";
import { AVATAR_COLORS, palette, useDesignScale } from "../theme";
import {
  GameSession,
  type ProfileStatsView,
  type FriendStateView,
} from "../ws/GameSession";

const EMPTY_STATS: ProfileStatsView = {
  gamesPlayed: 0,
  wins: 0,
  losses: 0,
  winRate: 0,
  bestPlacement: null,
  currentStreak: 0,
  bestStreak: 0,
  friends: 0,
  lastPlayedAt: null,
};

const NAME_PATTERN = /^[A-Za-z0-9 ]+$/;

type StatTile = {
  label: string;
  value: string;
  accent: string;
};

function formatLastPlayed(ms: number | null): string {
  if (!ms) return "No matches yet";
  const days = Math.floor((Date.now() - ms) / 86_400_000);
  if (days <= 0) return "Played today";
  if (days === 1) return "Played yesterday";
  if (days < 30) return `Played ${days} days ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? "Played a month ago" : `Played ${months} months ago`;
}

/** Firebase link errors -> one short line the player can act on. */
function linkErrorMessage(err: unknown): string {
  const raw = (err as Error)?.message ?? "";
  if (/cancel/i.test(raw)) return "";
  if (
    /credential-already-in-use|already-in-use|email-already-in-use/i.test(raw)
  )
    return "That Google account already has a LudoSoo profile. Sign in with it from the login screen.";
  if (/network/i.test(raw))
    return "Network problem — check your connection and try again.";
  return raw || "Could not link the account";
}

function PawnGlyph({ size, fill }: { size: number; fill: string }) {
  return (
    <Svg width={size} height={size * 1.2} viewBox="0 0 28 34">
      <Path
        d="M14 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM8 16h12l4 16H4z"
        fill={fill}
        stroke="#7A2A10"
        strokeWidth={1.6}
      />
    </Svg>
  );
}

function GoogleGlyph({ size }: { size: number }) {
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

export function ProfileScreen({
  onBack,
  onHome,
  onFriends,
  onProfile,
  displayName,
  avatarIndex = 0,
  onAvatarChange,
}: {
  onBack: () => void;
  onHome?: () => void;
  onFriends?: () => void;
  onProfile?: () => void;
  displayName?: string;
  avatarIndex?: number;
  onAvatarChange?: (index: number) => void;
}): React.ReactNode {
  const {
    user,
    signOut,
    isGuest,
    linkGuestWithEmail,
    linkGuestWithGoogle,
    refreshAuthState,
    getIdToken,
  } = useAuth();
  const { width, height } = useWindowDimensions();
  const s = Math.min(width / 390, 1.4);
  void onBack;
  const design = useDesignScale();

  const [friendCode, setFriendCode] = useState("");
  const [friendSnapshot, setFriendSnapshot] = useState<FriendStateView | null>(
    null,
  );
  const [stats, setStats] = useState<ProfileStatsView | null>(null);
  const [notice, setNotice] = useState("");

  const [editOpen, setEditOpen] = useState(false);
  const [draftName, setDraftName] = useState(
    (displayName ?? "").trim().length > 0 ? (displayName ?? "").trim() : "",
  );
  const [draftAvatar, setDraftAvatar] = useState(avatarIndex);
  const [editError, setEditError] = useState("");

  const [linkOpen, setLinkOpen] = useState(false);
  const [linkEmail, setLinkEmail] = useState("");
  const [linkPassword, setLinkPassword] = useState("");
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkError, setLinkError] = useState("");

  useEffect(() => {
    const unsubscribe = GameSession.subscribe({
      onFriends: (snapshot) => {
        setFriendSnapshot(snapshot);
        setFriendCode(snapshot?.code ?? "");
      },
      onProfileStats: (next) => setStats(next),
    });
    GameSession.syncFriends();
    GameSession.requestProfileStats();
    return unsubscribe;
  }, []);

  const name = (displayName ?? user?.displayName ?? "").trim() || "Player";
  const avatarColor =
    AVATAR_COLORS[draftAvatar % AVATAR_COLORS.length] ?? AVATAR_COLORS[0]!;
  const currentColor =
    AVATAR_COLORS[avatarIndex % AVATAR_COLORS.length] ?? AVATAR_COLORS[0]!;
  const view = stats ?? EMPTY_STATS;
  const friendsCount = friendSnapshot?.friends.length ?? view.friends;
  const providerId = user?.providerData?.[0]?.providerId ?? "";
  const accountBadge = isGuest
    ? "GUEST"
    : providerId === "google.com"
      ? "GOOGLE"
      : "EMAIL";
  const accountMeta = isGuest
    ? "Guest account · link Google to keep progress"
    : "Signed in · progress saved to this account";

  const tiles = useMemo<StatTile[]>(
    () => [
      { label: "PLAYED", value: String(view.gamesPlayed), accent: "#9CC2FF" },
      { label: "WON", value: String(view.wins), accent: "#FFD34D" },
      { label: "LOST", value: String(view.losses), accent: "#FF9AA5" },
      { label: "WIN RATE", value: `${view.winRate}%`, accent: "#7CE3A1" },
      { label: "STREAK", value: String(view.currentStreak), accent: "#FF9A3C" },
      {
        label: "BEST PLACE",
        value: view.bestPlacement === null ? "—" : `#${view.bestPlacement}`,
        accent: "#C7A8FF",
      },
    ],
    [view],
  );

  const shareFriendCode = async () => {
    if (!friendCode) {
      setNotice("Friend code is still loading");
      return;
    }
    try {
      await Share.share({
        title: "Add me on LudoSoo",
        message: `Add me on LudoSoo — my friend code is ${friendCode}`,
      });
    } catch {
      setNotice("Could not open the share menu");
    }
  };

  const getIdTokenSafe = async (): Promise<string | null> => {
    try {
      return await getIdToken();
    } catch {
      return null;
    }
  };

  const resyncSession = async () => {
    const token = await getIdTokenSafe();
    if (token) GameSession.authenticate(token, name);
  };

  const openEdit = () => {
    setDraftName(name);
    setDraftAvatar(avatarIndex);
    setEditError("");
    setEditOpen(true);
  };

  const saveEdit = async () => {
    const trimmed = draftName.trim();
    if (trimmed.length < 3 || trimmed.length > 16) {
      setEditError("Name must be 3–16 characters");
      return;
    }
    if (!NAME_PATTERN.test(trimmed)) {
      setEditError("Letters, numbers and spaces only");
      return;
    }
    await savePlayerProfile({ name: trimmed, avatarIndex: draftAvatar });
    onAvatarChange?.(draftAvatar);
    const token = await getIdTokenSafe();
    if (token) GameSession.authenticate(token, trimmed);
    setEditOpen(false);
    setNotice("Profile updated");
  };

  const submitGoogle = async () => {
    setLinkError("");
    setLinkBusy(true);
    try {
      await linkGuestWithGoogle();
      await refreshAuthState();
      await resyncSession();
      setLinkOpen(false);
      setNotice("Google linked — your progress is permanent");
    } catch (err) {
      setLinkError(linkErrorMessage(err));
    } finally {
      setLinkBusy(false);
    }
  };

  const submitLink = async () => {
    setLinkError("");
    if (!linkEmail.includes("@") || linkPassword.length < 6) {
      setLinkError("Enter a valid email and a 6+ character password");
      return;
    }
    setLinkBusy(true);
    try {
      await linkGuestWithEmail(linkEmail.trim(), linkPassword);
      await refreshAuthState();
      await resyncSession();
      setLinkOpen(false);
      setNotice("Email linked — progress is now permanent");
    } catch (err) {
      setLinkError(linkErrorMessage(err));
    } finally {
      setLinkBusy(false);
    }
  };

  return (
    <GameBackground>
      <View style={[styles.root, { paddingTop: StatusBar.currentHeight ?? 0 }]}>
        <ScrollView
          contentContainerStyle={{
            paddingBottom: 118 * design.s,
            minHeight: height - (StatusBar.currentHeight ?? 0),
          }}
          showsVerticalScrollIndicator={false}
        >
          {/* Full-width identity header */}
          <View style={[styles.hero, { paddingHorizontal: 16 * s }]}>
            <View style={[styles.heroRow, { gap: 14 * s, paddingTop: 20 * s }]}>
              <TouchableOpacity
                onPress={openEdit}
                accessibilityLabel="Change avatar and name"
                style={[
                  styles.avatar,
                  {
                    width: 92 * s,
                    height: 92 * s,
                    borderRadius: 24 * s,
                    backgroundColor: currentColor,
                  },
                ]}
              >
                <PawnGlyph size={46 * s} fill="#FFFFFF" />
                <View
                  style={[styles.avatarEdit, { width: 28 * s, height: 28 * s }]}
                >
                  <Svg width={14 * s} height={14 * s} viewBox="0 0 24 24">
                    <Path
                      d="M4 20l4-1L19 8l-3-3L5 16z"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth={2.4}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                </View>
              </TouchableOpacity>

              <View style={styles.heroInfo}>
                <Text
                  style={[styles.name, { fontSize: 27 * s }]}
                  numberOfLines={1}
                >
                  {name}
                </Text>
                <View style={[styles.badgeRow, { marginTop: 4 * s }]}>
                  <View
                    style={[
                      styles.badge,
                      {
                        backgroundColor: isGuest ? "#8A5B00" : "#1B5E33",
                        borderColor: isGuest ? "#FFD34D" : "#7CE3A1",
                      },
                    ]}
                  >
                    <Text style={[styles.badgeText, { fontSize: 10 * s }]}>
                      {accountBadge}
                    </Text>
                  </View>
                  <Text style={[styles.meta, { fontSize: 11.5 * s }]}>
                    {formatLastPlayed(view.lastPlayedAt)}
                  </Text>
                </View>
                <Text style={[styles.meta, { fontSize: 11 * s, marginTop: 2 }]}>
                  {accountMeta}
                </Text>
              </View>
            </View>

            {/* Friend code, full width */}
            <View style={[styles.codeCard, { marginTop: 14 * s }]}>
              <View style={styles.codeLeft}>
                <Text style={[styles.codeLabel, { fontSize: 10 * s }]}>
                  FRIEND CODE
                </Text>
                <Text style={[styles.codeValue, { fontSize: 26 * s }]}>
                  {friendCode || "······"}
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.codeBtn, { height: 40 * s }]}
                onPress={() => void shareFriendCode()}
                accessibilityLabel="Share your friend code"
              >
                <Text style={[styles.codeBtnText, { fontSize: 12 * s }]}>
                  SHARE
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Record */}
          <View style={[styles.section, { paddingHorizontal: 16 * s }]}>
            <Text style={[styles.sectionTitle, { fontSize: 13 * s }]}>
              YOUR RECORD
            </Text>
            <View style={[styles.statGrid, { gap: 8 * s }]}>
              {tiles.map((tile) => (
                <View
                  key={tile.label}
                  style={[
                    styles.statTile,
                    { borderColor: tile.accent, paddingVertical: 10 * s },
                  ]}
                >
                  <Text
                    style={[
                      styles.statValue,
                      { color: tile.accent, fontSize: 24 * s },
                    ]}
                  >
                    {tile.value}
                  </Text>
                  <Text style={[styles.statLabel, { fontSize: 10 * s }]}>
                    {tile.label}
                  </Text>
                </View>
              ))}
            </View>

            <View style={[styles.infoRow, { marginTop: 8 * s }]}>
              <View style={styles.infoCell}>
                <Text style={[styles.infoValue, { fontSize: 18 * s }]}>
                  {view.bestStreak}
                </Text>
                <Text style={[styles.infoLabel, { fontSize: 10 * s }]}>
                  BEST STREAK
                </Text>
              </View>
              <View style={styles.infoDivider} />
              <View style={styles.infoCell}>
                <Text style={[styles.infoValue, { fontSize: 18 * s }]}>
                  {friendsCount}
                </Text>
                <Text style={[styles.infoLabel, { fontSize: 10 * s }]}>
                  FRIENDS
                </Text>
              </View>
              <View style={styles.infoDivider} />
              <View style={styles.infoCell}>
                <Text style={[styles.infoValue, { fontSize: 18 * s }]}>
                  {view.gamesPlayed === 0 ? "—" : `${view.wins}W`}
                </Text>
                <Text style={[styles.infoLabel, { fontSize: 10 * s }]}>
                  WINS
                </Text>
              </View>
            </View>

            <Text style={[styles.pendingLine, { fontSize: 11.5 * s }]}>
              {friendSnapshot?.incoming.length
                ? `${friendSnapshot.incoming.length} friend request${friendSnapshot.incoming.length === 1 ? "" : "s"} waiting for you`
                : friendSnapshot?.outgoing.length
                  ? `${friendSnapshot.outgoing.length} request${friendSnapshot.outgoing.length === 1 ? "" : "s"} sent · waiting for a reply`
                  : "No pending friend requests"}
            </Text>

            {notice ? (
              <Text style={[styles.notice, { fontSize: 12 * s }]}>
                {notice}
              </Text>
            ) : null}
          </View>

          {/* Account */}
          <View style={[styles.section, { paddingHorizontal: 16 * s }]}>
            <Text style={[styles.sectionTitle, { fontSize: 13 * s }]}>
              ACCOUNT
            </Text>

            {isGuest ? (
              <TouchableOpacity
                style={[styles.primaryBtn, { height: 54 * s }]}
                onPress={() => {
                  setLinkError("");
                  setLinkOpen(true);
                }}
                accessibilityLabel="Link Google to keep progress"
              >
                <GoogleGlyph size={22 * s} />
                <View style={styles.primaryBtnText}>
                  <Text style={[styles.primaryTitle, { fontSize: 15 * s }]}>
                    Link with Google
                  </Text>
                  <Text style={[styles.primarySub, { fontSize: 11 * s }]}>
                    Same account, same friends, nothing is lost
                  </Text>
                </View>
              </TouchableOpacity>
            ) : null}

            <View style={[styles.rowList, { marginTop: isGuest ? 10 * s : 0 }]}>
              <TouchableOpacity
                style={[styles.row, { height: 50 * s }]}
                onPress={openEdit}
              >
                <Text style={[styles.rowText, { fontSize: 14 * s }]}>
                  Edit profile
                </Text>
                <Text style={[styles.rowHint, { fontSize: 11 * s }]}>
                  Name & colour
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.row, { height: 50 * s }]}
                onPress={() => onFriends?.()}
              >
                <Text style={[styles.rowText, { fontSize: 14 * s }]}>
                  Manage friends
                </Text>
                <Text style={[styles.rowHint, { fontSize: 11 * s }]}>
                  {friendsCount} added
                </Text>
              </TouchableOpacity>
              {isGuest ? (
                <TouchableOpacity
                  style={[styles.row, { height: 50 * s }]}
                  onPress={() => {
                    setLinkError("");
                    setLinkOpen(true);
                  }}
                >
                  <Text style={[styles.rowText, { fontSize: 14 * s }]}>
                    Link email & password
                  </Text>
                  <Text style={[styles.rowHint, { fontSize: 11 * s }]}>
                    Backup login
                  </Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                style={[styles.row, { height: 50 * s }]}
                onPress={() => void signOut()}
              >
                <Text
                  style={[
                    styles.rowText,
                    styles.rowDanger,
                    { fontSize: 14 * s },
                  ]}
                >
                  Sign out
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>

        <BottomNav
          active="profile"
          onHome={onHome}
          onFriends={onFriends}
          onProfile={onProfile}
        />

        <Modal
          visible={editOpen}
          transparent
          animationType="slide"
          onRequestClose={() => setEditOpen(false)}
        >
          <View style={styles.sheetBackdrop}>
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={() => setEditOpen(false)}
              accessibilityLabel="Close edit profile"
            />
            <View style={styles.sheet}>
              <Text style={styles.sheetTitle}>EDIT PROFILE</Text>
              <Text style={styles.fieldLabel}>DISPLAY NAME</Text>
              <GameInput
                value={draftName}
                onChangeText={setDraftName}
                maxLength={16}
                autoCapitalize="words"
                placeholder="Your name"
              />
              <Text style={styles.paletteLabel}>AVATAR COLOUR</Text>
              <View style={styles.paletteRow}>
                {AVATAR_COLORS.map((color, index) => (
                  <TouchableOpacity
                    key={color}
                    onPress={() => setDraftAvatar(index)}
                    accessibilityLabel={`Avatar colour ${index + 1}`}
                    style={[
                      styles.swatch,
                      {
                        backgroundColor: color,
                        borderColor:
                          draftAvatar === index ? "#FFFFFF" : "transparent",
                      },
                    ]}
                  />
                ))}
              </View>
              {editError ? <Text style={styles.error}>{editError}</Text> : null}
              <View style={styles.sheetButtons}>
                <TouchableOpacity
                  style={[styles.btn, styles.btnMuted, styles.sheetBtn]}
                  onPress={() => setEditOpen(false)}
                >
                  <Text style={styles.btnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btn, styles.btnGold, styles.sheetBtn]}
                  onPress={() => void saveEdit()}
                >
                  <Text style={styles.btnText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <Modal
          visible={linkOpen}
          transparent
          animationType="slide"
          onRequestClose={() => setLinkOpen(false)}
        >
          <View style={styles.sheetBackdrop}>
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={() => setLinkOpen(false)}
              accessibilityLabel="Close link account"
            />
            <View style={styles.sheet}>
              <Text style={styles.sheetTitle}>KEEP MY PROGRESS</Text>
              <Text style={styles.sheetBody}>
                Link a sign-in method and this guest account becomes permanent —
                the same friends, stats and match history stay with it.
              </Text>

              <TouchableOpacity
                style={[styles.googleBtn, { height: 48 }]}
                disabled={linkBusy}
                onPress={() => void submitGoogle()}
              >
                <GoogleGlyph size={20} />
                <Text style={[styles.googleText, { fontSize: 14 }]}>
                  {linkBusy ? "Linking..." : "Continue with Google"}
                </Text>
              </TouchableOpacity>

              <Text style={styles.orLine}>OR USE EMAIL</Text>
              <GameInput
                value={linkEmail}
                onChangeText={setLinkEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholder="you@example.com"
              />
              <GameInput
                value={linkPassword}
                onChangeText={setLinkPassword}
                secureTextEntry
                placeholder="6+ character password"
              />
              {linkError ? <Text style={styles.error}>{linkError}</Text> : null}
              <View style={styles.sheetButtons}>
                <TouchableOpacity
                  style={[styles.btn, styles.btnMuted, styles.sheetBtn]}
                  onPress={() => setLinkOpen(false)}
                >
                  <Text style={styles.btnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btn, styles.btnGreen, styles.sheetBtn]}
                  disabled={linkBusy}
                  onPress={() => void submitLink()}
                >
                  <Text style={styles.btnText}>Link email</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </GameBackground>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hero: {
    backgroundColor: "rgba(8,24,66,0.72)",
    borderBottomWidth: 2,
    borderBottomColor: "rgba(245,184,46,0.55)",
    paddingBottom: 16,
  },
  heroRow: { flexDirection: "row", alignItems: "center" },
  avatar: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: palette.gold,
  },
  avatarEdit: {
    position: "absolute",
    right: -6,
    bottom: -6,
    borderRadius: 14,
    backgroundColor: palette.blue,
    borderWidth: 2,
    borderColor: palette.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  heroInfo: { flex: 1, minWidth: 0 },
  name: {
    fontFamily: "LilitaOne_400Regular",
    color: palette.goldBright,
  },
  badgeRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  badge: {
    borderRadius: 6,
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 1,
  },
  badgeText: {
    fontFamily: "Nunito_800ExtraBold",
    color: "#FFFFFF",
    letterSpacing: 1,
  },
  meta: {
    fontFamily: "Nunito_700Bold",
    color: "#B9CBF5",
  },
  codeCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 14,
    backgroundColor: "rgba(244,247,255,0.96)",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  codeLeft: { flex: 1, minWidth: 0 },
  codeLabel: {
    fontFamily: "Nunito_800ExtraBold",
    color: "#5B6B8C",
    letterSpacing: 1.4,
  },
  codeValue: {
    fontFamily: "LilitaOne_400Regular",
    letterSpacing: 2,
    color: palette.blueDark,
  },
  codeBtn: {
    minWidth: 78,
    borderRadius: 10,
    backgroundColor: palette.blue,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  codeBtnText: {
    fontFamily: "Nunito_800ExtraBold",
    color: "#FFFFFF",
    letterSpacing: 0.8,
  },
  section: { paddingTop: 16 },
  sectionTitle: {
    fontFamily: "Nunito_800ExtraBold",
    color: "#9CC2FF",
    letterSpacing: 1.6,
    marginBottom: 8,
  },
  statGrid: { flexDirection: "row", flexWrap: "wrap" },
  statTile: {
    width: "31.5%",
    borderRadius: 12,
    borderWidth: 1.6,
    backgroundColor: "rgba(6,20,43,0.6)",
    alignItems: "center",
  },
  statValue: { fontFamily: "LilitaOne_400Regular" },
  statLabel: {
    fontFamily: "Nunito_800ExtraBold",
    color: "#B9CBF5",
    letterSpacing: 0.6,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    backgroundColor: "rgba(6,20,43,0.6)",
    paddingVertical: 10,
  },
  infoCell: { flex: 1, alignItems: "center" },
  infoDivider: { width: 1, alignSelf: "stretch", backgroundColor: "#24457F" },
  infoValue: { fontFamily: "LilitaOne_400Regular", color: "#FFFFFF" },
  infoLabel: {
    fontFamily: "Nunito_800ExtraBold",
    color: "#B9CBF5",
    letterSpacing: 0.6,
  },
  pendingLine: {
    marginTop: 8,
    fontFamily: "Nunito_700Bold",
    color: "#9CC2FF",
  },
  notice: {
    marginTop: 8,
    fontFamily: "Nunito_800ExtraBold",
    color: "#FFE9A8",
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    borderWidth: 2,
    borderColor: "#DFE7F5",
  },
  primaryBtnText: { flex: 1, minWidth: 0 },
  primaryTitle: {
    fontFamily: "Nunito_800ExtraBold",
    color: "#1F2B45",
  },
  primarySub: {
    fontFamily: "Nunito_700Bold",
    color: "#5B6B8C",
  },
  rowList: {
    borderRadius: 14,
    backgroundColor: "rgba(6,20,43,0.6)",
    borderWidth: 1,
    borderColor: "#24457F",
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#24457F",
  },
  rowText: {
    fontFamily: "Nunito_800ExtraBold",
    color: "#FFFFFF",
  },
  rowDanger: { color: "#FF9AA5" },
  rowHint: { fontFamily: "Nunito_700Bold", color: "#9CC2FF" },
  btn: {
    flexGrow: 1,
    flexBasis: "46%",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  btnGold: { backgroundColor: "#F5B82E" },
  btnGreen: { backgroundColor: "#22A858" },
  btnMuted: { backgroundColor: "#1B3E79" },
  btnText: {
    fontFamily: "Nunito_800ExtraBold",
    color: "#FFFFFF",
  },
  sheetBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(4,12,30,0.72)",
  },
  sheet: {
    backgroundColor: "#0F2A5C",
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 2,
    borderColor: "#F5B82E",
    padding: 18,
    gap: 10,
  },
  sheetTitle: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 22,
    color: "#FFFFFF",
    textAlign: "center",
  },
  sheetBody: {
    fontFamily: "Nunito_700Bold",
    fontSize: 12.5,
    color: "#B9CBF5",
    textAlign: "center",
  },
  fieldLabel: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 11,
    color: "#B9CBF5",
    letterSpacing: 1,
  },
  paletteLabel: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 11,
    color: "#B9CBF5",
    letterSpacing: 1,
  },
  paletteRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  swatch: { width: 30, height: 30, borderRadius: 15, borderWidth: 3 },
  googleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
  },
  googleText: {
    fontFamily: "Nunito_800ExtraBold",
    color: "#1F2B45",
  },
  orLine: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 10.5,
    color: "#9CC2FF",
    letterSpacing: 1.4,
    textAlign: "center",
  },
  error: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 12,
    color: "#FF9AA5",
    textAlign: "center",
  },
  sheetButtons: { flexDirection: "row", gap: 10 },
  sheetBtn: { flex: 1, flexBasis: 0, height: 44 },
});
