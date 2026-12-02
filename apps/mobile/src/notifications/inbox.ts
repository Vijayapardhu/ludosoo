/**
 * Local notification centre.
 *
 * The authoritative server pushes friend requests, friend-accepted changes,
 * match invites and match results over the live session; those pushes are
 * turned into entries here and kept on the device so the Notifications screen
 * still has history after a restart. Unread entries drive the Home badge.
 *
 * Entries are deduplicated by `dedupeKey`, so replaying the same server state
 * (reconnect, resync, app restart) never duplicates a row.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "ludo.notifications.v1";
/** Keep the list short enough to stay fast; older entries drop off. */
const MAX_ENTRIES = 60;

export type NotificationKind =
  | "friend_request"
  | "friend_accepted"
  | "match_invite"
  | "match_result"
  | "system";

export type NotificationData = {
  /** friend_request */
  readonly requestId?: string;
  readonly uid?: string;
  /** friend_accepted / match_invite / match_result */
  readonly name?: string;
  readonly roomId?: string;
  readonly placement?: number;
  readonly players?: number;
};

export type NotificationEntry = {
  readonly id: string;
  readonly kind: NotificationKind;
  readonly title: string;
  readonly body: string;
  readonly createdAt: number;
  readonly read: boolean;
  /** An action (join, accept) was taken from this entry; hide its buttons. */
  readonly resolved?: boolean;
  readonly dedupeKey: string;
  readonly data?: NotificationData;
};

export type NewNotification = {
  readonly kind: NotificationKind;
  readonly title: string;
  readonly body: string;
  readonly dedupeKey: string;
  readonly data?: NotificationData;
};

let entries: NotificationEntry[] = [];
let loaded = false;
const listeners = new Set<(next: readonly NotificationEntry[]) => void>();

function publish(next: NotificationEntry[]): void {
  entries = next;
  for (const listener of listeners) listener(entries);
}

function persist(): void {
  void AsyncStorage.setItem(
    KEY,
    JSON.stringify(entries.slice(0, MAX_ENTRIES)),
  ).catch(() => {
    // best effort: losing history never blocks the game
  });
}

function isEntry(value: unknown): value is NotificationEntry {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.kind === "string" &&
    typeof v.title === "string" &&
    typeof v.body === "string" &&
    typeof v.createdAt === "number" &&
    typeof v.read === "boolean" &&
    typeof v.dedupeKey === "string"
  );
}

/** Load the stored inbox once; safe to call repeatedly. */
export async function loadNotifications(): Promise<
  readonly NotificationEntry[]
> {
  if (loaded) return entries;
  loaded = true;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        publish(parsed.filter(isEntry).slice(0, MAX_ENTRIES));
      }
    }
  } catch {
    // unreadable store: start empty
  }
  return entries;
}

export function getNotifications(): readonly NotificationEntry[] {
  return entries;
}

export function unreadCount(list: readonly NotificationEntry[]): number {
  return list.reduce((count, entry) => (entry.read ? count : count + 1), 0);
}

/**
 * Add one notification. Duplicate `dedupeKey` refreshes the existing entry
 * (so a re-sent request moves it back to unread) instead of adding a row.
 */
export function pushNotification(entry: NewNotification): void {
  const existing = entries.find((e) => e.dedupeKey === entry.dedupeKey);
  const next: NotificationEntry = {
    id:
      existing?.id ??
      `n_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    kind: entry.kind,
    title: entry.title,
    body: entry.body,
    createdAt: Date.now(),
    read: false,
    dedupeKey: entry.dedupeKey,
    ...(entry.data ? { data: entry.data } : {}),
  };
  const rest = entries.filter((e) => e.dedupeKey !== entry.dedupeKey);
  publish([next, ...rest].slice(0, MAX_ENTRIES));
  persist();
}

export function markRead(id: string): void {
  if (!entries.some((e) => e.id === id && !e.read)) return;
  publish(entries.map((e) => (e.id === id ? { ...e, read: true } : e)));
  persist();
}

/** Mark everything read, or only entries matching a dedupe prefix. */
export function markAllRead(prefix?: string): void {
  const matches = (e: NotificationEntry) =>
    !prefix || e.dedupeKey.startsWith(prefix);
  if (!entries.some((e) => !e.read && matches(e))) return;
  publish(
    entries.map((e) => (e.read || !matches(e) ? e : { ...e, read: true })),
  );
  persist();
}

export function removeNotification(id: string): void {
  publish(entries.filter((e) => e.id !== id));
  persist();
}

/** Close an entry's action (joined an invite, handled a request). */
export function resolveNotification(id: string): void {
  if (!entries.some((e) => e.id === id && !e.resolved)) return;
  publish(
    entries.map((e) =>
      e.id === id ? { ...e, read: true, resolved: true } : e,
    ),
  );
  persist();
}

/**
 * Mark every invite for one room resolved, so no other row keeps offering a
 * join for a room this player already entered.
 */
export function resolveInvitesForRoom(roomId: string): void {
  const target = roomId.trim();
  if (!target) return;
  const matches = (e: NotificationEntry) =>
    e.kind === "match_invite" && e.data?.roomId === target && !e.resolved;
  if (!entries.some(matches)) return;
  publish(
    entries.map((e) => (matches(e) ? { ...e, read: true, resolved: true } : e)),
  );
  persist();
}

/**
 * Drop friend-request entries whose request no longer exists on the server
 * (accepted, declined elsewhere, or withdrawn) so the Accept button never
 * points at a dead request. History of other kinds is untouched.
 */
export function pruneFriendRequests(activeRequestIds: readonly string[]): void {
  const active = new Set(activeRequestIds);
  const keep = entries.filter(
    (e) =>
      e.kind !== "friend_request" ||
      (e.data?.requestId ? active.has(e.data.requestId) : false),
  );
  if (keep.length === entries.length) return;
  publish(keep);
  persist();
}

export function clearNotifications(): void {
  if (entries.length === 0) return;
  publish([]);
  persist();
}

export function subscribeNotifications(
  listener: (next: readonly NotificationEntry[]) => void,
): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Relative timestamp label for the list ("just now", "12m", "2d"). */
export function timeAgo(createdAt: number, now = Date.now()): string {
  const seconds = Math.max(0, Math.floor((now - createdAt) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "yesterday" : `${days}d ago`;
}
