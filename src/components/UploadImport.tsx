import { useState } from "react";
import { CLUB_TYPES, type ClubType } from "../types/club";
import type { ShotEntry } from "../types/shot";
import { parseTrackmanTabular } from "../lib/parsers/trackmanTabular";
import { parseForesightTabular } from "../lib/parsers/foresightTabular";

interface ParsedClub {
  rawName: string;
  club: ClubType | null;
  shots: ShotEntry[];
}

type Source = "trackman" | "foresight";

const ACCEPTED_EXT: Record<Source, string> = {
  trackman: ".pdf,.csv,.xlsx",
  foresight: ".csv,.xlsx",
};

interface UploadImportProps {
  onImport: (imports: { club: ClubType; shots: ShotEntry[] }[]) => void;
  onSaveSession: () => void;
}

export function UploadImport({ onImport, onSaveSession }: UploadImportProps) {
  const [source, setSource] = useState<Source>("trackman");
  const [parsed, setParsed] = useState<ParsedClub[] | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [justImported, setJustImported] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleFile(file: File) {
    setError(null);
    setLoading(true);
    setFileName(file.name);
    setJustImported(false);
    try {
      const ext = file.name.toLowerCase().split(".").pop();
      let result: { clubs: ParsedClub[]; warnings: string[] };

      if (source === "trackman" && ext === "pdf") {
        // Lazy-loaded: pdfjs-dist is a large dependency most sessions never touch (CSV/XLSX or
        // manual entry cover most use), so it's kept out of the main bundle until a PDF is picked.
        const { parseTrackmanPdf } = await import("../lib/parsers/trackmanPdf");
        result = await parseTrackmanPdf(file);
      } else if (source === "trackman" && (ext === "csv" || ext === "xlsx")) {
        result = await parseTrackmanTabular(file);
      } else if (source === "foresight" && (ext === "csv" || ext === "xlsx")) {
        result = await parseForesightTabular(file);
      } else if (source === "foresight" && ext === "pdf") {
        throw new Error("Foresight PDF import isn't built yet — no sample export was available to match the layout against. Try a CSV/XLSX export instead.");
      } else {
        throw new Error(`Unsupported file type "${ext}" for ${source === "trackman" ? "TrackMan" : "Foresight"}. Expected ${ACCEPTED_EXT[source]}.`);
      }

      setParsed(result.clubs);
      setWarnings(result.warnings);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setParsed(null);
    } finally {
      setLoading(false);
    }
  }

  function onDrop(e: React.DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }

  function updateMapping(index: number, club: ClubType) {
    setParsed((prev) =>
      prev ? prev.map((c, i) => (i === index ? { ...c, club } : c)) : prev,
    );
  }

  function commit() {
    if (!parsed) return;
    const imports = parsed
      .filter((c) => c.club && c.shots.length > 0)
      .map((c) => ({ club: c.club as ClubType, shots: c.shots }));
    onImport(imports);
    setParsed(null);
    setWarnings([]);
    setFileName(null);
    setSaved(false);
    setJustImported(true);
  }

  return (
    <div className="mb-4 rounded-lg border border-zinc-800 bg-zinc-900/40 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-zinc-100">Import shot data</h3>
        <div className="flex items-center gap-1.5 text-xs">
          <span className="text-zinc-500">Source:</span>
          <select
            value={source}
            onChange={(e) => setSource(e.target.value as Source)}
            className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-zinc-200"
          >
            <option value="trackman">TrackMan</option>
            <option value="foresight">Foresight</option>
          </select>
        </div>
      </div>

      <label
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors ${
          isDragging
            ? "border-[var(--cat-driver)] bg-[color-mix(in_oklab,var(--cat-driver)_10%,transparent)]"
            : "border-zinc-700 hover:border-zinc-600 hover:bg-zinc-900/60"
        }`}
      >
        <span className="text-2xl" aria-hidden="true">
          ⇪
        </span>
        <span className="text-sm font-medium text-zinc-200">
          {loading ? "Parsing…" : "Drop a file here, or click to browse"}
        </span>
        <span className="text-[10px] text-zinc-500">{ACCEPTED_EXT[source]}</span>
        <input
          type="file"
          accept={ACCEPTED_EXT[source]}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
            e.target.value = "";
          }}
        />
      </label>

      {source === "trackman" ? (
        <p className="mt-2 text-xs text-zinc-500">
          TrackMan Report PDF and full-session CSV/XLSX are supported, verified against real
          sample exports. Iron/wedge club-name spelling in the CSV/XLSX path is inferred from the
          PDF report's naming convention (not confirmed against a real multi-club file).
        </p>
      ) : (
        <p className="mt-2 text-xs text-amber-400">
          ⚠️ Foresight CSV/XLSX support is best-effort and unverified — no real Foresight export
          was available to build against, so the column layout is reconstructed from secondhand
          descriptions. Double-check results carefully, and send a real export to fix this.
        </p>
      )}

      {error && (
        <p className="mt-2 rounded border border-red-800 bg-red-950/30 px-2 py-1.5 text-xs text-red-300">
          {error}
        </p>
      )}

      {justImported && (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded border border-emerald-800 bg-emerald-950/30 px-2 py-1.5">
          <p className="text-xs text-emerald-300">Imported into the session below.</p>
          <button
            type="button"
            onClick={() => {
              onSaveSession();
              setSaved(true);
            }}
            className="rounded border border-emerald-700 px-2 py-1 text-[10px] font-medium text-emerald-200 hover:bg-emerald-900"
          >
            {saved ? "Saved ✓" : "💾 Save session for comparison"}
          </button>
        </div>
      )}

      {parsed && (
        <div className="mt-3">
          <p className="mb-2 text-xs text-zinc-400">
            Preview — {fileName}. Confirm the club mapping before importing.
          </p>
          {warnings.length > 0 && (
            <div className="mb-2 space-y-1">
              {warnings.map((w, i) => (
                <p key={i} className="rounded border border-amber-800 bg-amber-950/30 px-2 py-1 text-[10px] text-amber-300">
                  {w}
                </p>
              ))}
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[400px] text-xs">
              <thead>
                <tr className="border-b border-zinc-700 text-zinc-500">
                  <th className="px-2 py-1 text-left font-normal">Detected Club</th>
                  <th className="px-2 py-1 text-left font-normal">Maps To</th>
                  <th className="px-2 py-1 text-left font-normal">Shots</th>
                </tr>
              </thead>
              <tbody>
                {parsed.map((c, i) => (
                  <tr key={i} className="border-b border-zinc-900">
                    <td className="px-2 py-1.5 font-numeric text-zinc-300">{c.rawName}</td>
                    <td className="px-2 py-1.5">
                      <select
                        value={c.club ?? ""}
                        onChange={(e) => updateMapping(i, e.target.value as ClubType)}
                        className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-1 font-numeric text-xs text-zinc-200"
                      >
                        <option value="" disabled>
                          Unmapped
                        </option>
                        {CLUB_TYPES.map((ct) => (
                          <option key={ct} value={ct}>
                            {ct}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-1.5 font-numeric text-zinc-400">{c.shots.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={commit}
              className="rounded bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-600"
            >
              Import into session
            </button>
            <button
              type="button"
              onClick={() => {
                setParsed(null);
                setFileName(null);
              }}
              className="rounded border border-zinc-700 px-3 py-1.5 text-xs text-zinc-400 hover:bg-zinc-800"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
