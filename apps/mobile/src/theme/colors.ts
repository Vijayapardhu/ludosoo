export const colors = {
  // Backgrounds
  bg: {
    deep: "#0A2159",
    base: "#123C9C",
    elevated: "#173F9E",
    surface: "#0F2F82",
    overlay: "rgba(0,0,0,0.6)",
  },
  // Brand / gold
  gold: "#F5B82E",
  goldLight: "#FFD34D",
  goldDark: "#E59A0B",
  goldDarker: "#7A4A00",
  // Blues
  blue: "#2F6BEA",
  blueDark: "#173F9E",
  blueDeep: "#0F2F82",
  blueDeeper: "#0A1F57",
  blueNavy: "#0B2670",
  // Accent red
  red: "#D7263D",
  // Player colors (color-blind safe)
  players: {
    red: "#E53946",
    green: "#22A858",
    yellow: "#FFD21F",
    blue: "#2BA3F5",
  },
  // Semantic
  success: "#22A858",
  warn: "#FFD34D",
  error: "#D7263D",
  info: "#2BA3F5",
  // Text
  text: {
    primary: "#FFFFFF",
    secondary: "#DCE8FF",
    muted: "#B9CBF5",
    inverse: "#0A1F57",
    disabled: "#7A8FBF",
  },
  // Borders
  border: {
    subtle: "rgba(255,255,255,0.08)",
    default: "rgba(255,255,255,0.16)",
    gold: "#F5B82E",
    goldLight: "#FFD34D",
  },
  // Surfaces
  card: {
    bg: "#0F2F82",
    border: "rgba(245,184,46,0.6)",
    highlight: "rgba(245,184,46,0.15)",
  },
  field: "#F4F7FF",
} as const;
