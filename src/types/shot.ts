import type { ClubType } from "./club";

/** A single measured shot, in the internal normalized schema all input paths (manual entry or file parsers) feed into. */
export interface ShotMetrics {
  ballSpeed: number; // mph
  clubSpeed: number; // mph
  smashFactor: number; // ballSpeed / clubSpeed, override allowed
  launchAngle: number; // deg
  spinRate: number; // rpm
  spinAxis: number; // deg, + = right (fade/slice side), - = left
  attackAngle: number; // deg, + = up
  clubPath: number; // deg, + = in-to-out
  faceAngle: number; // deg, + = open/right
  dynamicLoft: number; // deg
  spinLoft: number; // dynamicLoft - attackAngle, override allowed
  carryDistance: number; // yds
  totalDistance: number; // yds
  peakHeight: number; // ft
  descentAngle: number; // deg
  curveDistance: number; // yds, + = right
}

/** Canonical column order used by the manual entry table and the paste-import parser. */
export const METRIC_COLUMNS: (keyof ShotMetrics)[] = [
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
];

export const METRIC_LABELS: Record<keyof ShotMetrics, string> = {
  ballSpeed: "Ball Speed",
  clubSpeed: "Club Speed",
  smashFactor: "Smash Factor",
  launchAngle: "Launch Angle",
  spinRate: "Spin Rate",
  spinAxis: "Spin Axis",
  attackAngle: "Attack Angle",
  clubPath: "Club Path",
  faceAngle: "Face Angle",
  dynamicLoft: "Dynamic Loft",
  spinLoft: "Spin Loft",
  carryDistance: "Carry",
  totalDistance: "Total",
  peakHeight: "Peak Height",
  descentAngle: "Descent Angle",
  curveDistance: "Curve",
};

export const METRIC_UNITS: Record<keyof ShotMetrics, string> = {
  ballSpeed: "mph",
  clubSpeed: "mph",
  smashFactor: "",
  launchAngle: "°",
  spinRate: "rpm",
  spinAxis: "°",
  attackAngle: "°",
  clubPath: "°",
  faceAngle: "°",
  dynamicLoft: "°",
  spinLoft: "°",
  carryDistance: "yds",
  totalDistance: "yds",
  peakHeight: "ft",
  descentAngle: "°",
  curveDistance: "yds",
};

export interface ShotEntry {
  id: string;
  club: ClubType;
  source: "manual" | "trackman" | "foresight";
  metrics: ShotMetrics;
  excluded?: boolean; // manually or IQR-outlier excluded from aggregation
  outlierFlags?: (keyof ShotMetrics)[]; // metrics for which this shot was flagged an outlier
  smashFactorOverridden?: boolean; // true once user hand-edits smashFactor instead of taking the auto-calc
  spinLoftOverridden?: boolean; // true once user hand-edits spinLoft instead of taking the auto-calc
}

/** Median + std dev per metric, computed across the included shots for a club. */
export type ClubStats = {
  [K in keyof ShotMetrics]: { median: number; stdDev: number; n: number };
};

export interface ClubEntry {
  id: string;
  club: ClubType;
  shots: ShotEntry[];
  /** Display-only "N shots recorded" count for the quick-average entry path, where a single
   *  representative shot stands in for an average the user already computed elsewhere. Ignored
   *  once real per-shot data exists (shots.length > 1) — the shot count is unambiguous then. */
  manualShotCount?: number;
}

export interface Session {
  id: string;
  name: string;
  date: string; // ISO date
  clubs: ClubEntry[];
}
