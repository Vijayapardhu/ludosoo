/**
 * RTDB presence client helpers (Sprint 2.3) — Firebase JS SDK (`firebase/database`).
 * Used by the game server (authoritative) and later mobile clients. Presence node shape:
 * users/{uid}/presence/{uid} — connectionState + lastSeenAt.
 */
import { get, ref, set, type Database } from "firebase/database";

export type PresenceConnectionState = "online" | "offline";

export interface PresenceState {
  connectionState: PresenceConnectionState;
  lastSeenAt: number;
}

const PRESENCE_KEY = "presence";

export async function writePresence(
  database: Database,
  uid: string,
  state: PresenceConnectionState,
  lastSeenAt: number = Date.now(),
): Promise<void> {
  const presenceRef = ref(database, `presence/${uid}`);
  await set(presenceRef, {
    [PRESENCE_KEY]: { connectionState: state, lastSeenAt },
  });
}

export async function readPresence(
  database: Database,
  uid: string,
): Promise<PresenceState | null> {
  const presenceRef = ref(database, `presence/${uid}`);
  const snap = await get(presenceRef);
  if (!snap.exists()) return null;
  const v = snap.val() as { connectionState?: string; lastSeenAt?: number };
  if (v.connectionState === undefined || v.lastSeenAt === undefined)
    return null;
  return {
    connectionState: v.connectionState as PresenceConnectionState,
    lastSeenAt: v.lastSeenAt,
  };
}
