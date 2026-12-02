import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The inbox store touches AsyncStorage, so every test gets a fresh module and
 * an in-memory AsyncStorage stand-in.
 */
const memory = new Map<string, string>();

vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: async (key: string) => memory.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      memory.set(key, value);
    },
    removeItem: async (key: string) => {
      memory.delete(key);
    },
  },
}));

type Inbox = typeof import("./inbox");

async function freshInbox(): Promise<Inbox> {
  vi.resetModules();
  return import("./inbox");
}

function request(id: string, name: string) {
  return {
    kind: "friend_request" as const,
    title: `${name} wants to be friends`,
    body: "Accept?",
    dedupeKey: `friend_request:${id}`,
    data: { requestId: id, name },
  };
}

describe("notification inbox", () => {
  beforeEach(() => {
    memory.clear();
  });

  it("adds entries newest first and counts unread", async () => {
    const inbox = await freshInbox();
    inbox.pushNotification(request("r1", "Asha"));
    inbox.pushNotification({
      kind: "match_result",
      title: "You won the match",
      body: "First place",
      dedupeKey: "match_result:room-1",
    });
    const list = inbox.getNotifications();
    expect(list).toHaveLength(2);
    expect(list[0]?.kind).toBe("match_result");
    expect(inbox.unreadCount(list)).toBe(2);
  });

  it("deduplicates by dedupeKey and marks the refreshed entry unread", async () => {
    const inbox = await freshInbox();
    inbox.pushNotification(request("r1", "Asha"));
    inbox.markAllRead();
    expect(inbox.unreadCount(inbox.getNotifications())).toBe(0);
    inbox.pushNotification(request("r1", "Asha"));
    expect(inbox.getNotifications()).toHaveLength(1);
    expect(inbox.unreadCount(inbox.getNotifications())).toBe(1);
  });

  it("marks only matching prefixes read", async () => {
    const inbox = await freshInbox();
    inbox.pushNotification(request("r1", "Asha"));
    inbox.pushNotification({
      kind: "match_invite",
      title: "Ben invited you",
      body: "Join",
      dedupeKey: "match_invite:room-9:u1",
    });
    inbox.markAllRead("friend_request:");
    const list = inbox.getNotifications();
    expect(list.find((e) => e.kind === "friend_request")?.read).toBe(true);
    expect(list.find((e) => e.kind === "match_invite")?.read).toBe(false);
  });

  it("prunes request entries that are no longer pending", async () => {
    const inbox = await freshInbox();
    inbox.pushNotification(request("r1", "Asha"));
    inbox.pushNotification(request("r2", "Ben"));
    inbox.pruneFriendRequests(["r2"]);
    const list = inbox.getNotifications();
    expect(list.map((e) => e.data?.requestId)).toEqual(["r2"]);
  });

  it("resolves an invite once joined so its buttons close", async () => {
    const inbox = await freshInbox();
    inbox.pushNotification({
      kind: "match_invite",
      title: "Ben invited you",
      body: "Join",
      dedupeKey: "match_invite:room-9:u1",
      data: { roomId: "room-9", name: "Ben" },
    });
    const id = inbox.getNotifications()[0]?.id ?? "";
    inbox.resolveNotification(id);
    const entry = inbox.getNotifications()[0];
    expect(entry?.resolved).toBe(true);
    expect(entry?.read).toBe(true);
    // A re-sent invite reopens the action instead of staying closed.
    inbox.pushNotification({
      kind: "match_invite",
      title: "Ben invited you",
      body: "Join",
      dedupeKey: "match_invite:room-9:u1",
      data: { roomId: "room-9", name: "Ben" },
    });
    expect(inbox.getNotifications()[0]?.resolved).toBeUndefined();
  });

  it("resolves every invite for one room when that room is joined", async () => {
    const inbox = await freshInbox();
    inbox.pushNotification({
      kind: "match_invite",
      title: "Ben invited you",
      body: "Join",
      dedupeKey: "match_invite:room-9:u1",
      data: { roomId: "room-9" },
    });
    inbox.pushNotification({
      kind: "match_invite",
      title: "Ben invited you again",
      body: "Join",
      dedupeKey: "match_invite:room-9:u2",
      data: { roomId: "room-9" },
    });
    inbox.pushNotification({
      kind: "match_invite",
      title: "Cy invited you",
      body: "Join",
      dedupeKey: "match_invite:room-10:u3",
      data: { roomId: "room-10" },
    });
    inbox.resolveInvitesForRoom("room-9");
    const byRoom = (roomId: string) =>
      inbox
        .getNotifications()
        .filter((e) => e.data?.roomId === roomId)
        .map((e) => e.resolved ?? false);
    expect(byRoom("room-9")).toEqual([true, true]);
    expect(byRoom("room-10")).toEqual([false]);
  });

  it("persists across reloads", async () => {
    const first = await freshInbox();
    first.pushNotification(request("r1", "Asha"));
    // loadNotifications writes on push; a fresh module reads the same store.
    const second = await freshInbox();
    const list = await second.loadNotifications();
    expect(list).toHaveLength(1);
    expect(list[0]?.title).toBe("Asha wants to be friends");
  });

  it("formats relative times", async () => {
    const inbox = await freshInbox();
    const now = Date.now();
    expect(inbox.timeAgo(now - 5_000, now)).toBe("just now");
    expect(inbox.timeAgo(now - 5 * 60_000, now)).toBe("5m ago");
    expect(inbox.timeAgo(now - 3 * 3_600_000, now)).toBe("3h ago");
    expect(inbox.timeAgo(now - 2 * 86_400_000, now)).toBe("2d ago");
  });
});
