import writeXlsxFile, { type SheetOptions } from "write-excel-file/browser";
import dataValidation, {
  type DataValidationSheetOptions,
  type DataValidationRule,
} from "@onparallel/write-excel-file-data-validation";
import { CLUB_TYPES, categoryOf, type ClubType } from "../../types/club";
import { METRIC_COLUMNS, METRIC_LABELS, METRIC_UNITS } from "../../types/shot";
import {
  SHEET_LISTS,
  SHEET_SHOT_DATA,
  SHEET_CURRENT_EQUIPMENT,
  SHEET_CANDIDATE_EQUIPMENT,
  LISTS_COLUMNS,
  FLEX_OPTIONS,
  TEMPLATE_FILENAME,
} from "./schema";
import { HEAD_LISTS, SHAFT_LISTS, BALL_LIST } from "./equipmentLists";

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
  const headers = ["Club", "Head", "Shaft", "Flex", "Weight (g)"];
  const rows: unknown[][] = [
    headers.map((h) => ({ value: h, fontWeight: "bold" as const })),
    ["Ball", null, null, null, null],
    ...CLUB_TYPES.map((club) => [club, null, null, null, null]),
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

export async function downloadTemplate(): Promise<void> {
  const sheets: Sheet[] = [
    shotDataSheet(),
    equipmentSheet(SHEET_CURRENT_EQUIPMENT),
    equipmentSheet(SHEET_CANDIDATE_EQUIPMENT),
    listsSheet(),
  ];
  await writeXlsxFile(sheets as never, { features: [dataValidation] }).toFile(TEMPLATE_FILENAME);
}
