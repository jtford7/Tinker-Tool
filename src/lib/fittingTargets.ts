import type { ClubType } from "../types/club";
import {
  carryWindowFromBallSpeed,
  clubBallSpeedWindow,
  clubLaunchSpinWindowScaled,
  descentAngleTarget,
  smashFactorTarget,
} from "./analysis/benchmarks";
import { categoryOf } from "../types/club";

export type Gender = "male" | "female";
export type HandicapBracket = "0-5" | "6-15" | "16-30" | "30+";
export type SwingSpeedTier = "slow" | "moderate" | "fast" | "tour";

/** Representative driver clubhead speed (mph) per tier — the only input the actual target math
 *  below depends on, since ball flight physics cares about clubhead speed, not demographics. Every
 *  other club's target scales down from this one number via its clubhead-speed ratio to driver. */
const TIER_CLUB_SPEED: Record<SwingSpeedTier, number> = {
  slow: 75,
  moderate: 95,
  fast: 110,
  tour: 120,
};

/** Gender/handicap only suggest a reasonable *default* swing-speed tier to start from (a general,
 *  well-documented correlation — lower-handicap golfers tend to generate more clubhead speed on
 *  average) — the actual target numbers always come from whichever tier is selected, never from
 *  gender/handicap directly, since there's no verified demographic-specific launch/spin data
 *  behind this app to draw on. */
export function suggestedTier(gender: Gender, handicap: HandicapBracket): SwingSpeedTier {
  if (handicap === "30+") return "slow";
  if (handicap === "16-30") return gender === "female" ? "slow" : "moderate";
  if (handicap === "6-15") return "moderate";
  return gender === "female" ? "fast" : "tour";
}

export interface FittingTargetWindow {
  ballSpeedLo: number;
  ballSpeedHi: number;
  launchLo: number;
  launchHi: number;
  spinLo: number;
  spinHi: number;
  carryLo: number;
  carryHi: number;
  smashLo: number;
  smashHi: number;
  descentLo: number;
  descentHi: number;
}

/** Target window for any club in the bag, for the given swing-speed tier — ball speed, launch,
 *  spin, and carry all scale down from the tier's reference driver clubhead speed using that
 *  club's typical clubhead-speed ratio and smash factor (see benchmarks.ts); launch/spin for
 *  non-driver clubs use a flat, loft-driven window instead of scaling with speed. */
export function fittingTargetsFor(tier: SwingSpeedTier, club: ClubType): FittingTargetWindow {
  const driverClubSpeed = TIER_CLUB_SPEED[tier];
  const { launchLo, launchHi, spinLo, spinHi } = clubLaunchSpinWindowScaled(club, driverClubSpeed);
  const [ballSpeedLo, ballSpeedHi] = clubBallSpeedWindow(club, driverClubSpeed);
  const [carryLo, carryHi] = carryWindowFromBallSpeed(ballSpeedLo, ballSpeedHi);
  const [smashLo, smashHi] = smashFactorTarget(club);
  const [descentLo, descentHi] = descentAngleTarget(categoryOf(club), club);
  return {
    ballSpeedLo,
    ballSpeedHi,
    launchLo,
    launchHi,
    spinLo,
    spinHi,
    carryLo,
    carryHi,
    smashLo,
    smashHi,
    descentLo,
    descentHi,
  };
}
