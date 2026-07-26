import { useMemo } from "react";
import type { Session } from "../types/shot";
import { computeClubStats, flagOutliers } from "../lib/aggregate";

interface LandingPageProps {
  session: Session;
  onGetStarted: () => void;
  onViewReport: () => void;
}

const STEPS = [
  {
    color: "var(--cat-driver)",
    title: "Get shot data in",
    body: "Drop a TrackMan/Foresight file, paste a block from a spreadsheet, or add a club and type numbers in by hand.",
  },
  {
    color: "var(--cat-wood)",
    title: "Set equipment",
    body: "Tell it what you're currently gaming — and optionally a candidate build you're considering — from the seeded 2017–2025 database.",
  },
  {
    color: "var(--cat-iron)",
    title: "Get recommendations",
    body: "The Dashboard tab flags what's off in your current setup with the math shown. The Recommendations tab recommends specific shafts, heads, and balls.",
  },
];

const SAMPLE_METRICS = [
  { label: "Ball speed", value: "149", unit: "MPH" },
  { label: "Carry", value: "248", unit: "YDS" },
  { label: "Spin rate", value: "2,700", unit: "RPM" },
  { label: "Launch angle", value: "10.8", unit: "°" },
];

export function LandingPage({ session, onGetStarted, onViewReport }: LandingPageProps) {
  const driverEntry = session.clubs.find((c) => c.club === "Driver");
  const driverStats = useMemo(
    () => (driverEntry ? computeClubStats({ ...driverEntry, shots: flagOutliers(driverEntry.shots) }) : null),
    [driverEntry],
  );

  const hasRealDriverData = driverStats && driverStats.ballSpeed.n > 0;
  const metrics = hasRealDriverData
    ? [
        { label: "Ball speed", value: Math.round(driverStats!.ballSpeed.median).toString(), unit: "MPH" },
        { label: "Carry", value: Math.round(driverStats!.carryDistance.median).toString(), unit: "YDS" },
        { label: "Spin rate", value: Math.round(driverStats!.spinRate.median).toLocaleString(), unit: "RPM" },
        { label: "Launch angle", value: driverStats!.launchAngle.median.toFixed(1), unit: "°" },
      ]
    : SAMPLE_METRICS;

  return (
    <div>
      <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
        <div>
          <div className="mb-5 font-mono text-xs font-semibold uppercase tracking-wide text-[#1e4d36]">
            Data-driven club fitting
          </div>
          <h1 className="mb-6 text-[44px] font-bold leading-[1.05] tracking-tight text-[#1c1b18] sm:text-[56px]">
            Fit your clubs with data, not guesswork.
          </h1>
          <p className="mb-8 max-w-[440px] text-lg leading-relaxed text-[rgba(28,27,24,0.65)]">
            Upload launch monitor sessions and get a plain-language verdict on shaft, loft, and lie — backed by the shot data, not a sales pitch.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onGetStarted}
              className="rounded px-6 py-3 text-sm font-semibold text-white"
              style={{ background: "var(--cat-driver)" }}
            >
              Start an analysis
            </button>
            {session.clubs.length > 0 && (
              <button type="button" onClick={onViewReport} className="text-sm text-[rgba(28,27,24,0.55)] underline decoration-dotted">
                See your fitting report
              </button>
            )}
          </div>
        </div>

        <div className="rounded-lg border border-[#e5e2dc] bg-white p-6">
          <div className="mb-1.5 flex items-center justify-between">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.5)]">
              Driver &middot; {hasRealDriverData ? "your last session" : "sample session"}
            </div>
            <div className="font-mono text-[11px] font-semibold text-[#1e4d36]">{hasRealDriverData ? "LIVE" : "SAMPLE"}</div>
          </div>
          <div className="my-3 h-px bg-[#e5e2dc]" />
          <div className="grid grid-cols-2 gap-5">
            {metrics.map((m) => (
              <div key={m.label}>
                <div className="mb-1.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.5)]">
                  {m.label}
                </div>
                <div className="font-numeric text-[36px] font-semibold leading-none tracking-tight text-[#1c1b18]">
                  {m.value}
                  <span className="ml-1 text-base text-[rgba(28,27,24,0.4)]">{m.unit}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1200px] px-4 pb-20 sm:px-6">
        <div className="mb-10 h-px bg-[#e5e2dc]" />
        <div className="mb-7 font-mono text-xs font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.5)]">
          How it works
        </div>
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <div key={step.title}>
              <div
                className="mb-3 flex h-9 w-9 items-center justify-center rounded-full font-numeric text-sm font-bold text-white"
                style={{ background: step.color }}
              >
                {i + 1}
              </div>
              <div className="mb-1.5 text-lg font-semibold tracking-tight text-[#1c1b18]">{step.title}</div>
              <p className="text-sm leading-relaxed text-[rgba(28,27,24,0.6)]">{step.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
