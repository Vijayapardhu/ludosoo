/**
 * Player preferences kept on the device and applied to the live game.
 *
 * - sound   : game sound effects (dice, moves, capture, win ...)
 * - haptics : vibration feedback
 * - alerts  : in-app pop-ups (friend invites, leave-a-match confirmations)
 *
 * Settings changes take effect immediately and survive restarts.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { setHapticsEnabled, setSoundEnabled } from "../game/sound";

const KEY = "ludo.preferences.v1";

export type Preferences = {
  readonly sound: boolean;
  readonly haptics: boolean;
  readonly alerts: boolean;
};

export const DEFAULT_PREFERENCES: Preferences = {
  sound: true,
  haptics: true,
  alerts: true,
};

let current: Preferences = DEFAULT_PREFERENCES;
const listeners = new Set<(next: Preferences) => void>();

function apply(next: Preferences): void {
  setSoundEnabled(next.sound);
  setHapticsEnabled(next.haptics);
}

function publish(next: Preferences): void {
  current = next;
  apply(next);
  for (const listener of listeners) listener(next);
}

export function getPreferences(): Preferences {
  return current;
}

/** Read the stored preferences and apply them (safe to call once at startup). */
export async function loadPreferences(): Promise<Preferences> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) {
      publish(current);
      return current;
    }
    const parsed = JSON.parse(raw) as Partial<Preferences>;
    const next: Preferences = {
      sound:
        typeof parsed.sound === "boolean"
          ? parsed.sound
          : DEFAULT_PREFERENCES.sound,
      haptics:
        typeof parsed.haptics === "boolean"
          ? parsed.haptics
          : DEFAULT_PREFERENCES.haptics,
      alerts:
        typeof parsed.alerts === "boolean"
          ? parsed.alerts
          : DEFAULT_PREFERENCES.alerts,
    };
    publish(next);
    return next;
  } catch {
    publish(current);
    return current;
  }
}

/** Update one preference: applies immediately, notifies, persists. */
export function setPreference<K extends keyof Preferences>(
  key: K,
  value: Preferences[K],
): void {
  if (current[key] === value) return;
  const next: Preferences = { ...current, [key]: value };
  publish(next);
  void AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {
    // best effort: a failed write only means the choice is asked again later
  });
}

export function subscribePreferences(
  listener: (next: Preferences) => void,
): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
