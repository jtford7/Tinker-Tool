export const CLUB_TYPES = [
  "Driver",
  "3W",
  "4W",
  "5W",
  "7W",
  "2H",
  "3H",
  "4H",
  "5H",
  "2i",
  "3i",
  "4i",
  "5i",
  "6i",
  "7i",
  "8i",
  "9i",
  "PW",
  "GW",
  "SW",
  "LW",
] as const;

export type ClubType = (typeof CLUB_TYPES)[number];

export type ClubCategory = "driver" | "wood" | "hybrid" | "iron" | "wedge";

export function categoryOf(club: ClubType): ClubCategory {
  if (club === "Driver") return "driver";
  if (club.endsWith("W")) return "wood";
  if (club.endsWith("H")) return "hybrid";
  if (["PW", "GW", "SW", "LW"].includes(club)) return "wedge";
  return "iron";
}

/** Nominal loft used only as a fallback ordering/gapping reference when no head spec is attached. */
export const NOMINAL_LOFT: Record<ClubType, number> = {
  Driver: 10.5,
  "3W": 15,
  "4W": 17,
  "5W": 18,
  "7W": 21,
  "2H": 17,
  "3H": 19,
  "4H": 22,
  "5H": 25,
  "2i": 18,
  "3i": 21,
  "4i": 24,
  "5i": 27,
  "6i": 30,
  "7i": 34,
  "8i": 38,
  "9i": 42,
  PW: 46,
  GW: 50,
  SW: 54,
  LW: 58,
};
