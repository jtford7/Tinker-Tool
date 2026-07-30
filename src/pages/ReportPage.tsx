import { useMemo, useState } from "react";
import type { Session } from "../types/shot";
import type { EquipmentSet } from "../types/equipment";
import type { Handedness } from "../hooks/useHandedness";
import type { UnitSystem } from "../hooks/useUnits";
import { FittingTargetsSection } from "../components/FittingTargetsSection";
import { analyzeBag } from "../lib/analysis";
import { FlagRow } from "../components/FlagBadge";
import { DispersionChart } from "../components/charts/DispersionChart";
import { LaunchSpinChart } from "../components/charts/LaunchSpinChart";
import { CarryHistogram } from "../components/charts/CarryHistogram";
import { BagGappingChart } from "../components/BagGappingChart";
import { computeClubStats, flagOutliers } from "../lib/aggregate";
import { byClubOrder, categoryOf, clubDisplayLabel, clubMatchesFocus, type ClubType, type FittingFocus } from "../types/club";
import { CATEGORY_COLOR } from "../lib/categoryColor";
import { clubLaunchSpinWindow, driverLaunchWindow, driverSpinWindow } from "../lib/analysis/benchmarks";

interface ReportPageProps {
  session: Session;
  equipment: EquipmentSet;
  handedness: Handedness;
  units: UnitSystem;
  fittingFocus: FittingFocus;
  handicapIndex?: number;
  /** Undefined hides the button entirely — the sample dashboard and the real app both have a
   *  Recommendations tab to jump to, but a caller with no such next step (if one ever exists)
   *  isn't forced to invent one. */
  onViewRecommendations?: () => void;
  /** Defaults to shown — the sample dashboard sets this false since exporting fabricated demo data
   *  as a "report" isn't a real action a visitor should be offered there. */
  showExportPdf?: boolean;
}

