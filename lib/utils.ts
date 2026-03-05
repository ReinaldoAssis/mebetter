/** Format a date as a relative time string in Portuguese */
export function timeAgo(dateStr: string | null): string {
  if (!dateStr) return "nunca";

  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMin < 1) return "agora";
  if (diffMin < 60) return `há ${diffMin} min`;
  if (diffHours < 24) return `há ${diffHours}h`;
  if (diffDays === 1) return "ontem";
  if (diffDays < 7) return `há ${diffDays} dias`;
  if (diffDays < 30) return `há ${Math.floor(diffDays / 7)} sem`;
  return `há ${Math.floor(diffDays / 30)} meses`;
}

/** Color hex to Tag variant mapping */
const colorVariantMap: Record<string, string> = {
  "#5a8de0": "blue",
  "#4caf82": "green",
  "#9b72cf": "purple",
  "#c9a84c": "accent",
  "#e05a5a": "red",
};

export function colorToVariant(
  hex: string
): "blue" | "green" | "purple" | "accent" | "red" | "muted" {
  return (colorVariantMap[hex] as "blue" | "green" | "purple" | "accent" | "red") ?? "muted";
}

/** Predefined color palette for events */
export const eventColorPalette = [
  { hex: "#5a8de0", label: "Azul" },
  { hex: "#4caf82", label: "Verde" },
  { hex: "#9b72cf", label: "Roxo" },
  { hex: "#c9a84c", label: "Âmbar" },
  { hex: "#e05a5a", label: "Vermelho" },
] as const;
