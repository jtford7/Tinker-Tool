import { useState } from "react";
import type { ClubType } from "../types/club";
import type { ShotEntry } from "../types/shot";
import type { useEquipmentSet } from "../hooks/useEquipmentSet";
import { downloadTemplate } from "../lib/template/buildTemplate";
import { parseTemplate } from "../lib/template/parseTemplate";

interface TemplateSectionProps {
  onImportShots: (imports: { club: ClubType; shots: ShotEntry[] }[]) => void;
  equipmentApi: ReturnType<typeof useEquipmentSet>;
  /** Returns whether the save actually persisted — the "Saved ✓" label should only show on a real
   *  success, not just because the button was clicked. */
  onSaveSession: () => Promise<boolean>;
  /** When nested inside ImportSection's own card/heading (the normal case now), skip this
   *  component's own outer spacing so the two don't double up. */
  embedded?: boolean;
}

/** Download/upload affordances for the fill-in-template spreadsheet — a two-step flow (download
 *  the blank template, fill it in offline, upload it back) distinct from UploadImport's direct
 *  launch-monitor-export path, for golfers entering data by hand or combining multiple sessions. */
export function TemplateSection({ onImportShots, equipmentApi, onSaveSession, embedded }: TemplateSectionProps) {
  const [downloading, setDownloading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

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
    <div className={embedded ? "" : "mb-4 rounded-lg border border-[#e5e2dc] bg-white p-3"}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className="flex items-center gap-2 rounded border border-[#e5e2dc] px-3 py-2 text-xs font-medium text-[#1c1b18] hover:bg-[#f1efe9] disabled:opacity-50"
        >
          <span aria-hidden="true">⇩</span>
          {downloading ? "Preparing…" : "1. Download template"}
        </button>
        <label className="flex cursor-pointer items-center gap-2 rounded border border-[#e5e2dc] px-3 py-2 text-xs font-medium text-[#1c1b18] hover:bg-[#f1efe9]">
          <span aria-hidden="true">⇧+</span>
          {uploading ? "Parsing…" : "2. Upload completed template"}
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
      <p className="mt-2 text-xs text-[rgba(28,27,24,0.5)]">
        Covers every field the app tracks — equipment builds (head, shaft, flex, weight, lie angle)
        and shot-by-shot metrics (carry, spin, face angle, club path, curve, and more). Good for
        entering data by hand or combining shots from multiple sessions into one file.
      </p>

      {error && (
        <p className="mt-2 rounded border border-red-300 bg-red-50 px-2 py-1.5 text-xs text-red-700">
          {error}
        </p>
      )}
      {summary && (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded border border-[rgba(30,77,54,0.35)] bg-[rgba(30,77,54,0.08)] px-2 py-1.5">
          <p className="text-xs text-[#1e4d36]">{summary}</p>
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
      {warnings.length > 0 && (
        <div className="mt-2 space-y-1">
          {warnings.map((w, i) => (
            <p key={i} className="rounded border border-[rgba(184,134,11,0.35)] bg-[rgba(184,134,11,0.08)] px-2 py-1 text-[10px] text-[#8a6508]">
              {w}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
