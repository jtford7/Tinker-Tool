import { readSheet } from "read-excel-file/browser";
import { CLUB_TYPES, type ClubType } from "../../types/club";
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
import { findHeadByLabel, findShaftByLabel, findBallByLabel } from "./equipmentLists";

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

  // Match each row by its own Club-name cell (column A) rather than assuming a fixed row order —
  // once a workbook leaves this app, rows can get reordered, or a whole row deleted (e.g. someone
  // removes "MiniDriver" because they don't carry one). A positional match (row 2+i = CLUB_TYPES[i])
  // would silently shift every row after that disturbance onto the wrong club with no warning.
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    if (!row) continue;
    const label = cellToString(row[0]);
    if (!label) continue;

    if (label.toLowerCase() === "ball") {
      const ballLabel = cellToString(row[1]);
      if (ballLabel) {
        const ball = findBallByLabel(ballLabel);
        if (ball) bag.ballId = ball.id;
        else warnings.push(`${sheetLabel}: couldn't match ball "${ballLabel}" to the catalog — skipped.`);
      }
      continue;
    }

    const club = normalizeClubName(label) ?? (CLUB_TYPES.includes(label as ClubType) ? (label as ClubType) : null);
    if (!club) {
      warnings.push(`${sheetLabel} row ${r + 1}: couldn't recognize club "${label}" — skipped.`);
      continue;
    }

    const headLabel = cellToString(row[1]);
    const shaftLabelStr = cellToString(row[2]);
    const flexRaw = cellToString(row[3]);
    const weight = cellToNumber(row[4]);
    const loft = cellToNumber(row[5]);

    if (!headLabel && !shaftLabelStr && !flexRaw && Number.isNaN(weight) && Number.isNaN(loft)) continue;

    const build: NonNullable<BagEquipment["builds"][ClubType]> = {};
    if (headLabel) {
      const head = findHeadByLabel(headLabel);
      if (head) build.headId = head.id;
      else warnings.push(`${sheetLabel} (${club}): couldn't match head "${headLabel}" — skipped.`);
    }
    if (shaftLabelStr) {
      const shaft = findShaftByLabel(shaftLabelStr);
      if (shaft) build.shaftId = shaft.id;
      else warnings.push(`${sheetLabel} (${club}): couldn't match shaft "${shaftLabelStr}" — skipped.`);
    }
    if (flexRaw && (FLEX_OPTIONS as readonly string[]).includes(flexRaw)) {
      build.shaftFlex = flexRaw as ShaftFlex;
    }
    if (Number.isFinite(weight)) build.shaftWeightGrams = weight;
    if (Number.isFinite(loft)) build.loftDeg = loft;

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
