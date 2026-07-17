import { readSheet } from "read-excel-file/browser";
import {
  csvTextToGrid,
  parseTabularGrid,
  type Grid,
  type TabularFormatSpec,
  type TabularParseResult,
} from "./tabular";

/**
 * ⚠️ UNVERIFIED. Unlike the TrackMan parser, no real Foresight GCQuad/GC3 CSV/XLSX export was
 * available to build this against — every forum/blog post describing the column layout blocked
 * automated fetching, and no downloadable sample file could be found. This column list and naming
 * is reconstructed secondhand from blog-post summaries of Foresight's "Create Custom Report"
 * export fields, not confirmed spelling/order/units from an actual file. Treat results from this
 * parser with real skepticism and replace this spec the moment a real sample export shows up.
 */
const FORESIGHT_SPEC: TabularFormatSpec = {
  source: "foresight",
  clubColumnAliases: ["club", "clubtype", "clubname"],
  headerSniffAliases: ["ballspeed", "clubheadspeed"],
  metricAliases: {
    clubSpeed: ["clubheadspeed", "clubspeed"],
    ballSpeed: ["ballspeed"],
    smashFactor: ["smashfactor"],
    launchAngle: ["launchanglevertical", "launchangle"],
    spinRate: ["totalspin", "backspin", "spinrate"],
    spinAxis: ["spinaxis"],
    attackAngle: ["angleofattack", "attackangle"],
    clubPath: ["clubpath"],
    faceAngle: ["faceangle"],
    dynamicLoft: ["dynamicloft"],
    spinLoft: ["spinloft"],
    carryDistance: ["carrydistance", "carry"],
    totalDistance: ["totaldistance", "total"],
    peakHeight: ["peakheight"],
    descentAngle: ["descentangle"],
    curveDistance: ["offlinedistance", "curvature", "sideangle"],
  },
};

export async function parseForesightTabular(file: File): Promise<TabularParseResult> {
  const grid: Grid = file.name.toLowerCase().endsWith(".csv")
    ? csvTextToGrid(await file.text())
    : ((await readSheet(file)) as Grid);
  const result = parseTabularGrid(grid, FORESIGHT_SPEC);
  return {
    ...result,
    warnings: [
      "⚠️ The Foresight parser is unverified — built from secondhand column-name lists, not a real sample file. Double-check every value against your original export.",
      ...result.warnings,
    ],
  };
}
