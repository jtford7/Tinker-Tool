import type { ClubType } from "./club";

export type FlagSeverity = "green" | "yellow" | "red";

export interface Flag {
  severity: FlagSeverity;
  category:
    | "efficiency"
    | "launch-spin"
    | "spin-loft"
    | "shaft-fit"
    | "shot-shape"
    | "descent"
    | "gapping"
    | "distance-gapping"
    | "ball-fit";
  metric: string;
  message: string;
  math?: string; // shown-your-work string, e.g. "1.43 = 142.1 / 99.4 mph"
}

export interface ClubAnalysis {
  club: ClubType;
  flags: Flag[];
  verdict: string; // one-line "are you playing good stuff for your numbers" summary
  goodStuff: boolean;
}

export interface ProjectedImpact {
  description: string;
  launchDelta?: string;
  spinDelta?: string;
  carryDelta?: string;
  /** Same carry-yards estimate as carryDelta, as raw numbers rather than a formatted string —
   *  for callers that need to do further math with it (e.g. a cost-vs-benefit value judgment). */
  carryLo: number;
  carryHi: number;
  caveat: string;
}

export interface RecommendationStep {
  priority: number;
  action: string;
  rationale: string;
}

export interface BagAnalysis {
  clubs: ClubAnalysis[];
  bagLevelFlags: Flag[]; // gapping/progression issues spanning multiple clubs
  recommendations: RecommendationStep[];
}
