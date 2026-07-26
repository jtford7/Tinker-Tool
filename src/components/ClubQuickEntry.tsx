import { useState } from "react";
import type { ShotMetrics } from "../types/shot";
import type { UnitSystem } from "../hooks/useUnits";
import { formatSpeed, formatDistance, speedUnitLabel, distanceUnitLabel } from "../lib/units";
import { metricBoundsWarning } from "../lib/metricBounds";
import { calcSmashFactor } from "../lib/derive";

interface QuickField {
  key: keyof ShotMetrics;
  label: string;
  kind: "speed" | "distance" | "raw";
  rawUnit?: string;
  step: number;
}

const FIELDS: QuickField[] = [
  { key: "clubSpeed", label: "Club Speed", kind: "speed", step: 0.1 },
  { key: "ballSpeed", label: "Ball Speed", kind: "speed", step: 0.1 },
  { key: "spinRate", label: "Spin Rate", kind: "raw", rawUnit: "RPM", step: 10 },
  { key: "launchAngle", label: "Launch Angle", kind: "raw", rawUnit: "°", step: 0.1 },
  { key: "carryDistance", label: "Carry Distance", kind: "distance", step: 0.5 },
  { key: "curveDistance", label: "Dispersion (avg side)", kind: "distance", step: 0.5 },
];

interface ClubQuickEntryProps {
  metrics: ShotMetrics;
  shotCount: number;
  units: UnitSystem;
  onChangeMetric: (field: keyof ShotMetrics, value: number) => void;
  onChangeShotCount: (n: number) => void;
}

/** Direct "I already have my averages" entry — five aggregate fields per club (matching a launch
 *  monitor's own summary screen), writing straight into that club's single representative shot.
 *  This is the quick path; "Edit individual shots" (in ClubEntryPanel) still reaches the full
 *  per-shot table for anyone who wants outlier flagging across many real shots. */
export function ClubQuickEntry({ metrics, shotCount, units, onChangeMetric, onChangeShotCount }: ClubQuickEntryProps) {
  // While a field is being actively typed into, its input shows exactly what was typed rather
  // than the canonical formatted value — reformatting on every keystroke (e.g. rounding to one
  // decimal) fights normal multi-digit entry, since each keystroke's formatted result gets fed
  // back in as the next value. The draft clears on blur, snapping back to the canonical display.
  const [drafts, setDrafts] = useState<Partial<Record<keyof ShotMetrics, string>>>({});

  function displayValue(f: QuickField): string {
    const raw = metrics[f.key];
    if (!Number.isFinite(raw)) return "";
    if (f.kind === "speed") return formatSpeed(raw, units, 1);
    if (f.kind === "distance") return formatDistance(raw, units, 1);
    return String(raw);
  }

  function parseAndStore(f: QuickField, input: string) {
    const n = Number.parseFloat(input);
    if (!Number.isFinite(n)) {
      onChangeMetric(f.key, 0);
      return;
    }
    // Convert back to the internal imperial storage unit if displaying metric.
    if (f.kind === "speed" && units === "metric") return onChangeMetric(f.key, n / 1.60934);
    if (f.kind === "distance" && units === "metric") return onChangeMetric(f.key, n / 0.9144);
    onChangeMetric(f.key, n);
  }

  return (
    <div className="border-b border-[#e5e2dc] p-3">
      <div className="mb-2 flex items-center justify-between">
        <div />
        <label className="flex items-center gap-1.5 font-mono text-[11px] text-[rgba(28,27,24,0.45)]">
          <input
            type="number"
            min={0}
            value={shotCount}
            onChange={(e) => onChangeShotCount(e.target.valueAsNumber || 0)}
            className="w-12 rounded border border-[#e5e2dc] bg-[#faf9f6] px-1 py-0.5 text-right"
          />
          shots recorded
        </label>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {FIELDS.map((f) => {
          const unit = f.kind === "speed" ? speedUnitLabel(units) : f.kind === "distance" ? distanceUnitLabel(units) : f.rawUnit;
          const warning = metricBoundsWarning(f.key, metrics[f.key]);
          return (
            <div key={f.key}>
              <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.5)]">
                {f.label}
              </div>
              <div
                className={`flex items-center rounded border bg-[#faf9f6] px-2.5 py-2 ${warning ? "border-red-400" : "border-[#e5e2dc]"}`}
                title={warning}
              >
                <input
                  type="number"
                  value={drafts[f.key] ?? displayValue(f)}
                  onChange={(e) => {
                    setDrafts((d) => ({ ...d, [f.key]: e.target.value }));
                    parseAndStore(f, e.target.value);
                  }}
                  onFocus={(e) => e.currentTarget.select()}
                  onBlur={() =>
                    setDrafts((d) => {
                      const next = { ...d };
                      delete next[f.key];
                      return next;
                    })
                  }
                  placeholder="—"
                  className={`w-full min-w-0 bg-transparent font-numeric text-lg font-semibold focus:outline-none ${warning ? "text-red-700" : "text-[#1c1b18]"}`}
                />
                <span className="ml-1.5 shrink-0 text-[11px] text-[rgba(28,27,24,0.4)]">{unit}</span>
              </div>
            </div>
          );
        })}
      </div>
      {metrics.clubSpeed > 0 && (
        <p className="mt-2.5 font-mono text-[11px] text-[rgba(28,27,24,0.45)]">
          Smash factor <span className="font-semibold text-[#1c1b18]">{calcSmashFactor(metrics.ballSpeed, metrics.clubSpeed).toFixed(3)}</span>
          {" "}— ball speed ÷ club speed, calculated automatically from the two fields above.
        </p>
      )}
    </div>
  );
}
