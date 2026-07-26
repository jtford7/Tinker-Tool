import type { ClubCategory } from "../types/club";

/** CSS custom property + hex per club category, from the validated palette (see index.css). */
export const CATEGORY_COLOR: Record<ClubCategory, { var: string; hex: string; label: string }> = {
  driver: { var: "var(--cat-driver)", hex: "#1e4d36", label: "Driver" },
  wood: { var: "var(--cat-wood)", hex: "#3b5b7d", label: "Wood" },
  hybrid: { var: "var(--cat-hybrid)", hex: "#199e70", label: "Hybrid" },
  iron: { var: "var(--cat-iron)", hex: "#b8860b", label: "Iron" },
  wedge: { var: "var(--cat-wedge)", hex: "#7d5b3b", label: "Wedge" },
};

export const STATUS_COLOR = {
  good: "var(--status-good)",
  warning: "var(--status-warning)",
  critical: "var(--status-critical)",
} as const;
