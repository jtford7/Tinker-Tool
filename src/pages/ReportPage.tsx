import { useMemo } from "react";
import type { Session } from "../types/shot";
import type { EquipmentSet } from "../types/equipment";
import type { Handedness } from "../hooks/useHandedness";
import { analyzeBag } from "../lib/analysis";
import { projectShaftChange } from "../lib/analysis/impact";
import { findShaft } from "../data/equipment";
import { FlagRow } from "../components/FlagBadge";
import { DispersionChart } from "../components/charts/DispersionChart";
import { WhatIfPanel } from "../components/WhatIfPanel";
import { flagOutliers } from "../lib/aggregate";
import { categoryOf } from "../types/club";
import { CATEGORY_COLOR, STATUS_COLOR } from "../lib/categoryColor";

interface ReportPageProps {
  session: Session;
  equipment: EquipmentSet;
  handedness: Handedness;
}

export function ReportPage({ session, equipment, handedness }: ReportPageProps) {
  const analysis = useMemo(() => analyzeBag(session, equipment), [session, equipment]);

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

        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.55)]">
            Recommendation Plan
          </h2>
          {analysis.recommendations.length === 0 ? (
            <p
              className="rounded border px-3 py-2 text-xs"
              style={{ borderColor: STATUS_COLOR.good, color: STATUS_COLOR.good, background: "color-mix(in oklab, var(--status-good) 12%, transparent)" }}
            >
              No material issues flagged — current setup matches your numbers.
            </p>
          ) : (
            <ol className="space-y-1.5">
              {analysis.recommendations.map((r) => (
                <li key={r.priority} className="rounded border border-[#e5e2dc] bg-white px-3 py-2 text-xs">
                  <span className="font-numeric text-[rgba(28,27,24,0.5)]">{r.priority}.</span>{" "}
                  <span className="font-medium text-[#1c1b18]">{r.action}</span>
                  <p className="mt-0.5 text-[rgba(28,27,24,0.55)]">{r.rationale}</p>
                </li>
              ))}
            </ol>
          )}
        </section>

        {analysis.bagLevelFlags.length > 0 && (
          <section>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.55)]">
              Bag-Level Gapping
            </h2>
            <div className="space-y-1.5">
              {analysis.bagLevelFlags.map((f, i) => (
                <FlagRow key={i} flag={f} />
              ))}
            </div>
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
              const dispersionPoints = entry
                ? flagOutliers(entry.shots).map((s) => ({
                    side: s.metrics.curveDistance,
                    carry: s.metrics.carryDistance,
                    excluded: s.excluded,
                  }))
                : [];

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
                  <p className="mb-2 text-xs text-[rgba(28,27,24,0.55)]">{ca.verdict}</p>

                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_auto]">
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
                    {dispersionPoints.length > 0 && (
                      <div className="shrink-0">
                        <p className="mb-1 text-center text-[10px] uppercase text-[rgba(28,27,24,0.5)]">Dispersion</p>
                        <DispersionChart
                          points={dispersionPoints}
                          color={catColor.hex}
                          width={220}
                          height={220}
                          handedness={handedness}
                        />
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
