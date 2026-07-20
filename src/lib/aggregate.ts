import type { ClubEntry, ClubStats, ShotEntry, ShotMetrics } from "../types/shot";
import { isOutlier, median, stdDev } from "./stats";

const METRIC_KEYS = [
  "ballSpeed",
  "clubSpeed",
  "smashFactor",
  "launchAngle",
  "spinRate",
  "spinAxis",
  "attackAngle",
  "clubPath",
  "faceAngle",
  "dynamicLoft",
  "spinLoft",
  "carryDistance",
  "totalDistance",
  "peakHeight",
  "descentAngle",
  "curveDistance",
] as const satisfies readonly (keyof ShotMetrics)[];

/** Flags shots as outliers per-metric using 1.5x IQR (does not mutate excluded state). */
export function flagOutliers(shots: ShotEntry[]): ShotEntry[] {
  return shots.map((shot) => {
    const outlierFlags = METRIC_KEYS.filter((key) => {
      const values = shots.map((s) => s.metrics[key]);
      return isOutlier(shot.metrics[key], values);
    });
    return { ...shot, outlierFlags };
  });
}

/** A freshly-added shot row defaults every field to 0 as an editable placeholder — that's not a
 *  real measurement (no real shot has zero ball speed, club speed, and carry simultaneously), so
 *  it shouldn't be counted as "0 mph" data by the analysis/fitter engines until the user fills it in. */
function isUnfilledPlaceholder(shot: ShotEntry): boolean {
  return shot.metrics.ballSpeed === 0 && shot.metrics.clubSpeed === 0 && shot.metrics.carryDistance === 0;
}

/** Median + std dev per metric across non-excluded, filled-in shots for a club. */
export function computeClubStats(club: ClubEntry): ClubStats | null {
  const included = club.shots.filter((s) => !s.excluded && !isUnfilledPlaceholder(s));
  if (included.length === 0) return null;

  const stats = {} as ClubStats;
  for (const key of METRIC_KEYS) {
    const values = included.map((s) => s.metrics[key]);
    const n = values.filter((v) => Number.isFinite(v)).length;
    stats[key] = { median: median(values), stdDev: stdDev(values), n };
  }
  return stats;
}
