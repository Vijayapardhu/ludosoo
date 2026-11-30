/**
 * Design-reference tokens for the hand-authored 390x844 artboards
 * (Splash, Onboarding, Login, Profile Setup, Home).
 *
 * Screens lay out in artboard units and multiply by `useDesignScale()`
 * so the same composition holds on every phone width.
 */
export const BASE_W = 390;
export const BASE_H = 844;

export const palette = {
  // Gradient background
  bgTop: "#2A62D6",
  bgMid: "#123C9C",
  bgBottom: "#0A2159",

  // Gold (primary / play)
  gold: "#F5B82E",
  goldBright: "#FFD34D",
  goldDark: "#E59A0B",
  goldBorder: "#fff3c4",
  goldShadow: "#8A5300",
  goldText: "#2B1A00",

  // Blue (secondary)
  blue: "#2F6BEA",
  blueDark: "#173F9E",
  blueDeep: "#0A1F57",
  blueBorder: "#7FA4F5",
  blueShadow: "#0B2670",

  // Cards / sheets
  cardTop: "#1D52C9",
  cardBottom: "#0F2F82",

  // Text
  textPrimary: "#FFFFFF",
  textSecondary: "#DCE8FF",
  textMuted: "#B9CBF5",
  textInverse: "#4A5A80",

  // Mode tiles that are not released yet
  lockedTop: "#52618A",
  lockedBottom: "#2F3C61",
  lockedBorder: "#B9A25A",

  // Player colours
  red: "#E53946",
  green: "#22A858",
  yellow: "#FFD21F",
  sky: "#2BA3F5",

  // Feedback
  danger: "#D7263D",
  dangerShadow: "#7D0F1F",
  dangerBorder: "#FF6B7A",
  dangerText: "#FFB3BB",
} as const;

/** Pawn avatar background colours, in design order. */
export const AVATAR_COLORS = [
  "#E85D3A",
  "#2BA3F5",
  "#22A858",
  "#9B5DE5",
  "#F15BB5",
  "#FFB400",
  "#00BBF9",
  "#E53946",
  "#06A77D",
  "#F77F00",
  "#5C6BC0",
  "#8D6E63",
] as const;
