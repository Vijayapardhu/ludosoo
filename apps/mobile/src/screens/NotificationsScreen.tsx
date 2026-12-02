import React, { useEffect, useMemo, useState } from "react";
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { BottomNav } from "../components/BottomNav";
import { GameBackground } from "../components/game/GameBackground";
import { GameSession } from "../ws/GameSession";
import {
  clearNotifications,
  getNotifications,
  loadNotifications,
  markAllRead,
  markRead,
  removeNotification,
  resolveNotification,
  subscribeNotifications,
  timeAgo,
  unreadCount,
  type NotificationEntry,
  type NotificationKind,
} from "../notifications/inbox";
import { palette, useDesignScale } from "../theme";

type Props = {
  onBack: () => void;
  onHome?: () => void;
  onFriends?: () => void;
  onProfile?: () => void;
  onOpenFriends: () => void;
  onJoinRoom: (roomId: string) => void;
};

const KIND_META: Record<
  NotificationKind,
  { label: string; color: string; tint: string }
> = {
  friend_request: { label: "FRIEND", color: "#7CE3A1", tint: "#123A2A" },
  friend_accepted: { label: "FRIEND", color: "#7CE3A1", tint: "#123A2A" },
  match_invite: { label: "INVITE", color: "#FFD34D", tint: "#3A2E0C" },
  match_result: { label: "RESULT", color: "#9CC2FF", tint: "#12244A" },
  system: { label: "NEWS", color: "#C7A8FF", tint: "#241A3F" },
};

