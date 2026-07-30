import { readSheet } from "read-excel-file/browser";
import { categoryOf, CLUB_TYPES, type ClubType } from "../../types/club";
import { METRIC_COLUMNS, type ShotEntry, type ShotMetrics } from "../../types/shot";
import type { BagEquipment, ShaftFlex } from "../../types/equipment";
import { newShot } from "../newShot";
import { normalizeClubName } from "../parsers/clubName";
import {
  SHEET_SHOT_DATA,
  SHEET_CURRENT_EQUIPMENT,
  SHEET_CANDIDATE_EQUIPMENT,
  FLEX_OPTIONS,
} from "./schema";
import { findHeadByLabel, findShaftByLabel } from "./equipmentLists";

type Cell = string | number | boolean | Date | null | undefined;
type Row = Cell[];

function cellToString(cell: Cell): string {
  if (cell === null || cell === undefined) return "";
  return String(cell).trim();
}

function cellToNumber(cell: Cell): number {
  if (cell === null || cell === undefined || cell === "") return NaN;
  if (typeof cell === "number") return cell;
  const n = Number.parseFloat(String(cell).trim());
  return Number.isFinite(n) ? n : NaN;
}

export interface ParsedTemplateClub {
  rawName: string;
  club: ClubType | null;
  shots: ShotEntry[];
}

export interface ParsedTemplate {
  shotClubs: ParsedTemplateClub[];
  current: BagEquipment;
  candidate: BagEquipment;
  warnings: string[];
}

function parseShotDataSheet(rows: Row[], warnings: string[]): ParsedTemplateClub[] {
  const byClub = new Map<string, ParsedTemplateClub>();
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const rawClub = cellToString(row[0]);
    if (!rawClub) continue;

    const club = normalizeClubName(rawClub) ?? (CLUB_TYPES.includes(rawClub as ClubType) ? (rawClub as ClubType) : null);
    if (!club) {
      warnings.push(`Shot Data row ${r + 1}: couldn't recognize club "${rawClub}" — skipped.`);
      continue;
    }

    const metrics = {} as ShotMetrics;
    METRIC_COLUMNS.forEach((key, i) => {
      metrics[key] = cellToNumber(row[i + 1]);
    });

    const shot = newShot(club);
    shot.metrics = metrics;

    const bucket = byClub.get(club) ?? { rawName: club, club, shots: [] };
    bucket.shots.push(shot);
    byClub.set(club, bucket);
  }
  return Array.from(byClub.values());
}

function parseEquipmentSheet(rows: Row[], warnings: string[], sheetLabel: string): BagEquipment {
  const bag: BagEquipment = { builds: {} };
  const usedSlotsFor = new Map<ClubType, number>(); // club -> 1-indexed slot row, for duplicate warnings

  // Each row is a generic bag slot (column A = "Slot" number, informational only) — the club it
  // holds comes from column B's dropdown, not the row's position, so slots can be filled in any
  // order and skipped/reordered freely. A golfer only fills in as many slots as clubs they carry;
  // blank slots (no club picked) are silently skipped, not a partial/malformed row.
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    if (!row) continue;
    const clubLabel = cellToString(row[1]);
    if (!clubLabel) continue;

    const club = normalizeClubName(clubLabel) ?? (CLUB_TYPES.includes(clubLabel as ClubType) ? (clubLabel as ClubType) : null);
    if (!club) {
      warnings.push(`${sheetLabel} row ${r + 1}: couldn't recognize club "${clubLabel}" — skipped.`);
      continue;
    }
    if (usedSlotsFor.has(club)) {
      warnings.push(
        `${sheetLabel}: ${club} is picked in more than one slot (rows ${usedSlotsFor.get(club)} and ${r + 1}) — only the first was used.`,
      );
      continue;
    }
    usedSlotsFor.set(club, r + 1);

    const headLabel = cellToString(row[2]);
    const shaftLabelStr = cellToString(row[3]);
    const flexRaw = cellToString(row[4]);
    const weight = cellToNumber(row[5]);
    const loft = cellToNumber(row[6]);
    const lie = cellToNumber(row[7]);
    const length = cellToNumber(row[8]);

    if (!headLabel && !shaftLabelStr && !flexRaw && Number.isNaN(weight) && Number.isNaN(loft) && Number.isNaN(lie) && Number.isNaN(length)) continue;

    const category = categoryOf(club);
    const shaftCategory = category === "iron" || category === "wedge" ? "iron" : "wood";
    const build: NonNullable<BagEquipment["builds"][ClubType]> = {};
    if (headLabel) {
      // Category-aware: brand+model alone isn't unique (manufacturers reuse names like "GT2" or
      // "Stealth" across driver/fairway/hybrid lines within a generation), so the same label can
      // match several catalog heads — pass the slot's own club category to resolve the right one.
      const head = findHeadByLabel(headLabel, category);
      if (head) build.headId = head.id;
      else warnings.push(`${sheetLabel} (${club}): couldn't match head "${headLabel}" — skipped.`);
    }
    if (shaftLabelStr) {
      const shaft = findShaftByLabel(shaftLabelStr, shaftCategory);
      if (shaft) build.shaftId = shaft.id;
      else warnings.push(`${sheetLabel} (${club}): couldn't match shaft "${shaftLabelStr}" — skipped.`);
    }
    if (flexRaw && (FLEX_OPTIONS as readonly string[]).includes(flexRaw)) {
      build.shaftFlex = flexRaw as ShaftFlex;
    }
    if (Number.isFinite(weight)) build.shaftWeightGrams = weight;
    if (Number.isFinite(loft)) build.loftDeg = loft;
    if (Number.isFinite(lie)) build.lieDeg = lie;
    if (Number.isFinite(length)) build.lengthDeltaIn = length;

    if (Object.keys(build).length > 0) bag.builds[club] = build;
  }

  return bag;
}

export async function parseTemplate(file: File): Promise<ParsedTemplate> {
  const warnings: string[] = [];

  const [shotRows, currentRows, candidateRows] = await Promise.all([
    readSheet(file, SHEET_SHOT_DATA) as Promise<Row[]>,
    readSheet(file, SHEET_CURRENT_EQUIPMENT) as Promise<Row[]>,
    readSheet(file, SHEET_CANDIDATE_EQUIPMENT) as Promise<Row[]>,
  ]);

  const shotClubs = parseShotDataSheet(shotRows, warnings);
  const current = parseEquipmentSheet(currentRows, warnings, "Current Equipment");
  const candidate = parseEquipmentSheet(candidateRows, warnings, "Candidate Equipment");

  return { shotClubs, current, candidate, warnings };
}
