import { useMemo, useState } from "react";
import type { useSession } from "../hooks/useSession";
import type { useEquipmentSet } from "../hooks/useEquipmentSet";
import type { Handedness } from "../hooks/useHandedness";
import type { UnitSystem } from "../hooks/useUnits";
import { FittingTargetsSection } from "../components/FittingTargetsSection";
import { DataEntryPage } from "./DataEntryPage";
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
import { NOMINAL_LOFT, categoryOf, clubDisplayLabel, type ClubType } from "../types/club";
import { CATEGORY_COLOR, STATUS_COLOR } from "../lib/categoryColor";
import { driverLaunchWindow, driverSpinWindow } from "../lib/analysis/benchmarks";

interface ReportPageProps {
  sessionApi: ReturnType<typeof useSession>;
  equipmentApi: ReturnType<typeof useEquipmentSet>;
  handedness: Handedness;
  units: UnitSystem;
}

export function ReportPage({ sessionApi, equipmentApi, handedness, units }: ReportPageProps) {
  const { session } = sessionApi;
  const { equipment } = equipmentApi;
  const analysis = useMemo(() => analyzeBag(session, equipment), [session, equipment]);
  const [selectedClub, setSelectedClub] = useState<ClubType | null>(null);
  const [dataEntryOpen, setDataEntryOpen] = useState(session.clubs.length === 0);
  const activeClub = selectedClub ?? session.clubs[0]?.club ?? null;

  const gapRows = useMemo(() => {
    const rows = session.clubs
      .map((entry) => {
        const stats = computeClubStats({ ...entry, shots: flagOutliers(entry.shots) });
        if (!stats || stats.carryDistance.n === 0) return null;
        return { club: entry.club, carry: stats.carryDistance.median, color: CATEGORY_COLOR[categoryOf(entry.club)].hex };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null)
      .sort((a, b) => NOMINAL_LOFT[a.club] - NOMINAL_LOFT[b.club]);

    return rows.map((r, i) => {
      const next = rows[i + 1];
      const gap = next ? r.carry - next.carry : null;
      const flagged = gap !== null && gap > 30;
      return { ...r, flagged };
    });
  }, [session.clubs]);

  const gapTakeaway = useMemo(() => {
    const flaggedRow = gapRows.find((r) => r.flagged);
    if (!flaggedRow) return "No yardage gaps flagged across the bag.";
    return `Gap around ${flaggedRow.club} exceeds 30 yards from its neighbor — consider adding a club to fill it.`;
  }, [gapRows]);

  if (dataEntryOpen || session.clubs.length === 0) {
    return (
      <div className="p-3 sm:p-4">
        <div className="mb-3 font-mono text-xs font-semibold uppercase tracking-wide text-[#1e4d36]">New session</div>
        <h1 className="mb-4 text-[26px] font-bold leading-tight tracking-tight text-[#1c1b18] sm:text-[32px]">
          Enter launch monitor data
        </h1>
        <DataEntryPage
          session={session}
          sessionApi={sessionApi}
          equipmentApi={equipmentApi}
          units={units}
          onRunAnalysis={() => setDataEntryOpen(false)}
          submitLabel="Continue to dashboard ↓"
        />
      </div>
    );
  }

  const activeCa = analysis.clubs.find((ca) => ca.club === activeClub);
  const activeEntry = session.clubs.find((c) => c.club === activeClub);
  const activeShots = activeEntry ? flagOutliers(activeEntry.shots) : [];
  const activeStats = activeEntry ? computeClubStats({ ...activeEntry, shots: activeShots }) : null;
  const activeCatColor = activeClub ? CATEGORY_COLOR[categoryOf(activeClub)] : CATEGORY_COLOR.driver;

  const dispersionPoints = activeShots.map((s) => ({
    side: s.metrics.curveDistance,
    carry: s.metrics.carryDistance,
    excluded: s.excluded,
  }));
  const launchSpinPoints = activeShots.map((s) => ({
    launch: s.metrics.launchAngle,
    spin: s.metrics.spinRate,
    excluded: s.excluded,
  }));
  const carryValues = activeShots.filter((s) => !s.excluded).map((s) => s.metrics.carryDistance);
  const launchSpinWindow =
    activeClub && categoryOf(activeClub) === "driver" && activeStats && activeStats.clubSpeed.n > 0
      ? (() => {
          const [launchLo, launchHi] = driverLaunchWindow(activeStats.clubSpeed.median);
          const [spinLo, spinHi] = driverSpinWindow(activeStats.clubSpeed.median);
          return { launchLo, launchHi, spinLo, spinHi };
        })()
      : undefined;

  const outsideWindowCount = launchSpinWindow
    ? launchSpinPoints.filter(
        (p) => p.launch < launchSpinWindow.launchLo || p.launch > launchSpinWindow.launchHi || p.spin < launchSpinWindow.spinLo || p.spin > launchSpinWindow.spinHi,
      ).length
    : 0;

  const currentBuild = activeClub ? equipment.current.builds[activeClub] : undefined;
  const candidateBuild = activeClub ? equipment.candidate.builds[activeClub] : undefined;
  const impact =
    currentBuild?.shaftId && candidateBuild?.shaftId
      ? projectShaftChange(findShaft(currentBuild.shaftId), findShaft(candidateBuild.shaftId))
      : null;

  return (
    <div className="space-y-5 p-3 sm:p-4">
      <div className="no-print flex justify-end gap-2">
        <button
          type="button"
          onClick={() => setDataEntryOpen(true)}
          className="rounded border border-[#e5e2dc] px-3 py-1.5 text-xs text-[rgba(28,27,24,0.7)] hover:bg-[#f1efe9]"
        >
          Edit data ✎
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded border border-[#e5e2dc] px-3 py-1.5 text-xs text-[rgba(28,27,24,0.7)] hover:bg-[#f1efe9]"
        >
          Export PDF
        </button>
      </div>

      <div className="printable-report space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <section className="max-w-2xl">
            <div
              className="mb-1 font-mono text-[11px] font-semibold uppercase tracking-wide"
              style={{ color: analysis.recommendations.length > 0 ? "var(--status-critical)" : "var(--status-good)" }}
            >
              {analysis.recommendations.length > 0 ? "Verdict" : "All clear"}
            </div>
            <h1 className="mb-1.5 text-[26px] font-bold leading-tight tracking-tight text-[#1c1b18] sm:text-[30px]">
              {analysis.recommendations[0]?.action ?? "Your setup checks out."}
            </h1>
            <p className="text-sm text-[rgba(28,27,24,0.6)]">
              {analysis.recommendations[0]?.rationale ??
                "No material issues flagged across your bag — current setup matches your numbers."}
            </p>
          </section>
          <div className="flex flex-wrap justify-end gap-2">
            {session.clubs.map((c) => (
              <button
                key={c.club}
                type="button"
                onClick={() => setSelectedClub(c.club)}
                className="rounded-full px-3.5 py-1.5 text-xs font-medium"
                style={{
                  background: activeClub === c.club ? CATEGORY_COLOR[categoryOf(c.club)].hex : "#fff",
                  color: activeClub === c.club ? "#fff" : "rgba(28,27,24,0.6)",
                  border: `1px solid ${activeClub === c.club ? CATEGORY_COLOR[categoryOf(c.club)].hex : "#e5e2dc"}`,
                }}
              >
                {clubDisplayLabel(c.club)}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-lg border border-[#e5e2dc] bg-white p-6">
            <div className="mb-0.5 text-sm font-semibold text-[#1c1b18]">Dispersion &mdash; {activeClub}</div>
            <div className="mb-3 font-mono text-[10px] uppercase tracking-wide text-[rgba(28,27,24,0.4)]">
              Downrange vs. left/right offset
            </div>
            {dispersionPoints.length > 0 ? (
              <DispersionChart points={dispersionPoints} color={activeCatColor.hex} width={480} height={260} handedness={handedness} />
            ) : (
              <p className="text-xs text-[rgba(28,27,24,0.5)]">No shot data for this club yet.</p>
            )}
            <p className="mt-3 border-t border-[#e5e2dc] pt-2.5 text-xs text-[rgba(28,27,24,0.55)]">
              {activeStats && activeStats.curveDistance.n > 0
                ? (() => {
                    const wideMisses = dispersionPoints.filter((p) => Math.abs(p.side) > 16).length;
                    const base = `Miss pattern skews ${activeStats.curveDistance.median >= 0 ? "right" : "left"} by ${Math.abs(activeStats.curveDistance.median).toFixed(1)}yds on average`;
                    return wideMisses > 0 ? `${base}, with ${wideMisses} shot${wideMisses === 1 ? "" : "s"} outside the normal window.` : `${base}.`;
                  })()
                : "Add curve/side data to see a dispersion trend."}
            </p>
          </div>

          <div className="rounded-lg border border-[#e5e2dc] bg-white p-6">
            <div className="mb-0.5 text-sm font-semibold text-[#1c1b18]">Launch &amp; spin window</div>
            <div className="mb-3 font-mono text-[10px] uppercase tracking-wide text-[rgba(28,27,24,0.4)]">
              {launchSpinWindow ? `Green box = optimal for ${activeClub}` : "No optimal window computed for this club"}
            </div>
            {launchSpinPoints.length > 0 ? (
              <LaunchSpinChart points={launchSpinPoints} window={launchSpinWindow} color={activeCatColor.hex} width={480} height={260} />
            ) : (
              <p className="text-xs text-[rgba(28,27,24,0.5)]">No launch/spin data for this club yet.</p>
            )}
            <p className="mt-3 border-t border-[#e5e2dc] pt-2.5 text-xs text-[rgba(28,27,24,0.55)]">
              {launchSpinWindow
                ? `${outsideWindowCount} of ${launchSpinPoints.length} shots fall outside the optimal launch/spin window.`
                : "Optimal-window overlay is only computed for driver right now."}
            </p>
          </div>

          <div className="rounded-lg border border-[#e5e2dc] bg-white p-6">
            <div className="mb-0.5 text-sm font-semibold text-[#1c1b18]">Carry distance distribution</div>
            <div className="mb-3 font-mono text-[10px] uppercase tracking-wide text-[rgba(28,27,24,0.4)]">
              {activeClub} &middot; {carryValues.length} shots
            </div>
            {carryValues.length > 0 ? (
              <CarryHistogram values={carryValues} color={activeCatColor.hex} width={480} height={260} />
            ) : (
              <p className="text-xs text-[rgba(28,27,24,0.5)]">No carry data for this club yet.</p>
            )}
            <p className="mt-3 border-t border-[#e5e2dc] pt-2.5 text-xs text-[rgba(28,27,24,0.55)]">
              {carryValues.length > 0
                ? `Carry ranges ${Math.round(Math.min(...carryValues))}\u2013${Math.round(Math.max(...carryValues))}yds, centered near ${Math.round(activeStats?.carryDistance.median ?? 0)}yds.`
                : "Add carry data to see the distribution."}
            </p>
          </div>

          <div className="rounded-lg border border-[#e5e2dc] bg-white p-6">
            <div className="mb-0.5 text-sm font-semibold text-[#1c1b18]">Gapping across the bag</div>
            <div className="mb-3 font-mono text-[10px] uppercase tracking-wide text-[rgba(28,27,24,0.4)]">
              Median carry per club, driver to wedge
            </div>
            <BagGappingChart rows={gapRows} />
            <p className="mt-3 border-t border-[#e5e2dc] pt-2.5 text-xs text-[rgba(28,27,24,0.55)]">{gapTakeaway}</p>
          </div>
        </div>

        {activeClub && categoryOf(activeClub) === "driver" && (
          <FittingTargetsSection
            club={activeClub}
            units={units}
            avgBallSpeed={activeStats && activeStats.ballSpeed.n > 0 ? activeStats.ballSpeed.median : undefined}
            avgLaunchAngle={activeStats && activeStats.launchAngle.n > 0 ? activeStats.launchAngle.median : undefined}
            avgSpinRate={activeStats && activeStats.spinRate.n > 0 ? activeStats.spinRate.median : undefined}
            avgCarry={activeStats && activeStats.carryDistance.n > 0 ? activeStats.carryDistance.median : undefined}
          />
        )}

        {activeCa && (
          <section className="rounded-lg border-l-4 bg-white p-3" style={{ borderLeftColor: activeCatColor.hex }}>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#1c1b18]">Flags for {activeClub}</h2>
              <span
                className="rounded px-2 py-0.5 text-[10px] font-medium text-white"
                style={{ backgroundColor: activeCa.goodStuff ? STATUS_COLOR.good : STATUS_COLOR.warning }}
              >
                {activeCa.goodStuff ? "Good stuff" : "Opportunity found"}
              </span>
            </div>
            <div className="space-y-1.5">
              {activeCa.flags.map((f, i) => (
                <FlagRow key={i} flag={f} />
              ))}
              {impact && (
                <div className="mt-2 rounded border border-[#e5e2dc] bg-[#faf9f6] px-3 py-2 text-xs">
                  <p className="font-medium" style={{ color: activeCatColor.hex }}>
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
              <WhatIfPanel club={activeClub ?? ""} />
            </div>
          </section>
        )}

        {analysis.bagLevelFlags.length > 0 && (
          <section>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.55)]">
              Bag-Level Gapping Flags
            </h2>
            <div className="space-y-1.5">
              {analysis.bagLevelFlags.map((f, i) => (
                <FlagRow key={i} flag={f} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
