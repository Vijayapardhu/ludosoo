import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  serializeMatch,
  deserializeMatch,
  type MatchState,
} from "@ludo/game-engine";

const KEY = "passnplay.savedGames.v1";

export type SavedGame = {
  id: string; // default DDMMYY-HH:MM, user-editable
  savedAt: string; // ISO
  label?: string;
  matchStateJson: string; // serializeMatch output
  playerNames: string[];
};

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

/** Default save identifier: DDMMYY-HH:MM */
export function defaultSaveId(d: Date = new Date()): string {
  const dd = pad(d.getDate());
  const mm = pad(d.getMonth() + 1);
  const yy = pad(d.getFullYear() % 100);
  const hh = pad(d.getHours());
  const mi = pad(d.getMinutes());
  return `${dd}${mm}${yy}-${hh}:${mi}`;
}

export async function listSavedGames(): Promise<SavedGame[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as SavedGame[];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export async function saveGame(
  game: Omit<SavedGame, "savedAt">,
): Promise<SavedGame[]> {
  const list = await listSavedGames();
  const entry: SavedGame = { ...game, savedAt: new Date().toISOString() };
  const next = [entry, ...list.filter((g) => g.id !== entry.id)];
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

export async function deleteSavedGame(id: string): Promise<SavedGame[]> {
  const list = await listSavedGames();
  const next = list.filter((g) => g.id !== id);
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

export function serializeMatchForSave(state: MatchState): string {
  return serializeMatch(state);
}

export function parseSavedMatch(json: string): MatchState | null {
  try {
    const result = deserializeMatch(json);
    return result.ok ? result.value : null;
  } catch {
    return null;
  }
}
