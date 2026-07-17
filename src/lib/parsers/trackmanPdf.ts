import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { newShot } from "../newShot";
import { normalizeClubName } from "./clubName";
import type { ClubType } from "../../types/club";
import type { ShotEntry } from "../../types/shot";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

/**
 * Column order for the "TrackMan Report" combine-style PDF export: a fixed 10-column table per
 * club (Club Speed, Ball Speed, Smash Fac., Attack Ang., Launch Ang., Spin Rate, Height, Land.
 * Ang., Carry, Total), followed by Average/Consistency summary rows this parser ignores in favor
 * of computing its own median/std dev, then a date + club name footer. This report format does
 * NOT include spin axis, club path, face angle, dynamic loft, spin loft, or curve/side — those
 * come from full session exports, which we don't have a sample of yet.
 */
const COLUMN_COUNT = 10;

export interface ParsedTrackmanClub {
  rawName: string;
  club: ClubType | null;
  shots: ShotEntry[];
}

export interface ParsedTrackmanImport {
  clubs: ParsedTrackmanClub[];
  warnings: string[];
}

function parseValue(token: string): number {
  if (token === "-" || token === "") return NaN;
  const n = Number.parseFloat(token);
  return Number.isFinite(n) ? n : NaN;
}

function rowToShot(club: ClubType, values: number[]): ShotEntry {
  const shot = newShot(club);
  shot.source = "trackman";
  shot.metrics = {
    ...shot.metrics,
    clubSpeed: values[0],
    ballSpeed: values[1],
    smashFactor: values[2],
    attackAngle: values[3],
    launchAngle: values[4],
    spinRate: values[5],
    peakHeight: values[6],
    descentAngle: values[7],
    carryDistance: values[8],
    totalDistance: values[9],
    // not present in this report format
    spinAxis: NaN,
    clubPath: NaN,
    faceAngle: NaN,
    dynamicLoft: NaN,
    spinLoft: NaN,
    curveDistance: NaN,
  };
  return shot;
}

function parsePageTokens(tokens: string[]): {
  rows: number[][];
  clubName?: string;
} {
  const rowStartIndices: number[] = [];
  let averageIndex = -1;
  let consistencyIndex = -1;

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (averageIndex === -1 && /^\d+\.$/.test(t)) rowStartIndices.push(i);
    if (t === "Average" && averageIndex === -1) averageIndex = i;
    if (t === "Consistency" && consistencyIndex === -1) consistencyIndex = i;
  }

  if (averageIndex === -1) {
    // Not a per-club data table page (cover/dispersion/trajectory page).
    return { rows: [] };
  }

  const rows: number[][] = [];
  for (const start of rowStartIndices) {
    const values = tokens.slice(start + 1, start + 1 + COLUMN_COUNT).map(parseValue);
    if (values.length === COLUMN_COUNT) rows.push(values);
  }

  const afterConsistency =
    consistencyIndex >= 0 ? tokens.slice(consistencyIndex + 1 + COLUMN_COUNT) : [];
  // afterConsistency: [date, clubName, shortCode?]
  const clubName = afterConsistency.length >= 2 ? afterConsistency[1] : undefined;

  return { rows, clubName };
}

export async function parseTrackmanPdf(file: File): Promise<ParsedTrackmanImport> {
  const buffer = await file.arrayBuffer();
  const doc = await pdfjsLib.getDocument({ data: buffer }).promise;

  const clubs: ParsedTrackmanClub[] = [];
  const warnings: string[] = [];

  for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
    const page = await doc.getPage(pageNum);
    const content = await page.getTextContent();
    const tokens = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const { rows, clubName } = parsePageTokens(tokens);
    if (!clubName) continue; // non-data page (cover/dispersion/trajectory)

    const club = normalizeClubName(clubName);
    if (!club) {
      warnings.push(`Page ${pageNum}: couldn't map club name "${clubName}" — skipped.`);
      continue;
    }

    const shots = rows.map((values) => rowToShot(club, values));
    clubs.push({ rawName: clubName, club, shots });
  }

  return { clubs, warnings };
}
