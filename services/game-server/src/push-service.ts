/**
 * Device push (FCM) registry for the authoritative game server.
 *
 * The client registers its FCM token over the live WebSocket after sign-in
 * (`push.register`), so the server can wake that device when the player is not
 * in the app: friend requests, match invites, match results.
 *
 * Tokens live in memory only, keyed by verified uid. The client re-registers
 * on every connect, so a server restart self-heals; a dead token is dropped
 * the first time FCM rejects it.
 */
import { sendNotification } from "./notifications.js";

export type PushPayload = {
  readonly title: string;
  readonly body: string;
  readonly data?: Record<string, string>;
};

const tokensByUid = new Map<string, Set<string>>();

export function registerPushToken(uid: string, token: string): void {
  const clean = token.trim();
  if (!clean) return;
  const set = tokensByUid.get(uid) ?? new Set<string>();
  set.add(clean);
  tokensByUid.set(uid, set);
}

export function pushTokensFor(uid: string): readonly string[] {
  return [...(tokensByUid.get(uid) ?? [])];
}

/** Forget a token that FCM rejected (uninstalled app, rotated token). */
export function dropPushToken(uid: string, token: string): void {
  const set = tokensByUid.get(uid);
  if (!set) return;
  set.delete(token);
  if (set.size === 0) tokensByUid.delete(uid);
}

/**
 * Best-effort push to every device of one user. Never throws: a failed push
 * must not affect gameplay or the caller's response.
 */
export async function notifyUser(
  uid: string,
  payload: PushPayload,
): Promise<void> {
  const tokens = pushTokensFor(uid);
  await Promise.all(
    tokens.map(async (token) => {
      const sent = await sendNotification(
        token,
        payload.title,
        payload.body,
        payload.data ?? {},
      );
      if (!sent) dropPushToken(uid, token);
    }),
  );
}
