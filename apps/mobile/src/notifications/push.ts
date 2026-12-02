/**
 * FCM device notifications.
 *
 * The server sends a notification + data payload for friend requests, accepted
 * requests, match invites and finished matches. Foreground messages are turned
 * into local inbox entries here (the OS only shows a tray notification when the
 * app is backgrounded); background messages run through the registered
 * background handler, so the inbox stays in sync either way.
 *
 * Dedupe keys mirror the WebSocket path in App.tsx, so a message that arrives
 * over both transports collapses into one row.
 */
import {
  AuthorizationStatus,
  getMessaging,
  getToken,
  onMessage,
  requestPermission,
  setBackgroundMessageHandler,
  subscribeToTopic,
  type RemoteMessage,
} from "@react-native-firebase/messaging";
import {
  pushNotification,
  type NewNotification,
  type NotificationKind,
} from "./inbox";
import type { AppUpdateView } from "../ws/GameSession";

const UPDATE_TOPIC = "updates";
const updateListeners = new Set<(update: AppUpdateView) => void>();

/** Subscribe this device to the app-update broadcast topic (best effort). */
export function ensureUpdateTopic(): void {
  try {
    void subscribeToTopic(getMessaging(), UPDATE_TOPIC);
  } catch {
    /* topic subscription is best effort; the launch check still works */
  }
}

/** Called when an `app_update` push arrives (foreground or background). */
export function onUpdatePush(
  listener: (update: AppUpdateView) => void,
): () => void {
  updateListeners.add(listener);
  return () => updateListeners.delete(listener);
}

function updateFrom(message: RemoteMessage): AppUpdateView | null {
  const data = message.data ?? {};
  if (data.kind !== "app_update") return null;
  const version = typeof data.version === "string" ? data.version : "";
  const versionCode = Number(data.versionCode) || 0;
  const url = typeof data.url === "string" ? data.url : "";
  if (!version || !url || versionCode <= 0) return null;
  return {
    version,
    versionCode,
    url,
    mirrorUrl: typeof data.mirrorUrl === "string" ? data.mirrorUrl : undefined,
    publishedAt: Date.now(),
  };
}

/** Ask for the Android 13 notification permission and return the FCM token. */
export async function requestPushToken(): Promise<string | null> {
  try {
    const instance = getMessaging();
    const status = await requestPermission(instance);
    if (
      status !== AuthorizationStatus.AUTHORIZED &&
      status !== AuthorizationStatus.PROVISIONAL
    ) {
      return null;
    }
    const token = await getToken(instance);
    return token && token.length > 0 ? token : null;
  } catch {
    return null;
  }
}

function entryFor(message: RemoteMessage): NewNotification | null {
  const data = message.data ?? {};
  const str = (value: unknown): string | undefined =>
    typeof value === "string" && value.length > 0 ? value : undefined;
  const kind = str(data.kind) as NotificationKind | undefined;
  const title = message.notification?.title ?? "LudoSoo";
  const body = message.notification?.body ?? "";

  switch (kind) {
    case "friend_request": {
      const requestId = str(data.requestId);
      const uid = str(data.uid);
      const name = str(data.name);
      return {
        kind,
        title,
        body,
        dedupeKey: `friend_request:${requestId ?? uid ?? ""}`,
        data: {
          ...(requestId ? { requestId } : {}),
          ...(uid ? { uid } : {}),
          ...(name ? { name } : {}),
        },
      };
    }
    case "friend_accepted": {
      const uid = str(data.uid);
      const name = str(data.name);
      return {
        kind,
        title,
        body,
        dedupeKey: `friend_accepted:${uid ?? ""}`,
        data: {
          ...(uid ? { uid } : {}),
          ...(name ? { name } : {}),
        },
      };
    }
    case "match_invite": {
      const roomId = str(data.roomId);
      const fromUid = str(data.fromUid);
      const name = str(data.fromName);
      return {
        kind,
        title,
        body,
        dedupeKey: `match_invite:${roomId ?? ""}:${fromUid ?? ""}`,
        data: {
          ...(roomId ? { roomId } : {}),
          ...(name ? { name } : {}),
        },
      };
    }
    case "match_result": {
      const roomId = str(data.roomId);
      const placement = Number(data.placement);
      const players = Number(data.players);
      return {
        kind,
        title,
        body,
        dedupeKey: `match_result:${roomId ?? "online"}`,
        data: {
          ...(Number.isFinite(placement) ? { placement } : {}),
          ...(Number.isFinite(players) ? { players } : {}),
        },
      };
    }
    default:
      return null;
  }
}

/** Store one remote message in the local inbox (deduped with WS entries). */
export function handleRemotePush(message: RemoteMessage): void {
  const update = updateFrom(message);
  if (update) {
    for (const listener of updateListeners) listener(update);
    return;
  }
  const entry = entryFor(message);
  if (entry) pushNotification(entry);
}

/**
 * Foreground listener: messages arrive here instead of the tray while the app
 * is open, so they become inbox rows. Returns an unsubscribe function.
 */
export function subscribeForegroundPush(): () => void {
  return onMessage(getMessaging(), (message) => {
    handleRemotePush(message);
  });
}

/** Must run at module scope (index.ts), before React renders. */
export function registerPushBackgroundHandler(): void {
  setBackgroundMessageHandler(getMessaging(), async (message) => {
    handleRemotePush(message);
  });
}
