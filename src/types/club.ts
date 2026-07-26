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
  if (["PW", "GW", "SW", "LW"].includes(club)) return "wedge";
  if (club.endsWith("W")) return "wood";
  if (club.endsWith("H")) return "hybrid";
  return "iron";
}

/** Full-word display label for club pills ("7i" -> "7 Iron"); wedges/Driver keep their short code
 *  since those are already the conventional names golfers use. */
export function clubDisplayLabel(club: ClubType): string {
  const m = club.match(/^(\d+)([WHi])$/);
  if (!m) return club;
  const [, num, letter] = m;
  const suffix = letter === "W" ? "Wood" : letter === "H" ? "Hybrid" : "Iron";
  return `${num} ${suffix}`;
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
