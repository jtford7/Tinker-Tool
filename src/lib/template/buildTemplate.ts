import writeXlsxFile, { type SheetOptions } from "write-excel-file/browser";
import dataValidation, {
  type DataValidationSheetOptions,
  type DataValidationRule,
} from "@onparallel/write-excel-file-data-validation";
import { CLUB_TYPES } from "../../types/club";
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
  BAG_SLOTS,
  TEMPLATE_FILENAME,
} from "./schema";
import { HEAD_LIST_ALL, SHAFT_LIST_ALL } from "./equipmentLists";
import { HEADS, SHAFTS, BALLS } from "../../data/equipment";

type Sheet = SheetOptions<Blob> & DataValidationSheetOptions & { data: unknown };

function listsSheet(): Sheet {
  const columns: { header: string; values: string[] }[] = [
    { header: "All Heads", values: HEAD_LIST_ALL },
    { header: "All Shafts", values: SHAFT_LIST_ALL },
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

/**
 * 13 generic bag slots rather than one fixed row per possible club type — a real bag doesn't carry
 * all 24 club types this app knows about, so a golfer picks what's actually in their 13 non-putter
 * slots from a dropdown, same as a real bag setup. Because the club isn't known until that pick is
 * made, the Head/Shaft dropdowns can't be narrowed to one category ahead of time the way a fixed
 * per-club row could — every slot offers the full catalog (grouped by category within the list) —
 * and Loft is left blank rather than pre-filled with a nominal value, for the same reason. Lie is
 * blank too — unlike loft it has no absolute nominal value at all, only a bend-from-standard.
 * Ball selection isn't part of this sheet — it's a single bag-wide pick already handled in the
 * app itself.
 */
function equipmentSheet(name: string): Sheet {
  const headers = ["Slot", "Club", "Head", "Shaft", "Flex", "Weight (g)", "Loft (°)", "Lie (° from std)", "Length (in from std)"];
  const rows: unknown[][] = [
    headers.map((h) => ({ value: h, fontWeight: "bold" as const })),
    ...Array.from({ length: BAG_SLOTS }, (_, i) => [i + 1, null, null, null, null, null, null, null, null]),
  ];

  const lastRow = 1 + BAG_SLOTS;
  const dv: DataValidationRule[] = [
    {
      // Parsing reads this cell to know which club a slot holds, so it's constrained to a real
      // club name rather than free text — the same reason the old fixed-row template's Club column
      // was a dropdown, just applied per-slot instead of per-club now.
      cellRange: { from: { row: 2, column: 2 }, to: { row: lastRow, column: 2 } },
      validation: { type: "list", values: [...CLUB_TYPES], showDropdown: true },
    },
    {
      cellRange: { from: { row: 2, column: 3 }, to: { row: lastRow, column: 3 } },
      validation: { type: "list", valuesRange: listsRange(LISTS_COLUMNS.allHeads, HEAD_LIST_ALL.length), showDropdown: true },
    },
    {
      cellRange: { from: { row: 2, column: 4 }, to: { row: lastRow, column: 4 } },
      validation: { type: "list", valuesRange: listsRange(LISTS_COLUMNS.allShafts, SHAFT_LIST_ALL.length), showDropdown: true },
    },
    {
      cellRange: { from: { row: 2, column: 5 }, to: { row: lastRow, column: 5 } },
      validation: { type: "list", values: [...FLEX_OPTIONS], showDropdown: true },
    },
  ];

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
