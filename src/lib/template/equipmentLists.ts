import { HEADS, SHAFTS, BALLS } from "../../data/equipment";
import type { ClubCategory } from "../../types/club";
import type { HeadSpec, ShaftSpec, BallSpec } from "../../types/equipment";

export function headLabel(h: HeadSpec): string {
  return `${h.brand} ${h.model}`;
}
export function shaftLabel(s: ShaftSpec): string {
  return `${s.brand} ${s.model}`;
}
export function ballLabel(b: BallSpec): string {
  return `${b.brand} ${b.model}`;
}

const CATEGORIES: ClubCategory[] = ["driver", "wood", "hybrid", "iron", "wedge"];

/** Head display labels grouped by category, in the same order as the Lists sheet columns. */
export const HEAD_LISTS: Record<ClubCategory, string[]> = Object.fromEntries(
  CATEGORIES.map((cat) => [cat, HEADS.filter((h) => h.category === cat).map(headLabel)]),
) as Record<ClubCategory, string[]>;

export const SHAFT_LISTS: Record<"wood" | "iron", string[]> = {
  wood: SHAFTS.filter((s) => s.category === "wood").map(shaftLabel),
  iron: SHAFTS.filter((s) => s.category === "iron").map(shaftLabel),
};

export const BALL_LIST: string[] = BALLS.map(ballLabel);

export function findHeadByLabel(label: string): HeadSpec | undefined {
  return HEADS.find((h) => headLabel(h) === label);
}
export function findShaftByLabel(label: string): ShaftSpec | undefined {
  return SHAFTS.find((s) => shaftLabel(s) === label);
}
export function findBallByLabel(label: string): BallSpec | undefined {
  return BALLS.find((b) => ballLabel(b) === label);
}
