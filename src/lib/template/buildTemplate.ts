import writeXlsxFile, { type SheetOptions } from "write-excel-file/browser";
import dataValidation, {
  type DataValidationSheetOptions,
  type DataValidationRule,
} from "@onparallel/write-excel-file-data-validation";
import { CLUB_TYPES, categoryOf, NOMINAL_LOFT, type ClubType } from "../../types/club";
import { METRIC_COLUMNS, METRIC_LABELS, METRIC_UNITS } from "../../types/shot";
import {
  SHEET_LISTS,
  SHEET_SHOT_DATA,
  SHEET_CURRENT_EQUIPMENT,
  SHEET_CANDIDATE_EQUIPMENT,
  SHEET_HEAD_REFERENCE,
  SHEET_SHAFT_REFERENCE,
  SHEET_BALL_REFERENCE,
  LISTS_COLUMNS,
  FLEX_OPTIONS,
  TEMPLATE_FILENAME,
} from "./schema";
import { HEAD_LISTS, SHAFT_LISTS, BALL_LIST } from "./equipmentLists";
import { HEADS, SHAFTS, BALLS } from "../../data/equipment";

type Sheet = SheetOptions<Blob> & DataValidationSheetOptions & { data: unknown };

function listsSheet(): Sheet {
  const columns: { header: string; values: string[] }[] = [
    { header: "Driver Heads", values: HEAD_LISTS.driver },
    { header: "Wood Heads", values: HEAD_LISTS.wood },
    { header: "Hybrid Heads", values: HEAD_LISTS.hybrid },
    { header: "Iron Heads", values: HEAD_LISTS.iron },
    { header: "Wedge Heads", values: HEAD_LISTS.wedge },
    { header: "Wood Shafts", values: SHAFT_LISTS.wood },
    { header: "Iron Shafts", values: SHAFT_LISTS.iron },
    { header: "Balls", values: BALL_LIST },
  ];
  const maxLen = Math.max(...columns.map((c) => c.values.length));
  const data = [
    columns.map((c) => ({ value: c.header, fontWeight: "bold" as const })),
    ...Array.from({ length: maxLen }, (_, i) =>
      columns.map((c) => (c.values[i] !== undefined ? c.values[i] : null)),
    ),
  ];
  return { sheet: SHEET_LISTS, data };
}

/** 1-indexed row range (inclusive) a category's values occupy on the Lists sheet. */
function listsRange(column: string, count: number): string {
  return `Lists!$${column}$2:$${column}$${count + 1}`;
}

function headRangeFor(club: ClubType): string {
  const category = categoryOf(club);
  const column = LISTS_COLUMNS[category];
  return listsRange(column, HEAD_LISTS[category].length);
}

function shaftRangeFor(club: ClubType): string {
  const category = categoryOf(club);
  const shaftCategory = category === "iron" || category === "wedge" ? "iron" : "wood";
  const column = shaftCategory === "iron" ? LISTS_COLUMNS.ironShaft : LISTS_COLUMNS.woodShaft;
  const count = shaftCategory === "iron" ? SHAFT_LISTS.iron.length : SHAFT_LISTS.wood.length;
  return listsRange(column, count);
}

const SHOT_ROWS = 40;

function shotDataSheet(): Sheet {
  const headers = ["Club", ...METRIC_COLUMNS.map((k) => `${METRIC_LABELS[k]}${METRIC_UNITS[k] ? ` (${METRIC_UNITS[k]})` : ""}`)];
  const data = [
    headers.map((h) => ({ value: h, fontWeight: "bold" as const })),
    ...Array.from({ length: SHOT_ROWS }, () => headers.map(() => null)),
  ];
  const dv: DataValidationRule[] = [
    {
      cellRange: { from: { row: 2, column: 1 }, to: { row: SHOT_ROWS + 1, column: 1 } },
      validation: { type: "list", values: [...CLUB_TYPES], showDropdown: true },
    },
  ];
  return { sheet: SHEET_SHOT_DATA, data, dataValidation: dv };
}

