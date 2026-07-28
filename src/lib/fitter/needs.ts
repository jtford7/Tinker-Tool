import type { ClubStats } from "../../types/shot";
import type { ClubType } from "../../types/club";
import { categoryOf } from "../../types/club";
import type { FitterIntake } from "../../types/fitter";
import type { ShaftFlex } from "../../types/equipment";
import { driverLaunchWindow, driverSpinWindow, descentAngleTarget } from "../analysis/benchmarks";

export type Delta = -1 | 0 | 1; // -1 = need less, 0 = fine/unknown, +1 = need more

export interface FittingNeeds {
  spinDelta: Delta;
  launchDelta: Delta;
  weightTargetGrams: number;
  flexTarget: ShaftFlex;
  clubSpeed?: number; // median measured, if available
  reasons: string[];
}

/** Shaft weight convention by club speed — same anchor logic as the driver benchmark, generalized
 *  with a category offset (irons run heavier than woods at a given speed). Falls back to a
 *  skill-level default when no measured club speed is available ("fit without specifications"). */
function weightTargetFor(category: ReturnType<typeof categoryOf>, clubSpeed: number | undefined, skillLevel: FitterIntake["skillLevel"]): number {
  const isIronLike = category === "iron" || category === "wedge";
  if (clubSpeed && Number.isFinite(clubSpeed)) {
    // Wood-shaft anchor table (grams) by club speed, same shape as suggestedDriverShaftWeight.
    const anchors: [number, number][] = [
      [75, 50],
      [85, 58],
      [95, 65],
      [105, 70],
      [115, 75],
    ];
    const woodWeight = interp(anchors, clubSpeed);
    return Math.round(isIronLike ? woodWeight + 50 : woodWeight);
  }
  const bySkill: Record<FitterIntake["skillLevel"], number> = {
    beginner: 55,
    intermediate: 65,
    advanced: 70,
    tour: 75,
  };
  return isIronLike ? bySkill[skillLevel] + 40 : bySkill[skillLevel];
}

/** Same weight/flex target math as above, bundled for callers that want both at once — used both
 *  by computeFittingNeeds (per-club) and by the Fitter's group-level shaft recommendation for
 *  irons/wedges, which targets the whole set from one aggregate clubSpeed rather than each club's
 *  own number (a real iron/wedge set plays one consistent shaft, not one per club). */
export function shaftTargetFor(
  category: ReturnType<typeof categoryOf>,
  clubSpeed: number | undefined,
  skillLevel: FitterIntake["skillLevel"],
): { weightTargetGrams: number; flexTarget: ShaftFlex } {
  return {
    weightTargetGrams: weightTargetFor(category, clubSpeed, skillLevel),
    flexTarget: flexTargetFor(clubSpeed, skillLevel),
  };
}

function flexTargetFor(clubSpeed: number | undefined, skillLevel: FitterIntake["skillLevel"]): ShaftFlex {
  if (clubSpeed && Number.isFinite(clubSpeed)) {
    if (clubSpeed < 75) return "A";
    if (clubSpeed < 85) return "R";
    if (clubSpeed < 96) return "R";
    if (clubSpeed < 106) return "S";
    return "X";
  }
  const bySkill: Record<FitterIntake["skillLevel"], ShaftFlex> = {
    beginner: "A",
    intermediate: "R",
    advanced: "S",
    tour: "X",
  };
  return bySkill[skillLevel];
}

function interp(anchors: [number, number][], x: number): number {
  if (x <= anchors[0][0]) return anchors[0][1];
  const last = anchors[anchors.length - 1];
  if (x >= last[0]) return last[1];
  for (let i = 0; i < anchors.length - 1; i++) {
    const [x0, y0] = anchors[i];
    const [x1, y1] = anchors[i + 1];
    if (x >= x0 && x <= x1) return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
  }
  return last[1];
}

/** Combines measured shot data (when present) with the customer intake questionnaire to determine
 *  what a club's shaft/head/ball should be doing differently. Measured data takes priority when
 *  available; the questionnaire fills the gap ("fit without specifications") and can reinforce or
 *  soften what the numbers say. */
