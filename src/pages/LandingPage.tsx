import { useEffect, useMemo, useState } from "react";
import type { Session } from "../types/shot";
import type { Handedness } from "../hooks/useHandedness";
import { computeClubStats, flagOutliers } from "../lib/aggregate";

interface LandingPageProps {
  session: Session;
  handedness: Handedness;
  onStartTinkering: () => void;
  onViewReport: () => void;
  onSeeSample: () => void;
}

const STEPS = [
  {
    n: "01",
    title: "Import",
    body: "TrackMan and Foresight files parse straight into per-club shot tables, or enter shots by hand.",
  },
  {
    n: "02",
    title: "Analyze",
    body: "Dispersion, launch/spin windows, and bag gapping surface flags automatically, with the math shown.",
  },
  {
    n: "03",
    title: "Recommend",
    body: "The Data Fitter scores a 340+ head, 115+ shaft, 65-ball equipment database against your measured targets.",
  },
];

const SAMPLE_TARGETS = [
  { label: "Ball speed", target: 149, unit: "MPH", decimals: 0 },
  { label: "Carry", target: 248, unit: "YDS", decimals: 0 },
  { label: "Spin rate", target: 2700, unit: "RPM", decimals: 0 },
  { label: "Launch angle", target: 10.8, unit: "°", decimals: 1 },
];

/** Counts each metric up from 0 to its target over ~1.1s with a cubic ease-out, mirroring the
 *  reference mockup's hero animation on mount. */
function useHeroProgress() {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const dur = 1100;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      setProgress(1 - Math.pow(1 - p, 3));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return progress;
}

export function LandingPage({ session, handedness, onStartTinkering, onViewReport, onSeeSample }: LandingPageProps) {
  const driverEntry = session.clubs.find((c) => c.club === "Driver");
  const driverStats = useMemo(
    () => (driverEntry ? computeClubStats({ ...driverEntry, shots: flagOutliers(driverEntry.shots) }) : null),
    [driverEntry],
  );
  const progress = useHeroProgress();

  const hasRealDriverData = driverStats && driverStats.ballSpeed.n > 0;
  // Gates the secondary "view dashboard" link — with no processed data anywhere in the session,
  // that link would just drop the golfer onto Dashboard's own "add shot data first" empty state,
  // which is exactly the confusing dead-end this landing page should be steering them away from.
  const hasAnyProcessedData = session.clubs.some((c) => {
    const stats = computeClubStats({ ...c, shots: flagOutliers(c.shots) });
    return stats !== null && Object.values(stats).some((m) => m.n > 0);
  });
  const targets = hasRealDriverData
    ? [
        { label: "Ball speed", target: driverStats!.ballSpeed.median, unit: "MPH", decimals: 0 },
        { label: "Carry", target: driverStats!.carryDistance.median, unit: "YDS", decimals: 0 },
        { label: "Spin rate", target: driverStats!.spinRate.median, unit: "RPM", decimals: 0 },
        { label: "Launch angle", target: driverStats!.launchAngle.median, unit: "°", decimals: 1 },
      ]
    : SAMPLE_TARGETS;
  const metrics = targets.map((m) => {
    const v = m.target * progress;
    return { label: m.label, unit: m.unit, value: m.decimals === 0 ? Math.round(v).toLocaleString() : v.toFixed(m.decimals) };
  });

  const rawSide = hasRealDriverData && driverStats!.curveDistance.n > 0 ? driverStats!.curveDistance.median : 8;
  const effectiveSide = handedness === "left" ? -rawSide : rawSide;
  const missDir = effectiveSide >= 0 ? "Right" : "Left";

  return (
    <div>
      <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-12 px-4 py-16 sm:px-8 sm:py-[88px] lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
        <div>
          <div className="mb-5 font-mono text-xs font-semibold uppercase tracking-wide text-[#1e4d36]">
            Data-driven club fitting
          </div>
          <h1 className="mb-6 text-[44px] font-bold leading-[1.03] tracking-tight text-[#1c1b18] sm:text-[60px]">
            Fit your clubs with data, not guesswork.
          </h1>
          <p className="mb-9 max-w-[460px] text-lg leading-relaxed text-[rgba(28,27,24,0.65)]">
            Upload launch monitor sessions and get a plain-language verdict on shaft, loft, and lie — backed by the shot data, not a sales pitch.
          </p>

          <div className="flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={onStartTinkering}
              className="rounded px-[26px] py-3.5 text-[15px] font-semibold text-white"
              style={{ background: "var(--cat-driver)" }}
            >
              Start Tinkering
            </button>
            {hasAnyProcessedData ? (
              <button
                type="button"
                onClick={onViewReport}
                className="text-sm text-[rgba(28,27,24,0.55)] underline underline-offset-[3px]"
              >
                View my dashboard
              </button>
            ) : (
              <button
                type="button"
                onClick={onSeeSample}
                className="text-sm text-[rgba(28,27,24,0.55)] underline underline-offset-[3px]"
              >
                See how it works
              </button>
            )}
          </div>
        </div>

        <div className="rounded-lg border border-[#e5e2dc] bg-white p-7">
          <div className="mb-1.5 flex items-center justify-between">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.5)]">
              Driver &middot; {hasRealDriverData ? "last session" : "sample session"}
            </div>
            <div className="font-mono text-[11px] font-semibold text-[#1e4d36]">{hasRealDriverData ? "LIVE" : "SAMPLE"}</div>
          </div>
          <div className="my-3 h-px bg-[#e5e2dc]" />
          <div className="grid grid-cols-2 gap-6">
            {metrics.map((m) => (
              <div key={m.label}>
                <div className="mb-1.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.5)]">
                  {m.label}
                </div>
                <div className="font-numeric text-[42px] font-semibold leading-none tracking-tight text-[#1c1b18]">
                  {m.value}
                  <span className="ml-1 text-base text-[rgba(28,27,24,0.45)]">{m.unit}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 flex items-center gap-1.5 border-t border-[#e5e2dc] pt-4">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#e8590c]" />
            <span className="text-[13px] text-[rgba(28,27,24,0.65)]">
              {missDir}-side dispersion trending high &mdash; shaft may be too stiff
            </span>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1200px] px-4 pb-24 sm:px-8">
        <div className="mb-14 h-px bg-[#e5e2dc]" />
        <div className="mb-8 font-mono text-xs font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.5)]">
          How it works
        </div>
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-3">
          {STEPS.map((step) => (
            <div key={step.n}>
              <div className="mb-3.5 font-mono text-[34px] font-bold text-[#1e4d36]">{step.n}</div>
              <div className="mb-2 text-[19px] font-semibold tracking-tight text-[#1c1b18]">{step.title}</div>
              <p className="text-[14.5px] leading-relaxed text-[rgba(28,27,24,0.6)]">{step.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
