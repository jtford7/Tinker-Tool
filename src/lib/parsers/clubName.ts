import { CLUB_TYPES, type ClubType } from "../../types/club";

/**
 * Normalizes a launch monitor's club label (TrackMan uses names like "Driver", "4Iron",
 * "PitchingWedge", "50Wedge"; Foresight tends to use similar conventions) into our ClubType.
 * Loft-named wedges (e.g. "50Wedge") are bucketed by loft since there's no bounce/grind info
 * in these exports: <=48 PW, 49-53 GW, 54-57 SW, >=58 LW.
 */
export function normalizeClubName(raw: string): ClubType | null {
  const s = raw.trim().toLowerCase().replace(/\s+/g, "");

  if (s === "driver" || s === "dr") return "Driver";
  if (s === "minidriver" || s === "mini") return "MiniDriver";
  if (s === "utilityiron" || s === "drivingiron" || s === "ui" || s === "di") return "UI";

  if (s === "pitchingwedge" || s === "pw" || s === "p") return "PW";
  if (s === "gapwedge" || s === "approachwedge" || s === "gw" || s === "aw" || s === "a") return "GW";
  if (s === "sandwedge" || s === "sw" || s === "s") return "SW";
  if (s === "lobwedge" || s === "lw" || s === "l") return "LW";

  // Loft-named wedges (TrackMan combine reports use "50Wedge"/"50W" style labels) — check before
  // the wood/hybrid regexes below, since a two-digit loft number would otherwise misparse as one.
  const loftWedgeMatch = s.match(/^(\d+)(?:°|deg)?wedge$/) || s.match(/^(\d{2})w$/);
  if (loftWedgeMatch) {
    const loft = Number.parseInt(loftWedgeMatch[1], 10);
    if (loft <= 48) return "PW";
    if (loft <= 53) return "GW";
    if (loft <= 57) return "SW";
    return "LW";
  }

  const woodMatch = s.match(/^(\d+)w(?:ood)?$/);
  if (woodMatch) {
    const candidate = `${woodMatch[1]}W` as ClubType;
    if (CLUB_TYPES.includes(candidate)) return candidate;
  }

  const hybridMatch = s.match(/^(\d+)h(?:ybrid)?$/);
  if (hybridMatch) {
    const candidate = `${hybridMatch[1]}H` as ClubType;
    if (CLUB_TYPES.includes(candidate)) return candidate;
  }

  const ironMatch = s.match(/^(\d+)i(?:ron)?$/);
  if (ironMatch) {
    const candidate = `${ironMatch[1]}i` as ClubType;
    if (CLUB_TYPES.includes(candidate)) return candidate;
  }

  return null;
}
