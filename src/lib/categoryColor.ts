import type { ClubCategory } from "../types/club";

/** CSS custom property + hex per club category, from the validated palette (see index.css). */
export const CATEGORY_COLOR: Record<ClubCategory, { var: string; hex: string; label: string }> = {
  driver: { var: "var(--cat-driver)", hex: "#9085e9", label: "Driver" },
  wood: { var: "var(--cat-wood)", hex: "#3987e5", label: "Wood" },
  hybrid: { var: "var(--cat-hybrid)", hex: "#199e70", label: "Hybrid" },
  iron: { var: "var(--cat-iron)", hex: "#d95926", label: "Iron" },
  wedge: { var: "var(--cat-wedge)", hex: "#d55181", label: "Wedge" },
};

export const STATUS_COLOR = {
  good: "var(--status-good)",
  warning: "var(--status-warning)",
  critical: "var(--status-critical)",
} as const;
