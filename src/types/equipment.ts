import type { ClubType } from "./club";

export type ShaftFlex = "L" | "A" | "R" | "S" | "X";

export type LaunchSpinProfile = "low" | "mid" | "high";

/** Player-type positioning within a brand+category — the main thing that actually splits price
 *  within the same brand and year (a forged players iron and a cast game-improvement iron from
 *  the same brand/season are priced differently; a tour driver and a max-forgiveness driver from
 *  the same season usually aren't, so this matters more for irons/wedges than for driver/wood/
 *  hybrid). Derived from the existing forgiveness/workability tendencies — "tour" = low
 *  forgiveness/high workability (players'/blade), "game-improvement" = high forgiveness/low
 *  workability (max-forgiveness/cast), "standard" = anything in between (players-distance /
 *  mainstream). See lib/pricing.ts for how this feeds the price estimate. */
export type EquipmentTier = "tour" | "standard" | "game-improvement";

export interface HeadSpec {
  id: string;
  brand: string;
  model: string;
  category: "driver" | "wood" | "hybrid" | "iron" | "wedge";
  tier: EquipmentTier;
  year?: number;
  /** Real launch-year MSRP (USD), researched per model rather than blended by brand+category —
   *  see lib/pricing.ts. Optional so catalog growth doesn't require pricing research before a new
   *  entry can be added; falls back to a brand+category anchor when absent. */
  msrpUSD?: number;
  loftOptions?: number[]; // available lofts, deg
  image?: string; // path under /equipment-images/, falls back to category silhouette
  /** Fitting-relevant tendencies, relative to the field of clubs in that category/year — used by
   *  the fitter recommendation engine. Optional since older/niche entries may not have it filled in. */
  spinTendency?: LaunchSpinProfile;
  launchTendency?: LaunchSpinProfile;
  forgiveness?: LaunchSpinProfile; // low = compact/players, high = max-forgiveness/game-improvement
  workability?: LaunchSpinProfile; // low = low-workability/max forgiveness, high = shapeable/players
  /** Plain-language note on what this head does to ball flight/shot shape — surfaced in the
   *  Fitter's recommendation reasons alongside the categorical tendencies above. */
  description?: string;
}

export interface ShaftSpec {
  id: string;
  brand: string;
  model: string;
  category: "wood" | "iron"; // driver/wood shafts vs iron shafts (weight/torque ranges differ)
  year?: number;
  /** Real launch-year MSRP (USD), researched per model rather than blended by brand — see
   *  lib/pricing.ts. Optional so catalog growth doesn't require pricing research before a new
   *  entry can be added; falls back to a brand+category anchor when absent. */
  msrpUSD?: number;
  flexOptions: ShaftFlex[];
  weightRangeGrams: [number, number];
  torqueRangeDeg: [number, number];
  launchProfile: LaunchSpinProfile;
  spinProfile: LaunchSpinProfile;
  image?: string;
  /** Plain-language note on feel/bend profile and how it tends to affect launch, spin, and
   *  dispersion — surfaced in the Fitter's recommendation reasons alongside the categorical
   *  launch/spin tendencies above. */
  description?: string;
}

export interface BallSpec {
  id: string;
  brand: string;
  model: string;
  compression?: number;
  driverSpinTendency: LaunchSpinProfile; // relative to field
  shortGameSpinTendency: LaunchSpinProfile;
  image?: string;
  /** Plain-language note on construction/feel and how it tends to play — surfaced in the Fitter's
   *  recommendation reasons alongside the categorical spin tendencies above. */
  description?: string;
}

export interface ClubBuild {
  headId?: string;
  shaftId?: string;
  shaftFlex?: ShaftFlex;
  shaftWeightGrams?: number;
  gripModel?: string;
  /** Loft in degrees. Undefined falls back to the club's standard nominal loft (see
   *  `NOMINAL_LOFT` in types/club.ts) — set explicitly to override, most commonly for wedges
   *  bent to a non-standard loft. */
  loftDeg?: number;
  /** Lie angle, in degrees *from standard* (not absolute) — undefined/0 = standard, positive =
   *  bent upright, negative = bent flat. Standard lie itself varies by club length/manufacturer
   *  and isn't tracked in this catalog, so unlike loft there's no absolute nominal value to fall
   *  back to; only the bend-from-standard is meaningful, matching how fitters actually talk about
   *  lie ("standard", "+1° upright"). */
  lieDeg?: number;
  /** Club length, in inches *from standard* (not absolute) — undefined/0 = standard, positive =
   *  built longer, negative = built shorter. Same bend-from-standard convention as lieDeg, for the
   *  same reason: standard length varies by manufacturer/club, so only the delta is meaningful. */
  lengthDeltaIn?: number;
}

export interface BagEquipment {
  builds: Partial<Record<ClubType, ClubBuild>>;
  ballId?: string;
}

export interface EquipmentSet {
  current: BagEquipment;
  candidate: BagEquipment;
}
