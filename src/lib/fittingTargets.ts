import { driverLaunchWindow, driverSpinWindow } from "./analysis/benchmarks";

export type Gender = "male" | "female";
export type AgeGroup = "<30" | "30-50" | "50+";
export type SwingSpeedTier = "slow" | "moderate" | "fast" | "tour";

/** Representative driver clubhead speed (mph) per tier — the only input the actual target math
 *  below depends on, since ball flight physics cares about clubhead speed, not demographics. */
const TIER_CLUB_SPEED: Record<SwingSpeedTier, number> = {
  slow: 75,
  moderate: 95,
  fast: 110,
  tour: 120,
};

/** Gender/age only suggest a reasonable *default* swing-speed tier to start from (general,
 *  well-documented industry averages — women's and seniors' average driver clubhead speeds skew
 *  slower) — the actual target numbers always come from whichever tier is selected, never from
 *  gender/age directly, since there's no verified demographic-specific launch/spin data behind
 *  this app to draw on. */
export function suggestedTier(gender: Gender, age: AgeGroup): SwingSpeedTier {
  if (age === "50+") return "slow";
  if (gender === "female") return "moderate";
  if (age === "<30") return "fast";
  return "moderate";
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
}

/** Driver-only for now (the underlying launch/spin windows are driver-calibrated) — same
 *  ~2yds-carry-per-1mph-ball-speed convention used elsewhere in this app's analysis engine. */
export function fittingTargetsFor(tier: SwingSpeedTier): FittingTargetWindow {
  const clubSpeed = TIER_CLUB_SPEED[tier];
  const [launchLo, launchHi] = driverLaunchWindow(clubSpeed);
  const [spinLo, spinHi] = driverSpinWindow(clubSpeed);
  const ballSpeedLo = Math.round(clubSpeed * 1.47);
  const ballSpeedHi = Math.round(clubSpeed * 1.5);
  const carryLo = Math.round(ballSpeedLo * 1.4);
  const carryHi = Math.round(ballSpeedHi * 1.55);
  return { ballSpeedLo, ballSpeedHi, launchLo, launchHi, spinLo, spinHi, carryLo, carryHi };
}
