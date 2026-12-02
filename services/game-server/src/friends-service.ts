/**
 * Friend workflows on the authoritative game server (Firebase Spark has no
 * Cloud Functions — ADR-0011). Durable state lives in Firestore via
 * `@ludo/firebase`; live delivery + presence use the gameplay WebSocket.
 *
 * The server is the only writer: no client-supplied uid is trusted, presence
 * comes from the live connection table, and an invite is only accepted into a
 * room the inviter is actually seated in.
 */
import {
  areFriends,
  FriendError,
  getFriendState,
  getUserProfile,
  listFriendUids,
  removeFriend,
  respondFriendRequest,
  sendFriendRequest,
  type FriendState,
} from "@ludo/firebase";
import type { MatchState } from "@ludo/game-engine";
import { notifyUser } from "./push-service.js";
import type {
  FriendEntry,
  FriendPresenceStatus,
  FriendResult,
  FriendSnapshot,
  WireMessage,
} from "./protocol.js";

export interface FriendDeps {
  /** Deliver one protocol message to every live socket of `uid`. */
  readonly send: (uid: string, payload: WireMessage) => boolean;
  /** Live presence for `uid` (online / playing / offline). */
  readonly presence: (uid: string) => FriendPresenceStatus;
  /** Authoritative room lookup for an inviter; null when not a member. */
  readonly room: (roomId: string, uid: string) => { state: MatchState } | null;
  /** Display name for the inviting user. */
  readonly name: (uid: string) => Promise<string>;
}

function failure(action: FriendResult["action"], err: unknown): FriendResult {
  if (err instanceof FriendError) {
    return { type: "friend.result", ok: false, action, failure: err.code };
  }
  return {
    type: "friend.result",
    ok: false,
    action,
    failure: "internal",
    message: err instanceof Error ? err.message : "friend request failed",
  };
}

export class FriendsService {
  constructor(private readonly deps: FriendDeps) {}

  private toSnapshot(state: FriendState): FriendSnapshot {
    const withPresence = (entry: {
      uid: string;
      displayName: string;
      avatarId: string | null;
    }): FriendEntry => ({
      uid: entry.uid,
      displayName: entry.displayName,
      avatarId: entry.avatarId,
      status: this.deps.presence(entry.uid),
    });
    return {
      type: "friend.state",
      code: state.code,
      friends: state.friends.map(withPresence),
      incoming: state.incoming,
      outgoing: state.outgoing,
    };
  }

  /** Current friend surface for one user. */
  async snapshot(uid: string): Promise<FriendSnapshot> {
    return this.toSnapshot(await getFriendState(uid));
  }

  /** Push the authoritative snapshot to a user if they are connected. */
  async push(uid: string): Promise<void> {
    try {
      this.deps.send(uid, await this.snapshot(uid));
    } catch (err) {
      console.error(
        JSON.stringify({
          msg: "friend_state_push_failed",
          uid,
          err: (err as Error).message,
        }),
      );
    }
  }

  /** Push to both sides of a relationship change. */
  async pushBoth(a: string, b: string): Promise<void> {
    await Promise.all([this.push(a), this.push(b)]);
  }

  async sync(uid: string): Promise<FriendResult> {
    try {
      this.deps.send(uid, await this.snapshot(uid));
      return { type: "friend.result", ok: true, action: "sync" };
    } catch (err) {
      return failure("sync", err);
    }
  }

  async request(uid: string, code: string): Promise<FriendResult> {
    try {
      const result = await sendFriendRequest(uid, code);
      await this.pushBoth(uid, result.targetUid);
      const senderName = await this.deps.name(uid);
      void notifyUser(result.targetUid, {
        title: `${senderName} wants to be friends`,
        body: "Open LudoSoo to accept or decline.",
        data: {
          kind: "friend_request",
          requestId: `${uid}_${result.targetUid}`,
          uid,
          name: senderName,
        },
      });
      return {
        type: "friend.result",
        ok: true,
        action: "request",
        targetName: result.targetName,
        autoAccepted: result.autoAccepted,
      };
    } catch (err) {
      return failure("request", err);
    }
  }

  async respond(
    uid: string,
    requestId: string,
    accept: boolean,
  ): Promise<FriendResult> {
    try {
      const result = await respondFriendRequest(uid, requestId, accept);
      await this.pushBoth(uid, result.otherUid);
      if (result.accepted) {
        const accepterName = await this.deps.name(uid);
        void notifyUser(result.otherUid, {
          title: `${accepterName} accepted your friend request`,
          body: "They are on your friends list now.",
          data: { kind: "friend_accepted", uid, name: accepterName },
        });
      }
      return {
        type: "friend.result",
        ok: true,
        action: "respond",
        autoAccepted: result.accepted,
      };
    } catch (err) {
      return failure("respond", err);
    }
  }

  async remove(uid: string, otherUid: string): Promise<FriendResult> {
    try {
      await removeFriend(uid, otherUid);
      await this.pushBoth(uid, otherUid);
      return { type: "friend.result", ok: true, action: "remove" };
    } catch (err) {
      return failure("remove", err);
    }
  }

  /**
   * Invite a friend into a match. The inviter must be seated in the room so a
   * friend can never be pulled into a room the inviter does not own a seat in.
   */
  async invite(
    uid: string,
    targetUid: string,
    roomId: string,
  ): Promise<FriendResult> {
    try {
      if (!(await areFriends(uid, targetUid))) {
        return {
          type: "friend.result",
          ok: false,
          action: "invite",
          failure: "not_friends",
        };
      }
      const room = this.deps.room(roomId, uid);
      if (!room) {
        return {
          type: "friend.result",
          ok: false,
          action: "invite",
          failure: "not_in_room",
        };
      }
      const seatCount = room.state.players.length;
      const fromName = await this.deps.name(uid);
      const delivered = this.deps.send(targetUid, {
        type: "friend.invited",
        fromUid: uid,
        fromName,
        roomId,
        rulesetId: room.state.rulesetId,
        playerCount: seatCount,
      });
      // Push to the device either way: the app turns a foreground message into
      // an in-app notification, and a backgrounded app into a tray alert.
      void notifyUser(targetUid, {
        title: `${fromName} invited you to a match`,
        body: "Tap to take the open seat in their room.",
        data: {
          kind: "match_invite",
          roomId,
          fromUid: uid,
          fromName,
        },
      });
      return {
        type: "friend.result",
        ok: true,
        action: "invite",
        delivered,
      };
    } catch (err) {
      return failure("invite", err);
    }
  }

  /** Friend uids — used to push presence changes to the right sockets. */
  friendUids(uid: string): Promise<string[]> {
    return listFriendUids(uid);
  }

  /** Refresh presence for everyone who has `uid` as a friend. */
  async pushToFriends(uid: string): Promise<void> {
    try {
      const uids = await this.friendUids(uid);
      await Promise.all(uids.map((friendUid) => this.push(friendUid)));
    } catch {
      // presence refresh is best-effort; the next sync repairs it
    }
  }
}

/** Display name for a uid, falling back to "Player" for nameless profiles. */
export async function displayNameFor(uid: string): Promise<string> {
  try {
    const profile = await getUserProfile(uid);
    return profile?.displayName || "Player";
  } catch {
    return "Player";
  }
}
