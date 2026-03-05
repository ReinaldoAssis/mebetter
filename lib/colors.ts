export const colors = {
  bg: "#0e0e0f",
  surface: "#161618",
  surfaceHover: "#1e1e21",
  border: "#2a2a2e",
  accent: "#c9a84c",
  accentSoft: "rgba(201, 168, 76, 0.13)",
  accentMid: "rgba(201, 168, 76, 0.33)",
  text: "#f0ede8",
  textMuted: "#888885",
  textFaint: "#444442",
  green: "#4caf82",
  red: "#e05a5a",
  blue: "#5a8de0",
  purple: "#9b72cf",
} as const;

export type ColorKey = keyof typeof colors;