export function ReportPage({
  session,
  equipment,
  handedness,
  units,
  fittingFocus,
  handicapIndex,
  onViewRecommendations,
  showExportPdf = true,
}: ReportPageProps) {
  const analysis = useMemo(() => analyzeBag(session, equipment), [session, equipment]);
  const [selectedClub, setSelectedClub] = useState<ClubType | null>(null);
  const [exporting, setExporting] = useState(false);
  // Scope the dashboard to the golfer's chosen fitting focus — falls back to the full bag if
  // nothing in the session actually falls inside the focus (e.g. they picked "Wedges" but only
  // logged irons), so a mismatched focus never leaves the page looking empty.
  const focusedClubs = useMemo(() => {
    const inFocus = session.clubs.filter((c) => clubMatchesFocus(c.club, fittingFocus));
    return inFocus.length > 0 ? inFocus : session.clubs;
  }, [session.clubs, fittingFocus]);
  const activeClub = selectedClub ?? focusedClubs[0]?.club ?? null;

  const gapRows = useMemo(() => {
    const rows = focusedClubs
      .map((entry) => {
        const stats = computeClubStats({ ...entry, shots: flagOutliers(entry.shots) });
        if (!stats || stats.carryDistance.n === 0) return null;
        return { club: entry.club, carry: stats.carryDistance.median, color: CATEGORY_COLOR[categoryOf(entry.club)].hex };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null)
      .sort((a, b) => byClubOrder(a.club, b.club));

    return rows.map((r, i) => {
      const next = rows[i + 1];
      const gap = next ? r.carry - next.carry : null;
      const flagged = gap !== null && gap > 30;
      return { ...r, flagged };
    });
  }, [focusedClubs]);

  const gapTakeaway = useMemo(() => {
    const flaggedRow = gapRows.find((r) => r.flagged);
    if (!flaggedRow) return "No yardage gaps flagged across the bag.";
    return `Gap around ${flaggedRow.club} exceeds 30 yards from its neighbor — consider adding a club to fill it.`;
  }, [gapRows]);

  if (session.clubs.length === 0) {
    return (
      <div className="p-3 sm:p-4">
        <p className="text-sm text-[rgba(28,27,24,0.5)]">
          Add shot data on the Data tab to generate a fitting report.
        </p>
      </div>
    );
  }

  const activeEntry = session.clubs.find((c) => c.club === activeClub);
  const activeShots = activeEntry ? flagOutliers(activeEntry.shots) : [];
  const activeStats = activeEntry ? computeClubStats({ ...activeEntry, shots: activeShots }) : null;
  const activeCatColor = activeClub ? CATEGORY_COLOR[categoryOf(activeClub)] : CATEGORY_COLOR.driver;
  const activeClubAnalysis = activeClub ? analysis.clubs.find((c) => c.club === activeClub) : undefined;
  const activeHasRedFlag = activeClubAnalysis?.flags.some((f) => f.severity === "red") ?? false;
  const activeHasYellowFlag = activeClubAnalysis?.flags.some((f) => f.severity === "yellow") ?? false;
  const activeTopFlag = activeClubAnalysis?.flags.find((f) => f.severity !== "green");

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
  // Driver/mini-driver scale their window with the golfer's own measured clubhead speed; every
  // other club uses a fixed, loft-driven window that doesn't need clubSpeed data to be present.
  const launchSpinWindow = !activeClub
    ? undefined
    : categoryOf(activeClub) === "driver"
      ? activeStats && activeStats.clubSpeed.n > 0
        ? (() => {
            const [launchLo, launchHi] = driverLaunchWindow(activeStats.clubSpeed.median);
            const [spinLo, spinHi] = driverSpinWindow(activeStats.clubSpeed.median);
            return { launchLo, launchHi, spinLo, spinHi };
          })()
        : undefined
      : clubLaunchSpinWindow(activeClub);

  const outsideWindowCount = launchSpinWindow
    ? launchSpinPoints.filter(
        (p) => p.launch < launchSpinWindow.launchLo || p.launch > launchSpinWindow.launchHi || p.spin < launchSpinWindow.spinLo || p.spin > launchSpinWindow.spinHi,
      ).length
    : 0;

  return (
    <div className="space-y-5 p-3 sm:p-4">
      <div className="no-print flex items-center justify-end gap-2.5">
        {showExportPdf && (
          <button
            type="button"
            onClick={async () => {
              setExporting(true);
              try {
                // Lazy-loaded — jsPDF/autotable only need to load once someone actually clicks
                // this, not on every visit to the Dashboard tab.
                const { exportReportPdf } = await import("../lib/exportReportPdf");
                exportReportPdf(session, equipment, units);
              } finally {
                setExporting(false);
              }
            }}
            disabled={exporting}
            className="rounded border border-[#e5e2dc] px-3 py-1.5 text-xs text-[rgba(28,27,24,0.7)] hover:bg-[#f1efe9] disabled:opacity-50"
          >
            {exporting ? "Preparing…" : "Export PDF"}
          </button>
        )}
        {onViewRecommendations && (
          <button
            type="button"
            onClick={onViewRecommendations}
            className="rounded px-3 py-1.5 text-xs font-semibold text-white"
            style={{ background: "var(--cat-driver)" }}
          >
            View Recommendations →
          </button>
        )}
      </div>

      <div className="printable-report space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <section className="max-w-2xl">
            <div
              className="mb-1 font-mono text-[11px] font-semibold uppercase tracking-wide"
              style={{
                color: activeHasRedFlag
                  ? "var(--status-critical)"
                  : activeHasYellowFlag
                    ? "var(--status-warning)"
                    : "var(--status-good)",
              }}
            >
              {activeHasRedFlag ? "Verdict" : activeHasYellowFlag ? "Worth a look" : "All clear"}
            </div>
            <h1 className="mb-1.5 text-[26px] font-bold leading-tight tracking-tight text-[#1c1b18] sm:text-[30px]">
              {activeClubAnalysis?.verdict ?? (activeClub ? `Add shot data for ${clubDisplayLabel(activeClub)} to get a verdict.` : "Add shot data to get a verdict.")}
            </h1>
            <p className="text-sm text-[rgba(28,27,24,0.6)]">
              {activeTopFlag?.message ??
                "No material issues flagged for this club — current setup matches your numbers."}
            </p>
          </section>
          <div className="flex flex-wrap justify-end gap-2">
            {focusedClubs
              .slice()
              .sort((a, b) => byClubOrder(a.club, b.club))
              .map((c) => (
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
            <div className="mb-0.5 text-sm font-semibold text-[#1c1b18]">Dispersion &mdash; {activeClub ? clubDisplayLabel(activeClub) : ""}</div>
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
              {launchSpinWindow
                ? `Green box = optimal for ${activeClub ? clubDisplayLabel(activeClub) : ""}`
                : "Add club speed data to compute a window for this club"}
            </div>
            {launchSpinPoints.length > 0 ? (
              <LaunchSpinChart points={launchSpinPoints} window={launchSpinWindow} color={activeCatColor.hex} width={480} height={260} />
            ) : (
              <p className="text-xs text-[rgba(28,27,24,0.5)]">No launch/spin data for this club yet.</p>
            )}
            <p className="mt-3 border-t border-[#e5e2dc] pt-2.5 text-xs text-[rgba(28,27,24,0.55)]">
              {launchSpinWindow
                ? `${outsideWindowCount} of ${launchSpinPoints.length} shots fall outside the optimal launch/spin window.`
                : "Add club speed data for this club to compute an optimal-window overlay."}
            </p>
          </div>

          <div className="rounded-lg border border-[#e5e2dc] bg-white p-6">
            <div className="mb-0.5 text-sm font-semibold text-[#1c1b18]">Carry distance distribution</div>
            <div className="mb-3 font-mono text-[10px] uppercase tracking-wide text-[rgba(28,27,24,0.4)]">
              {activeClub ? clubDisplayLabel(activeClub) : ""} &middot; {carryValues.length} shots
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

        {activeClub && (
          <FittingTargetsSection
            club={activeClub}
            units={units}
            handicapIndex={handicapIndex}
            avgBallSpeed={activeStats && activeStats.ballSpeed.n > 0 ? activeStats.ballSpeed.median : undefined}
            avgLaunchAngle={activeStats && activeStats.launchAngle.n > 0 ? activeStats.launchAngle.median : undefined}
            avgSpinRate={activeStats && activeStats.spinRate.n > 0 ? activeStats.spinRate.median : undefined}
            avgCarry={activeStats && activeStats.carryDistance.n > 0 ? activeStats.carryDistance.median : undefined}
            avgSmashFactor={activeStats && activeStats.smashFactor.n > 0 ? activeStats.smashFactor.median : undefined}
            avgDescentAngle={activeStats && activeStats.descentAngle.n > 0 ? activeStats.descentAngle.median : undefined}
          />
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
