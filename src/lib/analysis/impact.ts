import type { ShaftSpec, HeadSpec } from "../../types/equipment";
import type { ProjectedImpact } from "../../types/analysis";

export const PROFILE_STEP: Record<string, number> = { low: 0, mid: 1, high: 2 };

export const CAVEAT =
  "Directional estimate based on published shaft/head profiles, not a guarantee — real numbers require an actual fitting session on a launch monitor.";

export interface ShaftDeltaImpact {
  launchMid: number;
  launchLo: number;
  launchHi: number;
  spinMid: number;
  spinLo: number;
  spinHi: number;
  carryLo: number;
  carryHi: number;
}

/**
 * Core directional math shared by the fixed shaft-vs-shaft comparison and the live what-if
 * sliders: weight delta and categorical launch/spin profile deltas as the two levers, scaled with
 * simple published-fitting rules of thumb (lighter/higher-launch-profile generally raises launch &
 * spin; heavier/lower-profile lowers them).
 */
export function computeShaftDeltaImpact(
  weightDeltaGrams: number,
  launchStepDelta: number,
  spinStepDelta: number,
): ShaftDeltaImpact {
  // ~10g lighter ≈ +0.5-1deg launch, +100-200rpm spin (and inverse for heavier); plus ~1.5deg / ~300rpm
  // per categorical launch/spin profile step (low->mid->high).
  const weightLaunchEffect = (-weightDeltaGrams / 10) * 0.75;
  const weightSpinEffect = (-weightDeltaGrams / 10) * 150;
  const profileLaunchEffect = launchStepDelta * 1.5;
  const profileSpinEffect = spinStepDelta * 300;

  const launchMid = weightLaunchEffect + profileLaunchEffect;
  const spinMid = weightSpinEffect + profileSpinEffect;

  const launchLo = round1(launchMid - 0.5);
  const launchHi = round1(launchMid + 0.5);
  const spinLo = Math.round(spinMid - 100);
  const spinHi = Math.round(spinMid + 100);

  // Carry impact: roughly +1yd per +0.3deg launch improvement toward window, +1yd per -50rpm spin
  // reduction toward window, floored at 0 either direction — very rough combined estimate.
  const carryMid = Math.abs(launchMid) * 1.5 + Math.abs(spinMid) / 60;
  const carryLo = Math.round(Math.max(0, carryMid - 3));
  const carryHi = Math.round(carryMid + 3);

  return { launchMid, launchLo, launchHi, spinMid, spinLo, spinHi, carryLo, carryHi };
}

/**
 * Directional, quantified estimate of moving from a current shaft to a candidate shaft.
 */
export function projectShaftChange(
  current: ShaftSpec | undefined,
  candidate: ShaftSpec | undefined,
): ProjectedImpact | null {
  if (!current || !candidate) return null;

  const currentWeight = (current.weightRangeGrams[0] + current.weightRangeGrams[1]) / 2;
  const candidateWeight = (candidate.weightRangeGrams[0] + candidate.weightRangeGrams[1]) / 2;
  const weightDelta = candidateWeight - currentWeight; // negative = lighter candidate

  const launchStepDelta = PROFILE_STEP[candidate.launchProfile] - PROFILE_STEP[current.launchProfile];
  const spinStepDelta = PROFILE_STEP[candidate.spinProfile] - PROFILE_STEP[current.spinProfile];

  const { launchMid, launchLo, launchHi, spinMid, spinLo, spinHi, carryLo, carryHi } =
    computeShaftDeltaImpact(weightDelta, launchStepDelta, spinStepDelta);

  const weightDeltaLabel =
    weightDelta === 0
      ? "the same weight"
      : `${Math.abs(Math.round(weightDelta))}g ${weightDelta < 0 ? "lighter" : "heavier"}`;

  return {
    description: `Moving from your current ${current.brand} ${current.model} (${current.flexOptions.join("/")}, ~${Math.round(currentWeight)}g) to ${candidate.brand} ${candidate.model} (${candidate.flexOptions.join("/")}, ~${Math.round(candidateWeight)}g) — ${weightDeltaLabel}, ${candidate.launchProfile}-launch/${candidate.spinProfile}-spin profile vs ${current.launchProfile}/${current.spinProfile}.`,
    launchDelta: `${launchMid >= 0 ? "+" : ""}${launchLo} to ${launchMid >= 0 ? "+" : ""}${launchHi}°`,
    spinDelta: `${spinMid >= 0 ? "+" : ""}${spinLo} to ${spinMid >= 0 ? "+" : ""}${spinHi}rpm`,
    carryDelta: `${carryLo}-${carryHi}yds`,
    carryLo,
    carryHi,
    caveat: CAVEAT,
  };
}

export function describeHeadChange(current: HeadSpec | undefined, candidate: HeadSpec | undefined): string | null {
  if (!current || !candidate) return null;
  return `${current.brand} ${current.model} → ${candidate.brand} ${candidate.model}. Head changes mainly move spin (via CG/loft) and forgiveness — pair with the shaft comparison above for the fuller picture. ${CAVEAT}`;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