export function computeFittingNeeds(
  club: ClubType,
  stats: ClubStats | null,
  intake: FitterIntake,
): FittingNeeds {
  const category = categoryOf(club);
  const reasons: string[] = [];
  let spinDelta: Delta = 0;
  let launchDelta: Delta = 0;
  const clubSpeed = stats?.clubSpeed.n ? stats.clubSpeed.median : undefined;

  if (category === "driver" && stats && stats.spinRate.n > 0 && stats.clubSpeed.n > 0) {
    const [spinLo, spinHi] = driverSpinWindow(stats.clubSpeed.median);
    if (stats.spinRate.median > spinHi) {
      spinDelta = -1;
      reasons.push(`Measured spin (${Math.round(stats.spinRate.median)}rpm) is above your ${spinLo}-${spinHi}rpm window — needs a lower-spin shaft/head.`);
    } else if (stats.spinRate.median < spinLo) {
      spinDelta = 1;
      reasons.push(`Measured spin (${Math.round(stats.spinRate.median)}rpm) is below your ${spinLo}-${spinHi}rpm window — needs a higher-spin shaft/head.`);
    }
  }
  if (category === "driver" && stats && stats.launchAngle.n > 0 && stats.clubSpeed.n > 0) {
    const [launchLo, launchHi] = driverLaunchWindow(stats.clubSpeed.median);
    if (stats.launchAngle.median > launchHi) {
      launchDelta = -1;
      reasons.push(`Measured launch (${stats.launchAngle.median.toFixed(1)}°) is above your ${launchLo}-${launchHi}° window — needs a lower-launch build.`);
    } else if (stats.launchAngle.median < launchLo) {
      launchDelta = 1;
      reasons.push(`Measured launch (${stats.launchAngle.median.toFixed(1)}°) is below your ${launchLo}-${launchHi}° window — needs a higher-launch build.`);
    }
  }
  if ((category === "iron" || category === "wedge") && stats && stats.descentAngle.n > 0) {
    const [descLo] = descentAngleTarget(category, club);
    if (stats.descentAngle.median < descLo) {
      spinDelta = Math.max(spinDelta, 1) as Delta;
      reasons.push(`Descent angle (${stats.descentAngle.median.toFixed(1)}°) is shallow for ${club} — more spin/dynamic loft would help it hold greens.`);
    }
  }

  // Questionnaire fills in when there's no measured signal, and nudges when there is.
  if (spinDelta === 0) {
    if (intake.flightPreference === "lower") {
      spinDelta = -1;
      reasons.push("You said you want a lower ball flight — leaning toward a lower-spin build.");
    } else if (intake.flightPreference === "higher") {
      spinDelta = 1;
      reasons.push("You said you want a higher ball flight — leaning toward a higher-spin/launch build.");
    } else if (intake.priority === "distance") {
      spinDelta = -1;
      reasons.push("Distance is the priority — leaning toward a lower-spin build for less drag/ballooning.");
    } else if (intake.priority === "forgiveness") {
      spinDelta = 1;
      reasons.push("Forgiveness is the priority — leaning toward a higher-launch, higher-spin build that's easier to get airborne.");
    }
  }
  if (launchDelta === 0) {
    if (intake.flightPreference === "higher") launchDelta = 1;
    else if (intake.flightPreference === "lower") launchDelta = -1;
    else if (intake.priority === "forgiveness") launchDelta = 1;
  }

  if (intake.missTendency === "slice" || intake.missTendency === "hook") {
    reasons.push(`You mentioned a ${intake.missTendency} miss — forgiveness and gear-effect-friendly options are weighted higher below.`);
  }

  const { weightTargetGrams, flexTarget } = shaftTargetFor(category, clubSpeed, intake.skillLevel);

  if (clubSpeed === undefined) {
    reasons.push(
      `No measured club speed for ${club} — the ~${weightTargetGrams}g shaft weight and ${flexTarget} flex targets below are estimated from your "${intake.skillLevel}" skill level instead of a real number. Add shot data for this club, or pick a more accurate skill level, to sharpen this.`,
    );
  }

  return {
    spinDelta,
    launchDelta,
    weightTargetGrams,
    flexTarget,
    clubSpeed,
    reasons,
  };
}
