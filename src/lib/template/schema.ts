export const SHEET_LISTS = "Lists";
export const SHEET_SHOT_DATA = "Shot Data";
export const SHEET_CURRENT_EQUIPMENT = "Current Equipment";
export const SHEET_CANDIDATE_EQUIPMENT = "Candidate Equipment";
export const SHEET_HEAD_REFERENCE = "Head Reference";
export const SHEET_SHAFT_REFERENCE = "Shaft Reference";
export const SHEET_BALL_REFERENCE = "Ball Reference";

/** Column letters on the Lists sheet, one per lookup list. Equipment-sheet rows are generic bag
 *  slots (the club isn't known until the golfer picks it), so Head/Shaft dropdowns can't be
 *  narrowed to one category the way per-club rows could — every slot offers the same two
 *  all-categories lists instead. */
export const LISTS_COLUMNS = {
  allHeads: "A",
  allShafts: "B",
} as const;

export const FLEX_OPTIONS = ["L", "A", "R", "S", "X"] as const;

/** Real bags carry at most 14 clubs; the putter doesn't have swing-metric or head/shaft data worth
 *  tracking here, so the template offers 13 slots for everything else. */
export const BAG_SLOTS = 13;

export const TEMPLATE_FILENAME = "tinker-tool-template.xlsx";
