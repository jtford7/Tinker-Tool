import type { ShotEntry, ShotMetrics } from "../../types/shot";
import type { ClubType } from "../../types/club";
import { newShot } from "../newShot";
import { normalizeClubName } from "./clubName";

export type Grid = (string | number | null | undefined)[][];

/** Minimal RFC4180-ish CSV parse: handles quoted fields with embedded commas/quotes. */
export function csvTextToGrid(text: string): Grid {
  const rows: Grid = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += c;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

export function normalizeHeader(s: string): string {
  return s.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Alias lists are matched against a normalized header (lowercased, punctuation/spaces stripped),
 *  so "Dyn. Loft", "Dynamic Loft", and "dynloft" all resolve the same way. */
export type ColumnAliases = Partial<Record<keyof ShotMetrics, string[]>>;

export interface TabularFormatSpec {
  /** Aliases (normalized) that identify the club-name column. */
  clubColumnAliases: string[];
  /** Aliases (normalized) for each metric column. Listed in priority order — when a file's header
   *  row contains columns matching more than one alias for the same metric (e.g. both "Backspin"
   *  and "Total Spin"), the earliest-listed alias wins, regardless of which column appears first
   *  left-to-right in the file. */
  metricAliases: ColumnAliases;
  /** At least one of these normalized headers must be present in a row for it to be treated as
   *  the header row (used to locate the header among title/metadata rows some exports prepend). */
  headerSniffAliases: string[];
  /** Per-metric conversion applied to every parsed value after the raw number is read — for a
   *  format that reports a field in different units than this app's canonical unit (e.g. Foresight
   *  exports Peak Height in yards; this app stores it in feet). */
  metricUnitConversions?: Partial<Record<keyof ShotMetrics, (raw: number) => number>>;
  source: ShotEntry["source"];
}

export interface TabularParseResult {
  clubs: { rawName: string; club: ClubType | null; shots: ShotEntry[] }[];
  warnings: string[];
}

function cellToString(cell: Grid[number][number]): string {
  if (cell === null || cell === undefined) return "";
  return String(cell).trim();
}

function cellToNumber(cell: Grid[number][number]): number {
  if (cell === null || cell === undefined || cell === "") return NaN;
  if (typeof cell === "number") return cell;
  const s = String(cell).trim();
  if (s === "-" || s === "") return NaN;
  const n = Number.parseFloat(s);
  return Number.isFinite(n) ? n : NaN;
}

function findHeaderRowIndex(rows: Grid, sniffAliases: string[]): number {
  const targets = new Set(sniffAliases.map(normalizeHeader));
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const normalized = rows[i].map((c) => normalizeHeader(cellToString(c)));
    if (normalized.some((h) => targets.has(h))) return i;
  }
  return -1;
}

/** Whether any of the first 15 rows of `grid` looks like a header row for this format — used to
 *  pick the right sheet out of a multi-sheet workbook (e.g. Foresight exports a "Session Info"
 *  metadata sheet before the actual "Shot Data" sheet). */
export function gridHasRecognizableHeader(grid: Grid, sniffAliases: string[]): boolean {
  return findHeaderRowIndex(grid, sniffAliases) !== -1;
}

/** A row of all bracketed units (e.g. "[mph]") or blanks is a units row, not data — skip it. */
function isUnitsRow(row: Grid[number]): boolean {
  const nonEmpty = row.map(cellToString).filter((c) => c.length > 0);
  if (nonEmpty.length === 0) return false;
  return nonEmpty.every((c) => /^\[.*\]$/.test(c));
}

export function parseTabularGrid(grid: Grid, spec: TabularFormatSpec): TabularParseResult {
  const warnings: string[] = [];
  const headerIndex = findHeaderRowIndex(grid, spec.headerSniffAliases);
  if (headerIndex === -1) {
    warnings.push(
      "Couldn't locate a recognizable header row (looked for columns like Club Speed/Ball Speed).",
    );
    return { clubs: [], warnings };
  }

  const headerRow = grid[headerIndex].map((c) => normalizeHeader(cellToString(c)));
  const clubColIdx = headerRow.findIndex((h) => spec.clubColumnAliases.includes(h));
  if (clubColIdx === -1) {
    warnings.push("Couldn't find a club-name column in the header row.");
    return { clubs: [], warnings };
  }

  const metricColIdx: Partial<Record<keyof ShotMetrics, number>> = {};
  for (const [key, aliases] of Object.entries(spec.metricAliases) as [
    keyof ShotMetrics,
    string[],
  ][]) {
    // Try each alias in priority order rather than scanning columns left-to-right, so a more
    // specific alias listed first (e.g. "totalspin") wins over a less-specific one that happens
    // to sit in an earlier column (e.g. "backspin").
    for (const alias of aliases) {
      const idx = headerRow.indexOf(alias);
      if (idx !== -1) {
        metricColIdx[key] = idx;
        break;
      }
    }
  }

  const missingMetrics = (Object.keys(spec.metricAliases) as (keyof ShotMetrics)[]).filter(
    (k) => metricColIdx[k] === undefined,
  );
  if (missingMetrics.length > 0) {
    warnings.push(`Columns not found in this file (imported as unavailable): ${missingMetrics.join(", ")}.`);
  }

  let dataStart = headerIndex + 1;
  if (dataStart < grid.length && isUnitsRow(grid[dataStart])) dataStart += 1;

  const byClub = new Map<string, { club: ClubType | null; shots: ShotEntry[] }>();
  const unmapped = new Set<string>();

  for (let r = dataStart; r < grid.length; r++) {
    const row = grid[r];
    const rawClub = cellToString(row[clubColIdx]);
    if (!rawClub) continue; // blank/trailing row

    const club = normalizeClubName(rawClub);
    if (!club) unmapped.add(rawClub);

    const metrics = {} as ShotMetrics;
    for (const key of Object.keys(spec.metricAliases) as (keyof ShotMetrics)[]) {
      const idx = metricColIdx[key];
      const raw = idx === undefined ? NaN : cellToNumber(row[idx]);
      const convert = spec.metricUnitConversions?.[key];
      metrics[key] = convert && Number.isFinite(raw) ? convert(raw) : raw;
    }

    const shot = newShot(club ?? ("Driver" as ClubType));
    shot.source = spec.source;
    shot.metrics = metrics;

    const bucket = byClub.get(rawClub) ?? { club, shots: [] };
    bucket.shots.push(shot);
    byClub.set(rawClub, bucket);
  }

  for (const raw of unmapped) {
    warnings.push(`Couldn't map club name "${raw}" — mark it manually in the preview.`);
  }

  const clubs = Array.from(byClub.entries()).map(([rawName, v]) => ({
    rawName,
    club: v.club,
    shots: v.shots,
  }));

  return { clubs, warnings };
}
