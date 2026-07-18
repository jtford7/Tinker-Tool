import type { ShotMetrics } from "../../types/shot";
import { METRIC_COLUMNS, METRIC_LABELS } from "../../types/shot";
import { csvTextToGrid, type Grid } from "./tabular";

function normalize(s: string): string {
  return s.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Alias sets per metric, seeded from our own table's column labels (so copy/pasting straight
 *  out of this app's own entry table round-trips) plus common TrackMan/Foresight-style names. */
const ALIASES: Record<keyof ShotMetrics, string[]> = {
  ballSpeed: [normalize(METRIC_LABELS.ballSpeed), "ball"],
  clubSpeed: [normalize(METRIC_LABELS.clubSpeed), "club", "clubheadspeed"],
  smashFactor: [normalize(METRIC_LABELS.smashFactor), "smash", "smashfac"],
  launchAngle: [normalize(METRIC_LABELS.launchAngle), "launchang", "launch"],
  spinRate: [normalize(METRIC_LABELS.spinRate), "spin", "totalspin", "backspin"],
  spinAxis: [normalize(METRIC_LABELS.spinAxis)],
  attackAngle: [normalize(METRIC_LABELS.attackAngle), "attackang", "aoa", "angleofattack"],
  clubPath: [normalize(METRIC_LABELS.clubPath), "path"],
  faceAngle: [normalize(METRIC_LABELS.faceAngle), "face"],
  dynamicLoft: [normalize(METRIC_LABELS.dynamicLoft), "dynloft", "dloft"],
  spinLoft: [normalize(METRIC_LABELS.spinLoft)],
  carryDistance: [normalize(METRIC_LABELS.carryDistance), "carrydistance", "carryflatlength"],
  totalDistance: [normalize(METRIC_LABELS.totalDistance), "total"],
  peakHeight: [normalize(METRIC_LABELS.peakHeight), "height", "maxheightheight"],
  descentAngle: [normalize(METRIC_LABELS.descentAngle), "landang", "landingangle", "carryflatlandangle"],
  curveDistance: [normalize(METRIC_LABELS.curveDistance), "side", "sidetotal", "offlinedistance"],
};

function cellToNumber(cell: Grid[number][number]): number {
  if (cell === null || cell === undefined || cell === "") return NaN;
  if (typeof cell === "number") return cell;
  const s = String(cell).trim();
  if (s === "-" || s === "") return NaN;
  const n = Number.parseFloat(s);
  return Number.isFinite(n) ? n : NaN;
}

export interface PasteImportResult {
  metricsRows: ShotMetrics[];
  warnings: string[];
}

/** Parses a pasted block (tab-separated, as Excel/Sheets/most launch monitor UIs copy, or
 *  comma-separated as a fallback). Tries header-based column matching first; if the first row
 *  doesn't look like a recognizable header, falls back to positional matching against this app's
 *  own column order — so pasting straight from this app's own table, headerless, also works. */
export function parsePastedShots(text: string): PasteImportResult {
  const trimmed = text.trim();
  if (!trimmed) return { metricsRows: [], warnings: ["Nothing to parse."] };

  const delimiter = trimmed.split("\n")[0].includes("\t") ? "\t" : ",";
  const grid: Grid =
    delimiter === "\t"
      ? trimmed.split(/\r\n|\r|\n/).map((line) => line.split("\t"))
      : csvTextToGrid(trimmed);

  if (grid.length === 0) return { metricsRows: [], warnings: ["Nothing to parse."] };

  const firstRow = grid[0].map((c) => normalize(String(c ?? "")));
  const headerMatchCount = firstRow.filter((cell) =>
    (Object.values(ALIASES) as string[][]).some((aliases) => aliases.includes(cell)),
  ).length;

  const warnings: string[] = [];
  let dataRows: Grid;
  let colIndexOf: (key: keyof ShotMetrics) => number | undefined;

  if (headerMatchCount >= 3) {
    // Header-based: map each metric to whichever column matches its alias set.
    const colIdx: Partial<Record<keyof ShotMetrics, number>> = {};
    for (const key of METRIC_COLUMNS) {
      const idx = firstRow.findIndex((h) => ALIASES[key].includes(h));
      if (idx !== -1) colIdx[key] = idx;
    }
    colIndexOf = (key) => colIdx[key];
    dataRows = grid.slice(1);
    const missing = METRIC_COLUMNS.filter((k) => colIdx[k] === undefined);
    if (missing.length > 0) {
      warnings.push(`Columns not recognized in the pasted header (left unset): ${missing.map((k) => METRIC_LABELS[k]).join(", ")}.`);
    }
  } else {
    // Positional fallback: assume the same column order as this app's own entry table.
    colIndexOf = (key) => {
      const i = METRIC_COLUMNS.indexOf(key);
      return i === -1 ? undefined : i;
    };
    dataRows = grid;
    warnings.push(
      `No recognizable header row found — assumed columns are in this table's order (${METRIC_COLUMNS.map((k) => METRIC_LABELS[k]).join(", ")}).`,
    );
  }

  const metricsRows: ShotMetrics[] = [];
  for (const row of dataRows) {
    if (row.every((c) => String(c ?? "").trim() === "")) continue; // blank row
    const metrics = {} as ShotMetrics;
    for (const key of METRIC_COLUMNS) {
      const idx = colIndexOf(key);
      metrics[key] = idx === undefined ? NaN : cellToNumber(row[idx]);
    }
    metricsRows.push(metrics);
  }

  if (metricsRows.length === 0) warnings.push("No data rows found in the pasted text.");

  return { metricsRows, warnings };
}
