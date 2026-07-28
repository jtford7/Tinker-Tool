import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { newShot } from "../newShot";
import { normalizeClubName } from "./clubName";
import type { ClubType } from "../../types/club";
import type { ShotEntry } from "../../types/shot";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

/**
 * Column layout verified against a real Foresight Sports GCQuad "Session Report" PDF export — a
 * "Club Averages" summary table (skipped; this parser reads shot-level data) followed by a
 * "Shot-by-Shot Detail" table repeated across pages: `# Club Type Club Spd Ball Spd Smash Launch°
 * Backspin Sidespin Carry Total`. Cross-checked against a same-session Foresight XLSX export of
 * the identical shots (see foresightTabular.ts):
 *   - Spin Rate isn't printed directly in this report, but sqrt(backspin² + sidespin²) reproduces
 *     the XLSX's "Total Spin" column to within rounding on every shot checked — a Pythagorean
 *     identity, since Total Spin is defined as the magnitude of the combined backspin/sidespin
 *     vector — so it's computed here rather than left unavailable.
 *   - Spin Axis, by contrast, is NOT reproducible from backspin/sidespin alone — arctan(sidespin /
 *     backspin) diverges from the XLSX's real Spin Axis by several degrees on every shot checked
 *     (Foresight's actual spin-axis convention isn't a simple ratio of these two numbers), so it
 *     stays unavailable here rather than shipping a number that only looks derived.
 *   - Attack Angle, Club Path, Face Angle, Dynamic Loft, Spin Loft, Peak Height, Descent Angle, and
 *     Curve Distance aren't in this report format at all (only in the fuller XLSX/CSV export).
 */
const CLUB_TYPE_MARKERS = new Set(["Prac", "Full"]);
const ROW_COLUMN_COUNT = 8; // ClubSpd, BallSpd, Smash, Launch, Backspin, Sidespin, Carry, Total

export interface ParsedForesightPdfClub {
  rawName: string;
  club: ClubType | null;
  shots: ShotEntry[];
}

export interface ParsedForesightPdfImport {
  clubs: ParsedForesightPdfClub[];
  warnings: string[];
}

function parseValue(token: string): number {
  const n = Number.parseFloat(token);
  return Number.isFinite(n) ? n : NaN;
}

function rowToShot(club: ClubType, values: number[]): ShotEntry {
  const [clubSpeed, ballSpeed, smashFactor, launchAngle, backspin, sidespin, carryDistance, totalDistance] =
    values;
  const shot = newShot(club);
  shot.source = "foresight";
  shot.metrics = {
    ...shot.metrics,
    clubSpeed,
    ballSpeed,
    smashFactor,
    launchAngle,
    spinRate: Math.sqrt(backspin * backspin + sidespin * sidespin),
    carryDistance,
    totalDistance,
    spinAxis: NaN,
    attackAngle: NaN,
    clubPath: NaN,
    faceAngle: NaN,
    dynamicLoft: NaN,
    spinLoft: NaN,
    peakHeight: NaN,
    descentAngle: NaN,
    curveDistance: NaN,
  };
  return shot;
}

interface PageRow {
  clubName: string;
  values: number[];
}

/** Extracts shot rows from one page's token stream, picking up wherever `nextIndex` left off — the
 *  report's row numbering (the leading "#" column) runs continuously across pages, not per page. */
function parsePageTokens(tokens: string[], startIndex: number): { rows: PageRow[]; nextIndex: number } {
  const anchor = tokens.indexOf("Sidespin");
  if (anchor === -1) return { rows: [], nextIndex: startIndex }; // no shot-detail table on this page

  const rows: PageRow[] = [];
  let nextIndex = startIndex;
  let i = anchor + 1;
  while (i < tokens.length) {
    if (tokens[i] !== String(nextIndex)) {
      i++;
      continue;
    }
    // Found the row's leading index — consume club-name tokens up to the Prac/Full marker.
    let j = i + 1;
    const nameTokens: string[] = [];
    while (j < tokens.length && !CLUB_TYPE_MARKERS.has(tokens[j])) {
      nameTokens.push(tokens[j]);
      j++;
    }
    if (j >= tokens.length || nameTokens.length === 0) break; // no marker found — not a real row

    const values = tokens.slice(j + 1, j + 1 + ROW_COLUMN_COUNT).map(parseValue);
    if (values.length !== ROW_COLUMN_COUNT || values.some((v) => Number.isNaN(v))) break;

    rows.push({ clubName: nameTokens.join(" "), values });
    nextIndex++;
    i = j + 1 + ROW_COLUMN_COUNT;
  }

  return { rows, nextIndex };
}

export async function parseForesightPdf(file: File): Promise<ParsedForesightPdfImport> {
  const buffer = await file.arrayBuffer();
  const doc = await pdfjsLib.getDocument({ data: buffer }).promise;

  const byClub = new Map<string, { club: ClubType | null; shots: ShotEntry[] }>();
  const unmapped = new Set<string>();
  let nextIndex = 1;

  for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
    const page = await doc.getPage(pageNum);
    const content = await page.getTextContent();
    const tokens = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const { rows, nextIndex: updated } = parsePageTokens(tokens, nextIndex);
    nextIndex = updated;

    for (const row of rows) {
      const club = normalizeClubName(row.clubName);
      if (!club) unmapped.add(row.clubName);
      const shot = rowToShot(club ?? ("Driver" as ClubType), row.values);
      const bucket = byClub.get(row.clubName) ?? { club, shots: [] };
      bucket.shots.push(shot);
      byClub.set(row.clubName, bucket);
    }
  }

  const warnings: string[] = [];
  if (nextIndex === 1) {
    warnings.push("Couldn't locate a shot-by-shot detail table in this PDF.");
  }
  for (const raw of unmapped) {
    warnings.push(`Couldn't map club name "${raw}" — mark it manually in the preview.`);
  }
  if (nextIndex > 1) {
    warnings.push(
      "Spin Axis, Attack Angle, Club Path, Face Angle, Dynamic Loft, Spin Loft, Peak Height, Descent Angle, and Curve Distance aren't in this report format and import as unavailable.",
    );
  }

  const clubs = Array.from(byClub.entries()).map(([rawName, v]) => ({
    rawName,
    club: v.club,
    shots: v.shots,
  }));

  return { clubs, warnings };
}
