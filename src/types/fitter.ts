export type Priority = "distance" | "accuracy" | "forgiveness" | "workability" | "feel";
export type SkillLevel = "beginner" | "intermediate" | "advanced" | "tour";
export type MissTendency = "slice" | "hook" | "straight" | "inconsistent";
export type FlightPreference = "higher" | "lower" | "same";

export interface FitterIntake {
  priority: Priority;
  skillLevel: SkillLevel;
  missTendency: MissTendency;
  flightPreference: FlightPreference;
  notes: string;
}

export const DEFAULT_INTAKE: FitterIntake = {
  priority: "distance",
  skillLevel: "intermediate",
  missTendency: "straight",
  flightPreference: "same",
  notes: "",
};

export interface ScoredOption<T> {
  item: T;
  score: number;
  reasons: string[];
}

export interface ClubFitterResult {
  shafts: ScoredOption<import("./equipment").ShaftSpec>[];
  heads: ScoredOption<import("./equipment").HeadSpec>[];
  currentShaftNote?: string;
  currentHeadNote?: string;
}
