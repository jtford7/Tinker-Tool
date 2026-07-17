import { useState } from "react";
import { CLUB_TYPES, type ClubType } from "../types/club";
import { parseTrackmanPdf, type ParsedTrackmanClub } from "../lib/parsers/trackmanPdf";

interface UploadImportProps {
  onImport: (imports: { club: ClubType; shots: ParsedTrackmanClub["shots"] }[]) => void;
}

export function UploadImport({ onImport }: UploadImportProps) {
  const [parsed, setParsed] = useState<ParsedTrackmanClub[] | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  async function handleFile(file: File) {
    setError(null);
    setLoading(true);
    setFileName(file.name);
    try {
      if (!file.name.toLowerCase().endsWith(".pdf")) {
        throw new Error(
          "Only TrackMan Report PDF exports are supported right now — .csv/.xlsx and Foresight parsing need a sample export to build against.",
        );
      }
      const result = await parseTrackmanPdf(file);
      setParsed(result.clubs);
      setWarnings(result.warnings);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setParsed(null);
    } finally {
      setLoading(false);
    }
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
  }

  return (
    <div className="mb-4 rounded-lg border border-zinc-800 bg-zinc-900/40 p-3">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-zinc-100">Import from file</h3>
        <label className="cursor-pointer rounded bg-purple-600/80 px-2 py-1 text-xs text-white hover:bg-purple-600">
          {loading ? "Parsing…" : "Choose PDF…"}
          <input
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      <p className="text-xs text-zinc-500">
        Supports TrackMan Report PDF exports. CSV/XLSX and Foresight support are on the roadmap —
        we need a sample export of each to match the real column layout before building those
        parsers.
      </p>

      {error && (
        <p className="mt-2 rounded border border-red-800 bg-red-950/30 px-2 py-1.5 text-xs text-red-300">
          {error}
        </p>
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
          <table className="w-full text-xs">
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
