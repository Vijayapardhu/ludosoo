/**
 * Local player profile (name + avatar) kept on the device.
 *
 * The display name is not a Firebase Auth field (guests have none), but it is
 * the public identity friends see, so it is persisted here and sent to the
 * authoritative server in `client.hello`.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "ludo.player.profile.v1";

export type LocalPlayerProfile = {
  readonly name: string;
  readonly avatarIndex: number;
};

export async function loadPlayerProfile(): Promise<LocalPlayerProfile | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalPlayerProfile>;
    const name = typeof parsed.name === "string" ? parsed.name.trim() : "";
    if (!name) return null;
    return {
      name,
      avatarIndex:
        typeof parsed.avatarIndex === "number" ? parsed.avatarIndex : 0,
    };
  } catch {
    return null;
  }
}

export async function savePlayerProfile(
  profile: LocalPlayerProfile,
): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(profile));
  } catch {
    // best-effort: a failed write only means the name is asked again later
  }
}
