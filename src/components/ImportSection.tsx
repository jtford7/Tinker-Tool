import { useState } from "react";
import type { ClubType } from "../types/club";
import type { ShotEntry } from "../types/shot";
import type { useEquipmentSet } from "../hooks/useEquipmentSet";
import { UploadImport } from "./UploadImport";
import { TemplateSection } from "./TemplateSection";

type Mode = "launch-monitor" | "template";

interface ImportSectionProps {
  onImport: (imports: { club: ClubType; shots: ShotEntry[] }[]) => void;
  equipmentApi: ReturnType<typeof useEquipmentSet>;
  /** Returns whether the save actually persisted — the "Saved ✓" label should only show on a real
   *  success, not just because the button was clicked. */
  onSaveSession: () => Promise<boolean>;
}

/** Single "Import shot data" card fronting the two genuinely different import workflows — a raw
 *  TrackMan/Foresight launch-monitor export, or the app's own fill-in spreadsheet template — as
 *  clearly labeled tabs instead of two visually unrelated affordances (a dropzone toggle button
 *  plus a pair of unlabeled icon buttons) competing for the same corner of the page. */
export function ImportSection({ onImport, equipmentApi, onSaveSession }: ImportSectionProps) {
  const [mode, setMode] = useState<Mode>("launch-monitor");

  return (
    <div className="mb-4 rounded-lg border border-[#e5e2dc] bg-white p-3">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-[#1c1b18]">Import shot data</h3>
        <div className="flex gap-1 rounded-md border border-[#e5e2dc] bg-[#faf9f6] p-0.5">
          {(
            [
              { value: "launch-monitor", label: "Launch monitor export" },
              { value: "template", label: "Fill-in template" },
            ] as const
          ).map((opt) => {
            const active = mode === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setMode(opt.value)}
                className="rounded px-2.5 py-1 text-xs font-medium transition-colors"
                style={{
                  background: active ? "#fff" : "transparent",
                  color: active ? "#1e4d36" : "rgba(28,27,24,0.55)",
                  boxShadow: active ? "0 1px 2px rgba(0,0,0,0.08)" : "none",
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
      <p className="mb-3 text-xs text-[rgba(28,27,24,0.5)]">
        {mode === "launch-monitor"
          ? "Upload a raw TrackMan or Foresight report — PDF, CSV, or XLSX — straight off the launch monitor."
          : "Download a blank spreadsheet, fill it in offline, then upload it back."}
      </p>

      {mode === "launch-monitor" ? (
        <UploadImport onImport={onImport} onSaveSession={onSaveSession} embedded />
      ) : (
        <TemplateSection onImportShots={onImport} equipmentApi={equipmentApi} onSaveSession={onSaveSession} embedded />
      )}
    </div>
  );
}
