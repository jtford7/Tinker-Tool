import type { ShotMetrics } from "../types/shot";

/** Loose physical-plausibility ranges — wide enough to cover juniors through tour pros, tight
 *  enough to catch fat-fingered entry (a decimal point off, mph/kph mixed up, degrees vs radians).
 *  This is not a hard limit: values outside it are flagged in the UI, not blocked, since genuine
 *  edge-case swings do exist. */
export const METRIC_BOUNDS: Record<keyof ShotMetrics, [number, number]> = {
  ballSpeed: [0, 220],
  clubSpeed: [0, 150],
  smashFactor: [0.8, 1.6],
  launchAngle: [-5, 45],
  spinRate: [0, 12000],
  spinAxis: [-90, 90],
  attackAngle: [-15, 15],
  clubPath: [-20, 20],
  faceAngle: [-25, 25],
  dynamicLoft: [-5, 70],
  spinLoft: [-10, 40],
  carryDistance: [0, 350],
  totalDistance: [0, 400],
  peakHeight: [0, 150],
  descentAngle: [0, 90],
  curveDistance: [-80, 80],
};

/** Returns a warning string if the value falls outside the plausible range for this metric
 *  (skipped for non-finite/placeholder values), or undefined if it looks fine. */
export function metricBoundsWarning(field: keyof ShotMetrics, value: number): string | undefined {
  if (!Number.isFinite(value)) return undefined;
  const [lo, hi] = METRIC_BOUNDS[field];
  if (value < lo || value > hi) {
    return `${value} is outside the plausible range for this metric (${lo} to ${hi}) — double-check for a typo or unit mismatch.`;
  }
  return undefined;
}
