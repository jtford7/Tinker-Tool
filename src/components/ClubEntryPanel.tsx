import type { ClubEntry, ShotEntry, ShotMetrics } from "../types/shot";
import { METRIC_COLUMNS, METRIC_LABELS, METRIC_UNITS } from "../types/shot";
import { categoryOf } from "../types/club";
import type { ClubBuild } from "../types/equipment";
import { CATEGORY_COLOR } from "../lib/categoryColor";
import { NumberCell } from "./NumberCell";
import { metricBoundsWarning } from "../lib/metricBounds";
import { computeClubStats } from "../lib/aggregate";
import { round } from "../lib/stats";
import { PasteImport } from "./PasteImport";
import { BuildRow } from "./BuildRow";

const COLUMNS: (keyof ShotMetrics)[] = METRIC_COLUMNS;

interface ClubEntryPanelProps {
  entry: ClubEntry;
  build?: ClubBuild;
  onChangeBuild: (build: Partial<ClubBuild>) => void;
  onApplyBuildToGroup?: () => void;
  groupLabel?: string;
  onAddShot: () => void;
  onRemoveShot: (shotId: string) => void;
  onRemoveClub: () => void;
  onUpdateShot: (shotId: string, field: keyof ShotMetrics, value: number) => void;
  onResetOverride: (shotId: string, field: "smashFactor" | "spinLoft") => void;
  onToggleExclude: (shotId: string) => void;
  onPasteShots: (shots: ShotEntry[]) => void;
}

export function ClubEntryPanel({
  entry,
  build,
  onChangeBuild,
  onApplyBuildToGroup,
  groupLabel,
  onAddShot,
  onRemoveShot,
  onRemoveClub,
  onUpdateShot,
  onResetOverride,
  onToggleExclude,
  onPasteShots,
}: ClubEntryPanelProps) {
  const stats = computeClubStats(entry);
  const catColor = CATEGORY_COLOR[categoryOf(entry.club)];

  return (
    <div
      className="mb-6 rounded-lg border-l-4 border-[#e5e2dc] bg-white"
      style={{ borderLeftColor: catColor.hex }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e2dc] px-3 py-2">
        <div className="flex items-center gap-2">
          <span
            className="rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white"
            style={{ backgroundColor: catColor.hex }}
          >
            {catColor.label}
          </span>
          <h3 className="font-numeric text-sm font-semibold text-[#1c1b18]">{entry.club}</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onAddShot}
            className="rounded px-2 py-1 text-xs font-medium text-white"
            style={{ background: "var(--cat-driver)" }}
          >
            + Shot
          </button>
          <PasteImport club={entry.club} onAdd={onPasteShots} />
          <button
            type="button"
            onClick={() => {
              const shotCount = entry.shots.length;
              if (
                confirm(
                  `Remove ${entry.club} and its ${shotCount} shot${shotCount === 1 ? "" : "s"}? This can't be undone.`,
                )
              ) {
                onRemoveClub();
              }
            }}
            className="rounded border border-red-300 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
          >
            Remove club
          </button>
        </div>
      </div>

      <div className="px-3">
        <BuildRow
          club={entry.club}
          build={build}
          onChange={onChangeBuild}
          onApplyToGroup={onApplyBuildToGroup}
          groupLabel={groupLabel}
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#e5e2dc] text-[rgba(28,27,24,0.5)]">
              <th className="px-2 py-1 text-left font-normal">#</th>
              {COLUMNS.map((key) => (
                <th key={key} className="whitespace-nowrap px-1.5 py-1 text-right font-normal">
                  {METRIC_LABELS[key]}
                  <span className="ml-0.5 text-[rgba(28,27,24,0.4)]">{METRIC_UNITS[key]}</span>
                </th>
              ))}
              <th className="px-2 py-1"></th>
            </tr>
          </thead>
          <tbody>
            {entry.shots.map((shot, i) => (
              <tr
                key={shot.id}
                className={`border-b border-[#e5e2dc] ${shot.excluded ? "opacity-40" : ""}`}
              >
                <td className="px-2 py-1 text-[rgba(28,27,24,0.5)]">{i + 1}</td>
                {COLUMNS.map((key) => {
                  const isOutlier = shot.outlierFlags?.includes(key);
                  return (
                    <td
                      key={key}
                      className={`px-1 py-1 ${isOutlier ? "bg-[rgba(184,134,11,0.1)]" : ""}`}
                    >
                      <NumberCell
                        value={shot.metrics[key]}
                        onChange={(v) => onUpdateShot(shot.id, key, v)}
                        overridden={
                          (key === "smashFactor" && shot.smashFactorOverridden) ||
                          (key === "spinLoft" && shot.spinLoftOverridden) ||
                          false
                        }
                        onResetOverride={
                          key === "smashFactor" || key === "spinLoft"
                            ? () => onResetOverride(shot.id, key)
                            : undefined
                        }
                        step={
                          key === "smashFactor"
                            ? 0.001
                            : key === "spinRate"
                              ? 10
                              : 0.1
                        }
                        width={key === "smashFactor" ? "w-14" : "w-16"}
                        warning={metricBoundsWarning(key, shot.metrics[key])}
                      />
                    </td>
                  );
                })}
                <td className="whitespace-nowrap px-2 py-1">
                  <button
                    type="button"
                    title="Include/exclude from median calc"
                    onClick={() => onToggleExclude(shot.id)}
                    className="mr-2 text-[10px] text-[rgba(28,27,24,0.5)] hover:text-[rgba(28,27,24,0.7)]"
                  >
                    {shot.excluded ? "excluded" : "include"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveShot(shot.id)}
                    className="text-[10px] text-red-600 hover:text-red-600"
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          {stats && (
            <tfoot>
              <tr className="border-t border-[#e5e2dc] font-numeric text-[rgba(28,27,24,0.7)]">
                <td className="px-2 py-1.5 text-[10px] uppercase text-[rgba(28,27,24,0.5)]">Median</td>
                {COLUMNS.map((key) => (
                  <td key={key} className="px-1.5 py-1.5 text-right">
                    {Number.isFinite(stats[key].median)
                      ? round(stats[key].median, key === "spinRate" ? 0 : 2)
                      : "—"}
                  </td>
                ))}
                <td />
              </tr>
              <tr className="text-[rgba(28,27,24,0.4)]">
                <td className="px-2 py-1 text-[10px] uppercase">Std Dev</td>
                {COLUMNS.map((key) => (
                  <td key={key} className="px-1.5 py-1 text-right font-numeric text-[10px]">
                    {Number.isFinite(stats[key].stdDev)
                      ? `±${round(stats[key].stdDev, key === "spinRate" ? 0 : 2)}`
                      : "—"}
                  </td>
                ))}
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