function KindGlyph({
  kind,
  size,
  color,
}: {
  kind: NotificationKind;
  size: number;
  color: string;
}): React.ReactElement {
  if (kind === "friend_request" || kind === "friend_accepted") {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Circle cx="9" cy="8" r="3.4" stroke={color} strokeWidth={2} />
        <Path
          d="M3 20c0-3.6 2.7-5.6 6-5.6s6 2 6 5.6"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
        />
        <Path
          d="M17 7v6M14 10h6"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
        />
      </Svg>
    );
  }
  if (kind === "match_invite") {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Rect
          x="3"
          y="5"
          width="18"
          height="14"
          rx="2.5"
          stroke={color}
          strokeWidth={2}
        />
        <Path
          d="M3 7.5l9 6.5 9-6.5"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }
  if (kind === "match_result") {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d="M7 4h10v5a5 5 0 0 1-10 0zM12 14v4M8 20h8"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth={2} />
      <Path
        d="M12 8v5M12 16h.01"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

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

function groupLabel(createdAt: number, now: number): string {
  const days = Math.floor((now - createdAt) / 86_400_000);
  if (days <= 0) return "TODAY";
  if (days === 1) return "YESTERDAY";
  if (days < 7) return "THIS WEEK";
  return "EARLIER";
}

export function NotificationsScreen({
  onBack,
  onHome,
  onFriends,
  onProfile,
  onOpenFriends,
  onJoinRoom,
}: Props): React.ReactNode {
  const design = useDesignScale();
  const { width, height } = useWindowDimensions();
  const s = Math.min(width / 390, 1.4);
  const S = (n: number) => n * s;

  const [entries, setEntries] =
    useState<readonly NotificationEntry[]>(getNotifications());
  const [now, setNow] = useState(Date.now());
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    void loadNotifications().then((list) => {
      if (!cancelled) setEntries(list);
    });
    const unsubscribe = subscribeNotifications(setEntries);
    const tick = setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      cancelled = true;
      unsubscribe();
      clearInterval(tick);
    };
  }, []);

  const unread = unreadCount(entries);

  const grouped = useMemo(() => {
    const groups: Array<{ label: string; items: NotificationEntry[] }> = [];
    for (const entry of entries) {
      const label = groupLabel(entry.createdAt, now);
      const last = groups[groups.length - 1];
      if (last && last.label === label) last.items.push(entry);
      else groups.push({ label, items: [entry] });
    }
    return groups;
  }, [entries, now]);

  const respond = (entry: NotificationEntry, accept: boolean) => {
    const requestId = entry.data?.requestId;
    if (!requestId) return;
    GameSession.respondFriend(requestId, accept);
    markRead(entry.id);
    removeNotification(entry.id);
    setNotice(
      accept
        ? `You accepted ${entry.data?.name ?? "the request"} - they are on your friends list`
        : `You declined ${entry.data?.name ?? "the request"}`,
    );
  };

  const join = (entry: NotificationEntry) => {
    const roomId = entry.data?.roomId;
    if (!roomId) return;
    resolveNotification(entry.id);
    onJoinRoom(roomId);
  };

  const tabBarHeight = S(84);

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
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.kicker, { fontSize: S(10) }]}>
                YOUR ACTIVITY
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: S(8),
                }}
              >
                <Text style={[styles.title, { fontSize: S(30) }]}>
                  Notifications
                </Text>
                {unread > 0 ? (
                  <View
                    style={[
                      styles.unreadChip,
                      { paddingHorizontal: S(9), paddingVertical: S(2) },
                    ]}
                  >
                    <Text style={[styles.unreadChipText, { fontSize: S(12) }]}>
                      {unread} NEW
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.subtitle, { fontSize: S(12) }]}>
                Friend requests, match invites and results - all in one place.
              </Text>
            </View>
            <TouchableOpacity
              onPress={onBack}
              accessibilityLabel="Close notifications"
              style={[
                styles.closeBtn,
                { width: S(40), height: S(40), borderRadius: S(20) },
              ]}
            >
              <BackArrow size={S(22)} />
            </TouchableOpacity>
          </View>

          {entries.length > 0 ? (
            <View
              style={[
                styles.toolbar,
                { marginHorizontal: S(16), marginTop: S(12) },
              ]}
            >
              <TouchableOpacity
                style={[styles.toolBtn, { height: S(36) }]}
                onPress={() => markAllRead()}
                disabled={unread === 0}
              >
                <Text
                  style={[
                    styles.toolBtnText,
                    { fontSize: S(12), opacity: unread === 0 ? 0.45 : 1 },
                  ]}
                >
                  MARK ALL READ
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.toolBtn, styles.toolBtnGhost, { height: S(36) }]}
                onPress={() => {
                  clearNotifications();
                  setNotice("Notifications cleared");
                }}
              >
                <Text style={[styles.toolBtnText, { fontSize: S(12) }]}>
                  CLEAR
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {notice ? (
            <Text
              style={[
                styles.notice,
                { fontSize: S(12), marginHorizontal: S(16), marginTop: S(10) },
              ]}
            >
              {notice}
            </Text>
          ) : null}

          {entries.length === 0 ? (
            <View style={[styles.empty, { marginTop: S(46) }]}>
              <View
                style={[
                  styles.emptyIcon,
                  { width: S(86), height: S(86), borderRadius: S(43) },
                ]}
              >
                <KindGlyph
                  kind="match_invite"
                  size={S(40)}
                  color={palette.goldBright}
                />
              </View>
              <Text style={[styles.emptyTitle, { fontSize: S(21) }]}>
                All quiet
              </Text>
              <Text style={[styles.emptyBody, { fontSize: S(12.5) }]}>
                Friend requests, match invites and your results land here.
              </Text>
              <TouchableOpacity
                style={[styles.emptyBtn, { height: S(46), marginTop: S(18) }]}
                onPress={onOpenFriends}
              >
                <Text style={[styles.emptyBtnText, { fontSize: S(14) }]}>
                  FIND FRIENDS
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            grouped.map((group) => (
              <View
                key={group.label}
                style={{ marginTop: S(16), paddingHorizontal: S(16) }}
              >
                <Text style={[styles.groupLabel, { fontSize: S(11) }]}>
                  {group.label}
                </Text>
                {group.items.map((entry) => {
                  const meta = KIND_META[entry.kind];
                  const isRequest = entry.kind === "friend_request";
                  const isInvite = entry.kind === "match_invite";
                  return (
                    <View
                      key={entry.id}
                      style={[
                        styles.row,
                        {
                          padding: S(12),
                          marginBottom: S(8),
                          borderColor: entry.read ? "#24457F" : meta.color,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.iconWrap,
                          {
                            width: S(40),
                            height: S(40),
                            borderRadius: S(12),
                            backgroundColor: meta.tint,
                          },
                        ]}
                      >
                        <KindGlyph
                          kind={entry.kind}
                          size={S(22)}
                          color={meta.color}
                        />
                      </View>

                      <View style={styles.rowBody}>
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: S(6),
                          }}
                        >
                          <Text
                            style={[
                              styles.rowTag,
                              { fontSize: S(9), color: meta.color },
                            ]}
                          >
                            {meta.label}
                          </Text>
                          <Text style={[styles.rowTime, { fontSize: S(10) }]}>
                            {timeAgo(entry.createdAt, now)}
                          </Text>
                          {!entry.read ? (
                            <View
                              style={[
                                styles.dot,
                                { width: S(7), height: S(7) },
                              ]}
                            />
                          ) : null}
                        </View>
                        <Text
                          style={[
                            styles.rowTitle,
                            {
                              fontSize: S(14),
                              fontWeight: entry.read ? "700" : "800",
                            },
                          ]}
                          numberOfLines={2}
                        >
                          {entry.title}
                        </Text>
                        <Text
                          style={[styles.rowBodyText, { fontSize: S(11.5) }]}
                          numberOfLines={2}
                        >
                          {entry.body}
                        </Text>

                        {isRequest ? (
                          <View style={[styles.actions, { gap: S(8) }]}>
                            <TouchableOpacity
                              style={[
                                styles.actionBtn,
                                styles.acceptBtn,
                                { height: S(34) },
                              ]}
                              onPress={() => respond(entry, true)}
                            >
                              <Text
                                style={[styles.actionText, { fontSize: S(12) }]}
                              >
                                ACCEPT
                              </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={[
                                styles.actionBtn,
                                styles.declineBtn,
                                { height: S(34) },
                              ]}
                              onPress={() => respond(entry, false)}
                            >
                              <Text
                                style={[styles.actionText, { fontSize: S(12) }]}
                              >
                                DECLINE
                              </Text>
                            </TouchableOpacity>
                          </View>
                        ) : isInvite ? (
                          entry.resolved ? (
                            <View
                              style={[styles.actions, { gap: S(8) }]}
                              accessible
                              accessibilityLabel="Joined the room"
                            >
                              <Text
                                style={[
                                  styles.actionText,
                                  {
                                    fontSize: S(11.5),
                                    color: "#9CC2FF",
                                  },
                                ]}
                              >
                                JOINED - see you on the board
                              </Text>
                            </View>
                          ) : (
                            <View style={[styles.actions, { gap: S(8) }]}>
                              <TouchableOpacity
                                style={[
                                  styles.actionBtn,
                                  styles.acceptBtn,
                                  { height: S(34) },
                                ]}
                                onPress={() => join(entry)}
                              >
                                <Text
                                  style={[
                                    styles.actionText,
                                    { fontSize: S(12) },
                                  ]}
                                >
                                  JOIN ROOM
                                </Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={[
                                  styles.actionBtn,
                                  styles.declineBtn,
                                  { height: S(34) },
                                ]}
                                onPress={() => {
                                  removeNotification(entry.id);
                                  setNotice("Invite dismissed");
                                }}
                              >
                                <Text
                                  style={[
                                    styles.actionText,
                                    { fontSize: S(12) },
                                  ]}
                                >
                                  DISMISS
                                </Text>
                              </TouchableOpacity>
                            </View>
                          )
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            ))
          )}
        </ScrollView>

        <BottomNav
          active="home"
          artW={design.artW}
          tabBarHeight={tabBarHeight}
          onHome={onHome}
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
    alignItems: "flex-start",
    paddingTop: 18,
    gap: 10,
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
  subtitle: {
    marginTop: 4,
    fontFamily: "Nunito_700Bold",
    color: "#B9CBF5",
  },
  closeBtn: {
    backgroundColor: palette.blueDeep,
    borderWidth: 2,
    borderColor: palette.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  unreadChip: {
    borderRadius: 8,
    backgroundColor: palette.danger,
    borderWidth: 1.5,
    borderColor: "#FF9AA5",
  },
  unreadChipText: {
    fontFamily: "Nunito_800ExtraBold",
    color: "#FFFFFF",
    letterSpacing: 0.8,
  },
  toolbar: {
    flexDirection: "row",
    gap: 8,
  },
  toolBtn: {
    flex: 1,
    borderRadius: 10,
    backgroundColor: "#1B4BA8",
    borderWidth: 1.5,
    borderColor: palette.blueBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  toolBtnGhost: {
    backgroundColor: "rgba(6,20,43,0.6)",
    borderColor: "#24457F",
  },
  toolBtnText: {
    fontFamily: "Nunito_800ExtraBold",
    color: "#FFFFFF",
    letterSpacing: 1,
  },
  notice: {
    fontFamily: "Nunito_800ExtraBold",
    color: "#FFE9A8",
  },
  groupLabel: {
    fontFamily: "Nunito_800ExtraBold",
    color: "#9CC2FF",
    letterSpacing: 1.6,
    marginBottom: 8,
  },
  row: {
    flexDirection: "row",
    gap: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    backgroundColor: "rgba(6,20,43,0.66)",
  },
  iconWrap: { alignItems: "center", justifyContent: "center" },
  rowBody: { flex: 1, minWidth: 0 },
  rowTag: {
    fontFamily: "Nunito_800ExtraBold",
    letterSpacing: 1.2,
  },
  rowTime: {
    fontFamily: "Nunito_700Bold",
    color: "#8FA6D6",
  },
  dot: { borderRadius: 4, backgroundColor: palette.goldBright },
  rowTitle: {
    marginTop: 2,
    fontFamily: "Nunito_800ExtraBold",
    color: "#FFFFFF",
  },
  rowBodyText: {
    marginTop: 2,
    fontFamily: "Nunito_700Bold",
    color: "#B9CBF5",
  },
  actions: { flexDirection: "row", marginTop: 10 },
  actionBtn: {
    borderRadius: 9,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  acceptBtn: {
    backgroundColor: "#1E7A45",
    borderWidth: 1.5,
    borderColor: "#7CE3A1",
  },
  declineBtn: {
    backgroundColor: "rgba(6,20,43,0.9)",
    borderWidth: 1.5,
    borderColor: "#FF6B7A",
  },
  actionText: {
    fontFamily: "Nunito_800ExtraBold",
    color: "#FFFFFF",
    letterSpacing: 0.8,
  },
  empty: { alignItems: "center", paddingHorizontal: 30 },
  emptyIcon: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(6,20,43,0.7)",
    borderWidth: 2,
    borderColor: palette.gold,
  },
  emptyTitle: {
    marginTop: 14,
    fontFamily: "LilitaOne_400Regular",
    color: "#FFE9A8",
  },
  emptyBody: {
    marginTop: 6,
    textAlign: "center",
    fontFamily: "Nunito_700Bold",
    color: "#B9CBF5",
  },
  emptyBtn: {
    borderRadius: 12,
    paddingHorizontal: 24,
    backgroundColor: palette.goldDark,
    borderWidth: 2,
    borderColor: palette.goldBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyBtnText: {
    fontFamily: "Nunito_800ExtraBold",
    color: "#2B1A00",
    letterSpacing: 0.8,
  },
});
