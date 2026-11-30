import { createAudioPlayer, type AudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";

export type SfxKey = "dice" | "move" | "capture" | "win" | "turn";

const SOURCES: Record<SfxKey, number> = {
  dice: require("../../assets/sfx/dice.wav"),
  move: require("../../assets/sfx/move.wav"),
  capture: require("../../assets/sfx/capture.wav"),
  win: require("../../assets/sfx/win.wav"),
  turn: require("../../assets/sfx/turn.wav"),
};

const players = new Map<SfxKey, AudioPlayer>();
let soundEnabled = true;

function player(key: SfxKey): AudioPlayer | null {
  try {
    const existing = players.get(key);
    if (existing) return existing;
    const created = createAudioPlayer(SOURCES[key]);
    created.volume = 0.8;
    players.set(key, created);
    return created;
  } catch {
    return null;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled;
}

export function playSfx(key: SfxKey): void {
  if (!soundEnabled) return;
  const p = player(key);
  if (!p) return;
  try {
    void p.seekTo(0);
    p.play();
  } catch {
    // audio is decorative; never break gameplay
  }
}

export function haptic(kind: "light" | "medium" | "success"): void {
  try {
    if (kind === "light") {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else if (kind === "medium") {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  } catch {
    // ignore
  }
}
