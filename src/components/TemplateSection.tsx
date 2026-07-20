import { useState } from "react";
import type { ClubType } from "../types/club";
import type { ShotEntry } from "../types/shot";
import type { useEquipmentSet } from "../hooks/useEquipmentSet";
import { downloadTemplate } from "../lib/template/buildTemplate";
import { parseTemplate } from "../lib/template/parseTemplate";

interface TemplateSectionProps {
  onImportShots: (imports: { club: ClubType; shots: ShotEntry[] }[]) => void;
  equipmentApi: ReturnType<typeof useEquipmentSet>;
  onSaveSession: () => void;
}

export function TemplateSection({ onImportShots, equipmentApi, onSaveSession }: TemplateSectionProps) {
  const [downloading, setDownloading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleDownload() {
    setDownloading(true);
    try {
      await downloadTemplate();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setDownloading(false);
    }
  }

  async function handleUpload(file: File) {
    setError(null);
    setSummary(null);
    setSaved(false);
    setUploading(true);
    try {
      const result = await parseTemplate(file);

      const imports = result.shotClubs
        .filter((c) => c.club && c.shots.length > 0)
        .map((c) => ({ club: c.club as ClubType, shots: c.shots }));
      if (imports.length > 0) onImportShots(imports);

      equipmentApi.setEquipment((eq) => ({
        current: {
          ballId: result.current.ballId ?? eq.current.ballId,
          builds: { ...eq.current.builds, ...result.current.builds },
        },
        candidate: {
          ballId: result.candidate.ballId ?? eq.candidate.ballId,
          builds: { ...eq.candidate.builds, ...result.candidate.builds },
        },
      }));

      const shotCount = imports.reduce((n, c) => n + c.shots.length, 0);
      const buildCount =
        Object.keys(result.current.builds).length + Object.keys(result.candidate.builds).length;
      setSummary(
        `Imported ${shotCount} shot${shotCount === 1 ? "" : "s"} across ${imports.length} club${imports.length === 1 ? "" : "s"}, ${buildCount} equipment build${buildCount === 1 ? "" : "s"}.`,
      );
      setWarnings(result.warnings);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="mb-4 rounded-lg border border-zinc-800 bg-zinc-900/40 p-3">
      <h3 className="mb-1 text-sm font-semibold text-zinc-100">Fill-in template</h3>
      <p className="mb-2 text-xs text-zinc-400">
        Download a spreadsheet with dropdowns for shot data, current equipment, and candidate
        equipment you're considering — fill in whatever you have, then upload it back.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className="rounded border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
        >
          {downloading ? "Building…" : "⇩ Download template"}
        </button>
        <label className="cursor-pointer rounded bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-600">
          {uploading ? "Reading…" : "⇧ Upload filled template"}
          <input
            type="file"
            accept=".xlsx"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleUpload(file);
              e.target.value = "";
            }}
          />
        </label>
      </div>

      {error && (
        <p className="mt-2 rounded border border-red-800 bg-red-950/30 px-2 py-1.5 text-xs text-red-300">
          {error}
        </p>
      )}
      {summary && (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded border border-emerald-800 bg-emerald-950/30 px-2 py-1.5">
          <p className="text-xs text-emerald-300">{summary}</p>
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
      {warnings.length > 0 && (
        <div className="mt-2 space-y-1">
          {warnings.map((w, i) => (
            <p key={i} className="rounded border border-amber-800 bg-amber-950/30 px-2 py-1 text-[10px] text-amber-300">
              {w}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
