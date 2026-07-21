#!/usr/bin/env node
// Reports which equipment items are missing a product photo in public/equipment-images/,
// so sourcing images (see that folder's README for licensing notes) is a checklist, not a guess.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import os from "node:os";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const imagesDir = path.join(root, "public", "equipment-images");
const dataDir = path.join(root, "src", "data");

const EXTENSIONS = new Set(["png", "jpg", "jpeg", "webp"]);

function loadItems(file, label) {
  const items = JSON.parse(readFileSync(path.join(dataDir, file), "utf8"));
  return items.map((item) => ({
    id: item.id,
    label: `${item.brand} ${item.model}`,
    kind: label,
  }));
}

const items = [
  ...loadItems("heads.json", "head"),
  ...loadItems("shafts.json", "shaft"),
  ...loadItems("balls.json", "ball"),
];

const present = new Set(
  readdirSync(imagesDir)
    .filter((f) => EXTENSIONS.has(f.split(".").pop()?.toLowerCase() ?? ""))
    .map((f) => f.slice(0, f.lastIndexOf("."))),
);

const missing = items.filter((item) => !present.has(item.id));
const covered = items.length - missing.length;

console.log(`${covered}/${items.length} equipment items have an image (${present.size} files found in equipment-images/).`);

if (missing.length > 0) {
  const csvFlag = process.argv.find((a) => a.startsWith("--csv"));
  if (csvFlag) {
    const outFile = csvFlag.includes("=")
      ? path.resolve(csvFlag.split("=")[1])
      : path.join(os.tmpdir(), "tinker-tool-image-checklist.csv");
    const csv = ["id,kind,label", ...missing.map((m) => `${m.id},${m.kind},"${m.label}"`)].join("\n");
    writeFileSync(outFile, csv);
    console.log(`Wrote checklist of ${missing.length} missing items to ${outFile}`);
  } else {
    console.log("\nMissing (id — label):");
    for (const m of missing) console.log(`  ${m.id} — ${m.label}`);
    console.log("\nRun with --csv[=path] to write this list to a CSV file instead.");
  }
}