function equipmentSheet(name: string): Sheet {
  const headers = ["Club", "Head", "Shaft", "Flex", "Weight (g)", "Loft (°)"];
  const rows: unknown[][] = [
    headers.map((h) => ({ value: h, fontWeight: "bold" as const })),
    ["Ball", null, null, null, null, null],
    // Loft is pre-filled with the club's standard nominal loft (same default the app itself falls
    // back to) so the sheet always shows a real number to edit rather than a blank a user has to
    // go look up — most relevant for wedges, which commonly get bent off standard.
    ...CLUB_TYPES.map((club) => [club, null, null, null, null, NOMINAL_LOFT[club]]),
  ];

  const dv: DataValidationRule[] = [
    {
      // The Club column is a dropdown too, not just pre-filled text — parsing reads this cell to
      // know which club a row belongs to (rows can be reordered/deleted once this leaves the app),
      // so keeping it constrained to a real club name is what makes that match trustworthy.
      cellRange: { from: { row: 2, column: 1 }, to: { row: 1 + CLUB_TYPES.length + 1, column: 1 } },
      validation: { type: "list", values: ["Ball", ...CLUB_TYPES], showDropdown: true },
    },
    {
      cellRange: { from: { row: 2, column: 2 }, to: { row: 2, column: 2 } },
      validation: { type: "list", valuesRange: listsRange(LISTS_COLUMNS.ball, BALL_LIST.length), showDropdown: true },
    },
  ];

  CLUB_TYPES.forEach((club, i) => {
    const row = 3 + i; // row 1 = header, row 2 = ball
    dv.push({
      cellRange: { from: { row, column: 2 }, to: { row, column: 2 } },
      validation: { type: "list", valuesRange: headRangeFor(club), showDropdown: true },
    });
    dv.push({
      cellRange: { from: { row, column: 3 }, to: { row, column: 3 } },
      validation: { type: "list", valuesRange: shaftRangeFor(club), showDropdown: true },
    });
    dv.push({
      cellRange: { from: { row, column: 4 }, to: { row, column: 4 } },
      validation: { type: "list", values: [...FLEX_OPTIONS], showDropdown: true },
    });
  });

  return { sheet: name, data: rows, dataValidation: dv };
}

/** Reference sheets — one row per catalog item with the same fitting-relevant attributes the
 *  app's own recommendation engine reasons over (spin/launch tendency, forgiveness, workability
 *  for heads; flex/weight/torque/launch/spin profile for shafts; compression/spin tendency for
 *  balls) — so the spreadsheet documents *why* a pick fits a swing, not just its name. Matches
 *  exactly what's in heads.json/shafts.json/balls.json; nothing here is invented for the sheet. */
function headReferenceSheet(): Sheet {
  const headers = ["Category", "Brand", "Model", "Year", "Loft Options (°)", "Spin Tendency", "Launch Tendency", "Forgiveness", "Workability", "Description"];
  const sorted = HEADS.slice().sort((a, b) => a.category.localeCompare(b.category) || a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model));
  const data = [
    headers.map((h) => ({ value: h, fontWeight: "bold" as const })),
    ...sorted.map((h) => [
      h.category,
      h.brand,
      h.model,
      h.year ?? null,
      h.loftOptions ? h.loftOptions.join("/") : null,
      h.spinTendency ?? null,
      h.launchTendency ?? null,
      h.forgiveness ?? null,
      h.workability ?? null,
      h.description ?? null,
    ]),
  ];
  return { sheet: SHEET_HEAD_REFERENCE, data };
}

function shaftReferenceSheet(): Sheet {
  const headers = ["Category", "Brand", "Model", "Year", "Flex Options", "Weight Range (g)", "Torque Range (°)", "Launch Profile", "Spin Profile", "Description"];
  const sorted = SHAFTS.slice().sort((a, b) => a.category.localeCompare(b.category) || a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model));
  const data = [
    headers.map((h) => ({ value: h, fontWeight: "bold" as const })),
    ...sorted.map((s) => [
      s.category,
      s.brand,
      s.model,
      s.year ?? null,
      s.flexOptions.join("/"),
      `${s.weightRangeGrams[0]}-${s.weightRangeGrams[1]}`,
      `${s.torqueRangeDeg[0]}-${s.torqueRangeDeg[1]}`,
      s.launchProfile,
      s.spinProfile,
      s.description ?? null,
    ]),
  ];
  return { sheet: SHEET_SHAFT_REFERENCE, data };
}

function ballReferenceSheet(): Sheet {
  const headers = ["Brand", "Model", "Compression", "Driver Spin Tendency", "Short Game Spin Tendency", "Description"];
  const sorted = BALLS.slice().sort((a, b) => a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model));
  const data = [
    headers.map((h) => ({ value: h, fontWeight: "bold" as const })),
    ...sorted.map((b) => [b.brand, b.model, b.compression ?? null, b.driverSpinTendency, b.shortGameSpinTendency, b.description ?? null]),
  ];
  return { sheet: SHEET_BALL_REFERENCE, data };
}

export async function downloadTemplate(): Promise<void> {
  const sheets: Sheet[] = [
    shotDataSheet(),
    equipmentSheet(SHEET_CURRENT_EQUIPMENT),
    equipmentSheet(SHEET_CANDIDATE_EQUIPMENT),
    listsSheet(),
    headReferenceSheet(),
    shaftReferenceSheet(),
    ballReferenceSheet(),
  ];
  await writeXlsxFile(sheets as never, { features: [dataValidation] }).toFile(TEMPLATE_FILENAME);
}
