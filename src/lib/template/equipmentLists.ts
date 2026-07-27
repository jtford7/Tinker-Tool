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

/** Every head/shaft, flattened across categories in the same driver→wood→hybrid→iron→wedge (heads)
 *  or wood→iron (shafts) order as the grouped lists above — used for the bag-slot template, where
 *  a row's club isn't fixed ahead of time (the golfer picks it from a dropdown), so its Head/Shaft
 *  dropdown can't be narrowed to one category the way the old fixed-row template could. Still
 *  grouped by category within the single list, so it's easy to scan for the right section. */
export const HEAD_LIST_ALL: string[] = CATEGORIES.flatMap((cat) => HEAD_LISTS[cat]);
export const SHAFT_LIST_ALL: string[] = [...SHAFT_LISTS.wood, ...SHAFT_LISTS.iron];

/** Brand+model isn't a unique key on its own — real manufacturers reuse the same model name across
 *  categories within a generation (Titleist "GT2" driver/fairway/hybrid, TaylorMade "Stealth"
 *  driver/fairway/hybrid, etc. — 52 such collisions in the current catalog), so a label-only lookup
 *  can silently resolve to the wrong category's head. Callers that know which category the slot's
 *  club belongs to (the template parser always does) should pass it to disambiguate; a category-less
 *  call falls back to the first match, same as before. */
export function findHeadByLabel(label: string, category?: ClubCategory): HeadSpec | undefined {
  const candidates = HEADS.filter((h) => headLabel(h) === label);
  if (candidates.length <= 1) return candidates[0];
  return candidates.find((h) => h.category === category) ?? candidates[0];
}
export function findShaftByLabel(label: string, category?: ShaftSpec["category"]): ShaftSpec | undefined {
  const candidates = SHAFTS.filter((s) => shaftLabel(s) === label);
  if (candidates.length <= 1) return candidates[0];
  return candidates.find((s) => s.category === category) ?? candidates[0];
}
export function findBallByLabel(label: string): BallSpec | undefined {
  return BALLS.find((b) => ballLabel(b) === label);
}
