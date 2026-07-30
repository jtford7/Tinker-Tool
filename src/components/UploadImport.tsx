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
  foresight: ".pdf,.csv,.xlsx",
};

interface UploadImportProps {
  onImport: (imports: { club: ClubType; shots: ShotEntry[] }[]) => void;
  /** Returns whether the save actually persisted — the "Saved ✓" label should only show on a real
   *  success, not just because the button was clicked. */
  onSaveSession: () => Promise<boolean>;
  /** When nested inside ImportSection's own card/heading (the normal case now), skip this
   *  component's own outer border and "Import shot data" heading so the two don't double up. */
  embedded?: boolean;
}

export function UploadImport({ onImport, onSaveSession, embedded }: UploadImportProps) {
  const [source, setSource] = useState<Source>("trackman");
  const [parsed, setParsed] = useState<ParsedClub[] | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [justImported, setJustImported] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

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
        // Lazy-loaded for the same reason as the TrackMan PDF path — pdfjs-dist is heavy and most
        // sessions use CSV/XLSX or manual entry instead.
        const { parseForesightPdf } = await import("../lib/parsers/foresightPdf");
        result = await parseForesightPdf(file);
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
    <div className={embedded ? "" : "mb-4 rounded-lg border border-[#e5e2dc] bg-white p-3"}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        {!embedded && <h3 className="text-sm font-semibold text-[#1c1b18]">Import shot data</h3>}
        <div className="flex items-center gap-1.5 text-xs">
          <span className="text-[rgba(28,27,24,0.5)]">Source:</span>
          <select
            value={source}
            onChange={(e) => setSource(e.target.value as Source)}
            className="rounded border border-[#e5e2dc] bg-white px-2 py-1 text-xs text-[#1c1b18]"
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
        className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed px-4 py-10 text-center transition-colors ${
          isDragging
            ? "border-[var(--cat-driver)] bg-[color-mix(in_oklab,var(--cat-driver)_10%,transparent)]"
            : "border-[#e5e2dc] hover:border-[#c9c4ba] hover:bg-white"
        }`}
      >
        <span
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--cat-driver)] text-[var(--cat-driver)]"
          aria-hidden="true"
        >
          ⇪
        </span>
        <span className="text-base font-semibold text-[#1c1b18]">
          {loading ? "Parsing…" : "Drop a session file here, or click to browse"}
        </span>
        <span className="text-[13px] text-[rgba(28,27,24,0.5)]">
          {source === "trackman" ? "TrackMan report PDF, CSV, or XLSX" : "Foresight report PDF, CSV, or XLSX"} — one row per shot
        </span>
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
        <p className="mt-2 text-xs text-[rgba(28,27,24,0.5)]">
          TrackMan Report PDF and full-session CSV/XLSX are supported, verified against real
          sample exports. Iron/wedge club-name spelling in the CSV/XLSX path is inferred from the
          PDF report's naming convention (not confirmed against a real multi-club file).
        </p>
      ) : (
        <p className="mt-2 text-xs text-[rgba(28,27,24,0.5)]">
          Foresight CSV/XLSX and Session Report PDF are both supported, verified against a real
          GCQuad session export covering a full bag (driver through lob wedge). Offline/curve
          distance isn't present in either format and imports as unavailable; the PDF path is also
          missing Spin Axis, Attack Angle, Club Path, Face Angle, Dynamic Loft, Spin Loft, Peak
          Height, and Descent Angle — those only show up in the CSV/XLSX export.
        </p>
      )}

      {error && (
        <p className="mt-2 rounded border border-red-300 bg-red-50 px-2 py-1.5 text-xs text-red-700">
          {error}
        </p>
      )}

      {justImported && (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded border border-[rgba(30,77,54,0.35)] bg-[rgba(30,77,54,0.08)] px-2 py-1.5">
          <p className="text-xs text-[#1e4d36]">Imported into the session below.</p>
          <button
            type="button"
            onClick={async () => {
              const ok = await onSaveSession();
              setSaved(ok);
              setSaveFailed(!ok);
            }}
            className="rounded border border-[rgba(30,77,54,0.4)] px-2 py-1 text-[10px] font-medium text-[#1e4d36] hover:bg-[rgba(30,77,54,0.08)]"
          >
            {saved ? "Saved ✓" : "💾 Save session for comparison"}
          </button>
          {saveFailed && (
            <p className="text-[10px] text-red-700">Couldn't save — your browser's local storage may be full or blocked.</p>
          )}
        </div>
      )}

      {parsed && (
        <div className="mt-3">
          <p className="mb-2 text-xs text-[rgba(28,27,24,0.55)]">
            Preview — {fileName}. Confirm the club mapping before importing.
          </p>
          {warnings.length > 0 && (
            <div className="mb-2 space-y-1">
              {warnings.map((w, i) => (
                <p key={i} className="rounded border border-[rgba(184,134,11,0.35)] bg-[rgba(184,134,11,0.08)] px-2 py-1 text-[10px] text-[#8a6508]">
                  {w}
                </p>
              ))}
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[400px] text-xs">
              <thead>
                <tr className="border-b border-[#e5e2dc] text-[rgba(28,27,24,0.5)]">
                  <th className="px-2 py-1 text-left font-normal">Detected Club</th>
                  <th className="px-2 py-1 text-left font-normal">Maps To</th>
                  <th className="px-2 py-1 text-left font-normal">Shots</th>
                </tr>
              </thead>
              <tbody>
                {parsed.map((c, i) => (
                  <tr key={i} className="border-b border-[#e5e2dc]">
                    <td className="px-2 py-1.5 font-numeric text-[rgba(28,27,24,0.7)]">{c.rawName}</td>
                    <td className="px-2 py-1.5">
                      <select
                        value={c.club ?? ""}
                        onChange={(e) => updateMapping(i, e.target.value as ClubType)}
                        className="rounded border border-[#e5e2dc] bg-white px-1.5 py-1 font-numeric text-xs text-[#1c1b18]"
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
                    <td className="px-2 py-1.5 font-numeric text-[rgba(28,27,24,0.55)]">{c.shots.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={commit}
              className="rounded bg-[#1e4d36] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#163a28]"
            >
              Import into session
            </button>
            <button
              type="button"
              onClick={() => {
                setParsed(null);
                setFileName(null);
              }}
              className="rounded border border-[#e5e2dc] px-3 py-1.5 text-xs text-[rgba(28,27,24,0.55)] hover:bg-[#f1efe9]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
