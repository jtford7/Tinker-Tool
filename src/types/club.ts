/** Canonical club taxonomy, listed in the fixed order every part of the app displays/sorts
 *  clubs in — driver down through the shortest wedge — regardless of the order clubs were
 *  added, imported, or how a launch monitor's export happened to list them. Hybrids are
 *  ordered lowest-to-highest loft (their numbering already runs that way); irons are grouped
 *  into long/mid/short per convention rather than split individually. */
export const CLUB_TYPES = [
  "Driver",
  "MiniDriver",
  "2W",
  "3W",
  "5W",
  "7W",
  "9W",
  "2H",
  "3H",
  "4H",
  "5H",
  "UI",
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

/** Position in the canonical order — use to sort any list of clubs consistently, independent of
 *  insertion/import order. */
const CLUB_ORDER_INDEX: Record<ClubType, number> = Object.fromEntries(
  CLUB_TYPES.map((c, i) => [c, i]),
) as Record<ClubType, number>;

export function clubOrderIndex(club: ClubType): number {
  return CLUB_ORDER_INDEX[club];
}

export function byClubOrder(a: ClubType, b: ClubType): number {
  return clubOrderIndex(a) - clubOrderIndex(b);
}

export type ClubCategory = "driver" | "wood" | "hybrid" | "iron" | "wedge";

/** The utility/driving iron (UI) is categorized as "iron" — same shaft catalog, same head-color
 *  treatment — since it's functionally an iron, just longer/lower-lofted than the numbered set. */
export function categoryOf(club: ClubType): ClubCategory {
  if (club === "Driver" || club === "MiniDriver") return "driver";
  if (["PW", "GW", "SW", "LW"].includes(club)) return "wedge";
  if (club.endsWith("W")) return "wood";
  if (club.endsWith("H")) return "hybrid";
  return "iron";
}

const DISPLAY_LABELS: Partial<Record<ClubType, string>> = {
  MiniDriver: "Mini Driver",
  UI: "Utility Iron",
};

/** Full-word display label for club pills ("7i" -> "7 Iron"); wedges/Driver keep their short code
 *  since those are already the conventional names golfers use. */
export function clubDisplayLabel(club: ClubType): string {
  if (DISPLAY_LABELS[club]) return DISPLAY_LABELS[club]!;
  const m = club.match(/^(\d+)([WHi])$/);
  if (!m) return club;
  const [, num, letter] = m;
  const suffix = letter === "W" ? "Wood" : letter === "H" ? "Hybrid" : "Iron";
  return `${num} ${suffix}`;
}

/** Nominal loft used as a fallback ordering/gapping reference when no head spec is attached, and
 *  as the starting default for a club's editable loft (see `ClubBuild.loftDeg`) — standard PW/GW/
 *  SW/LW lofts golfers expect, changeable per-build from there. */
export const NOMINAL_LOFT: Record<ClubType, number> = {
  Driver: 10.5,
  MiniDriver: 13.5,
  "2W": 13,
  "3W": 15,
  "5W": 18,
  "7W": 21,
  "9W": 24,
  "2H": 17,
  "3H": 19,
  "4H": 22,
  "5H": 25,
  UI: 19,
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
