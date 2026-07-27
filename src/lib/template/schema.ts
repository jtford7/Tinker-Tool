export const SHEET_LISTS = "Lists";
export const SHEET_SHOT_DATA = "Shot Data";
export const SHEET_CURRENT_EQUIPMENT = "Current Equipment";
export const SHEET_CANDIDATE_EQUIPMENT = "Candidate Equipment";
export const SHEET_HEAD_REFERENCE = "Head Reference";
export const SHEET_SHAFT_REFERENCE = "Shaft Reference";
export const SHEET_BALL_REFERENCE = "Ball Reference";

/** Column letters on the Lists sheet, one per lookup list. */
export const LISTS_COLUMNS = {
  driver: "A",
  wood: "B",
  hybrid: "C",
  iron: "D",
  wedge: "E",
  woodShaft: "F",
  ironShaft: "G",
  ball: "H",
} as const;

export const FLEX_OPTIONS = ["L", "A", "R", "S", "X"] as const;

export const TEMPLATE_FILENAME = "tinker-tool-template.xlsx";
