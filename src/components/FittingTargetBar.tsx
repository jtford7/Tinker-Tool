interface FittingTargetBarProps {
  label: string;
  value: number | undefined;
  targetLo: number;
  targetHi: number;
  unit: string;
  decimals?: number;
}

/** A single "your avg vs. target window" row — a track spanning a padded range, a filled segment
 *  marking the target window, and a tick for the measured average (orange when outside target). */
export function FittingTargetBar({ label, value, targetLo, targetHi, unit, decimals = 0 }: FittingTargetBarProps) {
  const span = targetHi - targetLo;
  const trackLo = targetLo - span * 0.6;
  const trackHi = targetHi + span * 0.6;
  const trackSpan = trackHi - trackLo || 1;
  const pct = (n: number) => Math.min(100, Math.max(0, ((n - trackLo) / trackSpan) * 100));

  const inWindow = value !== undefined && Number.isFinite(value) && value >= targetLo && value <= targetHi;

  return (
    <div>
      <div className="mb-1 flex flex-col gap-0.5 text-xs sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
        <span className="font-medium text-[#1c1b18]">{label}</span>
        <span className="font-numeric text-[rgba(28,27,24,0.6)]">
          Your avg{" "}
          <strong className={inWindow ? "text-[#1e4d36]" : "text-[#e8590c]"}>
            {value !== undefined && Number.isFinite(value) ? value.toFixed(decimals) : "—"}
          </strong>{" "}
          &middot; target {targetLo.toFixed(decimals)}-{targetHi.toFixed(decimals)} {unit}
        </span>
      </div>
      <div className="relative h-2 rounded-full bg-[#f1efe9]">
        <div
          className="absolute inset-y-0 rounded-full bg-[#e5e2dc]"
          style={{ left: `${pct(targetLo)}%`, width: `${pct(targetHi) - pct(targetLo)}%` }}
        />
        {value !== undefined && Number.isFinite(value) && (
          <div
            className="absolute top-1/2 h-3 w-0.5 -translate-y-1/2 rounded"
            style={{ left: `${pct(value)}%`, background: inWindow ? "#1e4d36" : "#e8590c" }}
          />
        )}
      </div>
    </div>
  );
}
