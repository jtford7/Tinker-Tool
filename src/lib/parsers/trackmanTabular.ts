import { readSheet } from "read-excel-file/browser";
import {
  csvTextToGrid,
  parseTabularGrid,
  type Grid,
  type TabularFormatSpec,
  type TabularParseResult,
} from "./tabular";

/**
 * Column layout verified against a real TrackMan Performance Studio CSV export (full session,
 * "Trackman CSV" format) — header row + a units row (e.g. "[mph]") + one row per shot. Source:
 * https://github.com/tim-blackmore/launch-monitor-regression (data.csv), inspected directly.
 * That sample only contained Driver shots, so iron/wedge club-name spelling in this export
 * ("4 Iron", "Pitching Wedge", etc.) is inferred from the TrackMan Report PDF's naming convention
 * rather than confirmed against a real multi-club file.
 */
const TRACKMAN_SPEC: TabularFormatSpec = {
  source: "trackman",
  clubColumnAliases: ["club"],
  headerSniffAliases: ["clubspeed", "ballspeed"],
  metricAliases: {
    clubSpeed: ["clubspeed"],
    ballSpeed: ["ballspeed"],
    smashFactor: ["smashfactor", "smashfac"],
    launchAngle: ["launchangle", "launchang"],
    spinRate: ["spinrate"],
    spinAxis: ["spinaxis"],
    attackAngle: ["attackangle", "attackang"],
    clubPath: ["clubpath"],
    faceAngle: ["faceangle"],
    dynamicLoft: ["dynloft", "dynamicloft", "dloft"],
    spinLoft: ["spinloft"],
    carryDistance: ["carryflatlength", "carry"],
    totalDistance: ["total", "totaldistance"],
    peakHeight: ["maxheightheight", "height", "peakheight"],
    descentAngle: ["carryflatlandangle", "landang", "landingangle", "descentangle"],
    curveDistance: ["sidetotal", "side", "curve"],
  },
};

export async function parseTrackmanTabular(file: File): Promise<TabularParseResult> {
  const grid: Grid = file.name.toLowerCase().endsWith(".csv")
    ? csvTextToGrid(await file.text())
    : ((await readSheet(file)) as Grid);
  return parseTabularGrid(grid, TRACKMAN_SPEC);
}
