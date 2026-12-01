import { Platform } from "react-native";

/**
 * Sound + haptics for the game screen.
 *
 * Both native modules are loaded lazily and defensively: if a native module is
 * missing or fails to initialise on the current build, gameplay continues and
 * the effects are simply silent.
 */

export type SfxKey = "dice" | "move" | "tick" | "capture" | "win" | "turn";

type AudioPlayerLike = {
  volume: number;
  play: () => void;
  seekTo: (seconds: number) => Promise<void>;
};

type AudioModule = {
  createAudioPlayer: (source: number) => AudioPlayerLike;
};

type HapticsModule = {
  impactAsync: (style: string) => Promise<void>;
  notificationAsync: (type: string) => Promise<void>;
  selectionAsync: () => Promise<void>;
  performAndroidHapticsAsync?: (type: string) => Promise<void>;
  ImpactFeedbackStyle: {
    Light: string;
    Medium: string;
    Heavy: string;
    Soft: string;
  };
  NotificationFeedbackType: { Success: string };
};

const SOURCES: Record<SfxKey, number> = {
  dice: require("../../assets/sfx/dice.wav"),
  move: require("../../assets/sfx/move.wav"),
  tick: require("../../assets/sfx/move.wav"),
  capture: require("../../assets/sfx/capture.wav"),
  win: require("../../assets/sfx/win.wav"),
  turn: require("../../assets/sfx/turn.wav"),
};

let audioModule: AudioModule | null | undefined;
let hapticsModule: HapticsModule | null | undefined;
const players = new Map<SfxKey, AudioPlayerLike>();
let soundEnabled = true;

function getAudio(): AudioModule | null {
  if (audioModule !== undefined) return audioModule;
  try {
    audioModule = require("expo-audio") as AudioModule;
  } catch {
    audioModule = null;
  }
  return audioModule ?? null;
}

function getHaptics(): HapticsModule | null {
  if (hapticsModule !== undefined) return hapticsModule;
  try {
    hapticsModule = require("expo-haptics") as HapticsModule;
  } catch {
    hapticsModule = null;
  }
  return hapticsModule ?? null;
}

function player(key: SfxKey): AudioPlayerLike | null {
  const existing = players.get(key);
  if (existing) return existing;
  const audio = getAudio();
  if (!audio) return null;
  try {
    const created = audio.createAudioPlayer(SOURCES[key]);
    created.volume = key === "tick" ? 0.18 : 0.8;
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

export type HapticKind =
  | "light"
  | "medium"
  | "success"
  | "selection"
  | "tick"
  | "diceRoll"
  | "diceLand";

export function haptic(kind: HapticKind): void {
  const haptics = getHaptics();
  if (!haptics) return;
  try {
    if (kind === "success") {
      void haptics.notificationAsync(haptics.NotificationFeedbackType.Success);
      return;
    }
    if (kind === "selection") {
      void haptics.selectionAsync();
      return;
    }
    if (Platform.OS === "android" && haptics.performAndroidHapticsAsync) {
      const androidType =
        kind === "tick"
          ? "segment-frequent-tick"
          : kind === "diceRoll"
            ? "gesture-start"
            : kind === "diceLand"
              ? "confirm"
              : kind === "medium"
                ? "segment-tick"
                : "keyboard-tap";
      void haptics.performAndroidHapticsAsync(androidType);
      return;
    }
    const style =
      kind === "diceLand"
        ? haptics.ImpactFeedbackStyle.Heavy
        : kind === "tick"
          ? haptics.ImpactFeedbackStyle.Soft
          : kind === "light"
            ? haptics.ImpactFeedbackStyle.Light
            : haptics.ImpactFeedbackStyle.Medium;
    void haptics.impactAsync(style);
  } catch {
    // ignore
  }
}
