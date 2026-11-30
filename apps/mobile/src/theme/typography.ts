export const typography = {
  display: {
    fontFamily: "System",
    fontSize: 34,
    fontWeight: "900" as const,
    letterSpacing: 0.5,
  },
  h1: { fontFamily: "System", fontSize: 28, fontWeight: "800" as const },
  h2: { fontFamily: "System", fontSize: 22, fontWeight: "700" as const },
  h3: { fontFamily: "System", fontSize: 18, fontWeight: "700" as const },
  body: { fontFamily: "System", fontSize: 15, fontWeight: "400" as const },
  bodyBold: { fontFamily: "System", fontSize: 15, fontWeight: "600" as const },
  small: { fontFamily: "System", fontSize: 13, fontWeight: "400" as const },
  caption: { fontFamily: "System", fontSize: 11, fontWeight: "500" as const },
  button: {
    fontFamily: "System",
    fontSize: 16,
    fontWeight: "700" as const,
    letterSpacing: 0.5,
  },
} as const;
