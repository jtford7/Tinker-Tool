import { useMemo } from "react";
import type { Session } from "../types/shot";
import type { EquipmentSet } from "../types/equipment";
import type { Handedness } from "../hooks/useHandedness";
import { analyzeBag } from "../lib/analysis";
import { projectShaftChange } from "../lib/analysis/impact";
import { findShaft } from "../data/equipment";
import { FlagRow } from "../components/FlagBadge";
import { DispersionChart } from "../components/charts/DispersionChart";
import { LaunchSpinChart } from "../components/charts/LaunchSpinChart";
import { CarryHistogram } from "../components/charts/CarryHistogram";
import { BagGappingChart } from "../components/BagGappingChart";
import { WhatIfPanel } from "../components/WhatIfPanel";
import { computeClubStats, flagOutliers } from "../lib/aggregate";
import { NOMINAL_LOFT, categoryOf } from "../types/club";
import { CATEGORY_COLOR, STATUS_COLOR } from "../lib/categoryColor";
import { driverLaunchWindow, driverSpinWindow } from "../lib/analysis/benchmarks";

interface ReportPageProps {
  session: Session;
  equipment: EquipmentSet;
  handedness: Handedness;
}

export function ReportPage({ session, equipment, handedness }: ReportPageProps) {
  const analysis = useMemo(() => analyzeBag(session, equipment), [session, equipment]);

  const gapRows = useMemo(() => {
    const rows = session.clubs
      .map((entry) => {
        const stats = computeClubStats({ ...entry, shots: flagOutliers(entry.shots) });
        if (!stats || stats.carryDistance.n === 0) return null;
        return { club: entry.club, carry: stats.carryDistance.median, color: CATEGORY_COLOR[categoryOf(entry.club)].hex };
      })
      .filter((r): r is { club: string; carry: number; color: string } => r !== null)
      .sort((a, b) => NOMINAL_LOFT[a.club as keyof typeof NOMINAL_LOFT] - NOMINAL_LOFT[b.club as keyof typeof NOMINAL_LOFT]);

    return rows.map((r, i) => {
      const next = rows[i + 1];
      const gap = next ? r.carry - next.carry : null;
      const flagged = gap !== null && (gap < 5 || gap > 20);
      return { ...r, flagged };
    });
  }, [session.clubs]);

  if (session.clubs.length === 0) {
    return (
      <div className="p-3 sm:p-4">
        <p className="text-sm text-[rgba(28,27,24,0.5)]">
          Add shot data on the Data Entry tab to generate a fitting report.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-3 sm:p-4">
      <div className="no-print flex justify-end">
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded border border-[#e5e2dc] px-3 py-1.5 text-xs text-[rgba(28,27,24,0.7)] hover:bg-[#f1efe9]"
        >
          Export PDF
        </button>
      </div>

      <div className="printable-report space-y-6">
        <section>
          <div
            className="font-mono text-[11px] font-semibold uppercase tracking-wide"
            style={{ color: analysis.recommendations.length > 0 ? "var(--status-critical)" : "var(--status-good)" }}
          >
            {analysis.recommendations.length > 0 ? "Verdict" : "All clear"}
          </div>
          <h1 className="mb-1.5 mt-1 text-[26px] font-bold leading-tight tracking-tight text-[#1c1b18] sm:text-[30px]">
            {analysis.recommendations[0]?.action ?? "Your setup checks out."}
          </h1>
          <p className="max-w-2xl text-sm text-[rgba(28,27,24,0.6)]">
            {analysis.recommendations[0]?.rationale ??
              "No material issues flagged across your bag — current setup matches your numbers."}
          </p>
        </section>

        {gapRows.length > 1 && (
          <section className="rounded-lg border border-[#e5e2dc] bg-white p-3">
            <h2 className="mb-1 text-sm font-semibold text-[#1c1b18]">Gapping across the bag</h2>
            <p className="mb-3 text-[10px] uppercase tracking-wide text-[rgba(28,27,24,0.4)]">
              Median carry per club, driver to wedge
            </p>
            <BagGappingChart rows={gapRows} />
            <p className="mt-3 text-xs text-[rgba(28,27,24,0.55)]">
              Orange bars flag a gap to the next club under 5yds (overlap) or over 20yds (yardage hole).
            </p>
          </section>
        )}

        {analysis.recommendations.length > 0 && (
          <section>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.55)]">
              Recommendation Plan
            </h2>
            <ol className="space-y-1.5">
              {analysis.recommendations.map((r) => (
                <li key={r.priority} className="rounded border border-[#e5e2dc] bg-white px-3 py-2 text-xs">
                  <span className="font-numeric text-[rgba(28,27,24,0.5)]">{r.priority}.</span>{" "}
                  <span className="font-medium text-[#1c1b18]">{r.action}</span>
                  <p className="mt-0.5 text-[rgba(28,27,24,0.55)]">{r.rationale}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.55)]">
            Per-Club Assessment
          </h2>
          <div className="space-y-4">
            {analysis.clubs.map((ca) => {
              const currentBuild = equipment.current.builds[ca.club];
              const candidateBuild = equipment.candidate.builds[ca.club];
              const impact =
                currentBuild?.shaftId && candidateBuild?.shaftId
                  ? projectShaftChange(findShaft(currentBuild.shaftId), findShaft(candidateBuild.shaftId))
                  : null;
              const category = categoryOf(ca.club);
              const catColor = CATEGORY_COLOR[category];
              const entry = session.clubs.find((c) => c.club === ca.club);
              const shots = entry ? flagOutliers(entry.shots) : [];
              const stats = entry ? computeClubStats({ ...entry, shots }) : null;
              const dispersionPoints = shots.map((s) => ({
                side: s.metrics.curveDistance,
                carry: s.metrics.carryDistance,
                excluded: s.excluded,
              }));
              const launchSpinPoints = shots.map((s) => ({
                launch: s.metrics.launchAngle,
                spin: s.metrics.spinRate,
                excluded: s.excluded,
              }));
              const carryValues = shots.filter((s) => !s.excluded).map((s) => s.metrics.carryDistance);
              const launchSpinWindow =
                category === "driver" && stats && stats.clubSpeed.n > 0
                  ? (() => {
                      const [launchLo, launchHi] = driverLaunchWindow(stats.clubSpeed.median);
                      const [spinLo, spinHi] = driverSpinWindow(stats.clubSpeed.median);
                      return { launchLo, launchHi, spinLo, spinHi };
                    })()
                  : undefined;

              return (
                <div
                  key={ca.club}
                  className="rounded-lg border-l-4 border-[#e5e2dc] bg-white p-3"
                  style={{ borderLeftColor: catColor.hex }}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white"
                        style={{ backgroundColor: catColor.hex }}
                      >
                        {catColor.label}
                      </span>
                      <h3 className="font-numeric text-sm font-semibold text-[#1c1b18]">{ca.club}</h3>
                    </div>
                    <span
                      className="rounded px-2 py-0.5 text-[10px] font-medium text-white"
                      style={{ backgroundColor: ca.goodStuff ? STATUS_COLOR.good : STATUS_COLOR.warning }}
                    >
                      {ca.goodStuff ? "Good stuff" : "Opportunity found"}
                    </span>
                  </div>
                  <p className="mb-3 text-xs text-[rgba(28,27,24,0.55)]">{ca.verdict}</p>

                  {dispersionPoints.length > 0 && (
                    <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded border border-[#e5e2dc] p-2">
                        <p className="mb-1 text-center text-[10px] uppercase text-[rgba(28,27,24,0.5)]">Dispersion</p>
                        <DispersionChart points={dispersionPoints} color={catColor.hex} width={220} height={180} handedness={handedness} />
                      </div>
                      <div className="rounded border border-[#e5e2dc] p-2">
                        <p className="mb-1 text-center text-[10px] uppercase text-[rgba(28,27,24,0.5)]">Launch / Spin</p>
                        <LaunchSpinChart points={launchSpinPoints} window={launchSpinWindow} color={catColor.hex} width={220} height={180} />
                      </div>
                      <div className="rounded border border-[#e5e2dc] p-2">
                        <p className="mb-1 text-center text-[10px] uppercase text-[rgba(28,27,24,0.5)]">Carry Distribution</p>
                        <CarryHistogram values={carryValues} color={catColor.hex} width={220} height={180} />
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    {ca.flags.map((f, i) => (
                      <FlagRow key={i} flag={f} />
                    ))}
                    {impact && (
                      <div className="mt-2 rounded border border-[#e5e2dc] bg-[#faf9f6] px-3 py-2 text-xs">
                        <p className="font-medium" style={{ color: catColor.hex }}>
                          Projected impact of candidate shaft
                        </p>
                        <p className="mt-1 text-[rgba(28,27,24,0.7)]">{impact.description}</p>
                        <p className="mt-1 font-numeric text-[rgba(28,27,24,0.7)]">
                          Launch {impact.launchDelta} · Spin {impact.spinDelta} · Carry {impact.carryDelta}
                        </p>
                        <p className="mt-1 text-[10px] text-[rgba(28,27,24,0.5)]">{impact.caveat}</p>
                      </div>
                    )}
                  </div>

                  <div className="no-print mt-3">
                    <WhatIfPanel club={ca.club} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
