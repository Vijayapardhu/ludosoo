import { Platform } from "react-native";
import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
} from "expo-audio";

/**
 * Sound + haptics for the game screen.
 *
 * Uses expo-audio (native audio). Initialised once on App startup via
 * initAudio(). If the native module is missing or fails on the current build,
 * gameplay continues silently.
 */

export type SfxKey =
  | "dice"
  | "diceLand"
  | "move"
  | "tick"
  | "pickup"
  | "star"
  | "capture"
  | "home"
  | "win"
  | "turn";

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
  dice: require("../../assets/sfx/dice-roll.mp3"),
  diceLand: require("../../assets/sfx/diceLand.wav"),
  move: require("../../assets/sfx/move.wav"),
  tick: require("../../assets/sfx/tick.wav"),
  pickup: require("../../assets/sfx/pickup.wav"),
  star: require("../../assets/sfx/safe-wow.mp3"),
  capture: require("../../assets/sfx/capture-fah.mp3"),
  home: require("../../assets/sfx/token-home-yay.mp3"),
  win: require("../../assets/sfx/win.wav"),
  turn: require("../../assets/sfx/turn.wav"),
};

/** Per-effect loudness so cell ticks stay quiet and wins stay proud. */
const VOLUMES: Record<SfxKey, number> = {
  dice: 0.7,
  diceLand: 0.75,
  move: 0.55,
  tick: 0.16,
  pickup: 0.5,
  star: 0.65,
  capture: 0.8,
  home: 0.8,
  win: 0.9,
  turn: 0.4,
};

const players = new Map<SfxKey, AudioPlayer>();
let audioInitialized = false;
let soundEnabled = true;
let hapticsEnabled = true;

/** Initialise expo-audio once on app startup. Call from App.tsx. */
export async function initAudio(): Promise<void> {
  if (audioInitialized) return;
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      interruptionModeAndroid: "duckOthers",
    });
    for (const [key, asset] of Object.entries(SOURCES) as [SfxKey, number][]) {
      const player = createAudioPlayer(asset);
      player.volume = VOLUMES[key];
      players.set(key, player);
    }
    audioInitialized = true;
  } catch (err) {
    console.warn("Audio init failed:", err);
    audioInitialized = false;
  }
}

export function playSfx(key: SfxKey): void {
  if (!soundEnabled || !audioInitialized) return;
  const player = players.get(key);
  if (!player) return;
  try {
    void player.seekTo(0);
    player.play();
  } catch {
    // audio is decorative; never break gameplay
  }
}

export function setSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled;
}

/** Haptics preference from Settings; off means no vibration at all. */
export function setHapticsEnabled(enabled: boolean): void {
  hapticsEnabled = enabled;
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
  if (!hapticsEnabled) return;
  let haptics: HapticsModule | null = null;
  try {
    haptics = require("expo-haptics") as HapticsModule;
  } catch {
    return;
  }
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
