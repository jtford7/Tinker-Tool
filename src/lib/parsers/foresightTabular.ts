import readXlsxFile from "read-excel-file/browser";
import {
  csvTextToGrid,
  gridHasRecognizableHeader,
  parseTabularGrid,
  type Grid,
  type TabularFormatSpec,
  type TabularParseResult,
} from "./tabular";

/**
 * Column layout verified against a real Foresight Sports GCQuad session export (.xlsx), inspected
 * directly — a 3-sheet workbook ("Session Info", "Shot Data", "Club Averages") covering a full bag
 * (driver through lob wedge). Two things the earlier secondhand-sourced spec got wrong:
 *   - The workbook's first sheet is metadata, not shot data — `parseForesightXlsx` below scans all
 *     sheets for the one with a recognizable header row instead of assuming sheet 1.
 *   - Every metric column carries its unit in the header (e.g. "Ball Speed (mph)"), which the old
 *     unit-less aliases never matched at all — the parser found zero columns against a real file.
 * Peak Height is reported in yards here (confirmed against Foresight's own "2023 Ball & Club Data"
 * reference guide's optimal-launch table, which lists yards for every distance-family column) and
 * converted to feet on import, since that's this app's canonical unit elsewhere (TrackMan reports
 * feet directly). Total Spin — the resultant magnitude, matching TrackMan's "Spin Rate" — is
 * preferred over the Backspin component when both are present. Launch Direction, Sidespin, Roll
 * Distance, and Face to Path don't have a home in this app's shot-metric schema and are dropped;
 * Offline/curve distance isn't in this export's shot-level rows at all (only per-club summaries
 * would carry a dispersion figure), so it stays unavailable for Foresight imports.
 */
const YARDS_TO_FEET = 3;

const FORESIGHT_SPEC: TabularFormatSpec = {
  source: "foresight",
  clubColumnAliases: ["club", "clubtype", "clubname"],
  headerSniffAliases: ["ballspeedmph", "ballspeed", "clubspeedmph", "clubheadspeed"],
  metricAliases: {
    clubSpeed: ["clubspeedmph", "clubheadspeedmph", "clubspeed", "clubheadspeed"],
    ballSpeed: ["ballspeedmph", "ballspeed"],
    smashFactor: ["smashfactor"],
    launchAngle: ["launchangledeg", "launchanglevertical", "launchangle"],
    spinRate: ["totalspinrpm", "totalspin", "backspinrpm", "backspin", "spinrate"],
    spinAxis: ["spinaxisdeg", "spinaxis"],
    attackAngle: ["attackangledeg", "angleofattack", "attackangle"],
    clubPath: ["clubpathdeg", "clubpath"],
    faceAngle: ["faceangledeg", "faceangle"],
    dynamicLoft: ["dynamicloftdeg", "dynamicloft"],
    spinLoft: ["spinloftdeg", "spinloft"],
    carryDistance: ["carrydistanceyds", "carrydistance", "carry"],
    totalDistance: ["totaldistanceyds", "totaldistance", "total"],
    peakHeight: ["peakheightyds", "peakheight"],
    descentAngle: ["descentangledeg", "descentangle"],
    curveDistance: ["offlinedistance", "curvature", "sideangle"],
  },
  metricUnitConversions: {
    peakHeight: (yards) => yards * YARDS_TO_FEET,
  },
};

async function readForesightGrid(file: File): Promise<Grid> {
  if (file.name.toLowerCase().endsWith(".csv")) {
    return csvTextToGrid(await file.text());
  }
  // Foresight's own multi-sheet workbooks put shot data on whichever sheet has a header row
  // matching our sniff aliases, not necessarily the first sheet.
  const sheets = await readXlsxFile(file);
  const grids = sheets.map((s) => s.data as Grid);
  const match = grids.find((grid) => gridHasRecognizableHeader(grid, FORESIGHT_SPEC.headerSniffAliases));
  return match ?? grids[0] ?? [];
}

export async function parseForesightTabular(file: File): Promise<TabularParseResult> {
  const grid = await readForesightGrid(file);
  return parseTabularGrid(grid, FORESIGHT_SPEC);
}
