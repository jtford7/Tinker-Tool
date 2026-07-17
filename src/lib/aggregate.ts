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

/** Median + std dev per metric across non-excluded shots for a club. */
export function computeClubStats(club: ClubEntry): ClubStats | null {
  const included = club.shots.filter((s) => !s.excluded);
  if (included.length === 0) return null;

  const stats = {} as ClubStats;
  for (const key of METRIC_KEYS) {
    const values = included.map((s) => s.metrics[key]);
    const n = values.filter((v) => Number.isFinite(v)).length;
    stats[key] = { median: median(values), stdDev: stdDev(values), n };
  }
  return stats;
}
