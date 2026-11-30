/**
 * Ludosoo design system — color tokens.
 * Dark, rich game look. Player colors are color-blind distinguishable
 * (red/green/blue/yellow with distinct shapes in addition).
 */
export const colors = {
  // Backgrounds
  bg: {
    deep: "#0B0F1A",
    base: "#121826",
    elevated: "#1A2233",
    surface: "#222C40",
    overlay: "rgba(0,0,0,0.6)",
  },
  // Brand
  primary: "#FF6B35",
  primaryDark: "#D94E1F",
  primaryLight: "#FF8F66",
  accent: "#FFD23F",
  accentDark: "#E6B800",
  // Player colors (color-blind safe: distinct hues + shapes)
  players: {
    red: "#E53935",
    green: "#43A047",
    blue: "#1E88E5",
    yellow: "#FDD835",
    purple: "#8E24AA",
    orange: "#FB8C00",
    teal: "#00ACC1",
    pink: "#D81B60",
  },
  playerShapes: ["circle", "square", "triangle", "diamond"] as const,
  // Semantic
  success: "#4CAF50",
  warn: "#FFC107",
  error: "#F44336",
  info: "#29B6F6",
  // Text
  text: {
    primary: "#FFFFFF",
    secondary: "#B0BEC5",
    muted: "#78909C",
    inverse: "#0B0F1A",
    disabled: "#546E7A",
  },
  // Borders
  border: {
    subtle: "rgba(255,255,255,0.08)",
    default: "rgba(255,255,255,0.16)",
    strong: "rgba(255,255,255,0.32)",
  },
  // Surfaces for cards
  card: {
    bg: "#1E2740",
    border: "rgba(255,255,255,0.1)",
    highlight: "rgba(255,107,53,0.15)",
  },
} as const;

export type Colors = typeof colors;
