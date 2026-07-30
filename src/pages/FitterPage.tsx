import { useMemo, useState } from "react";
import type { Session } from "../types/shot";
import type { EquipmentSet } from "../types/equipment";
import type { Handedness } from "../hooks/useHandedness";
import { byClubOrder, categoryOf, clubDisplayLabel, clubMatchesFocus, type ClubType, type FittingFocus } from "../types/club";
import { DEFAULT_INTAKE } from "../types/fitter";
import { computeFittingNeeds, shaftTargetFor } from "../lib/fitter/needs";
import { computeClubStats, flagOutliers } from "../lib/aggregate";
import { median } from "../lib/stats";
import { findBall, findHead, findShaft } from "../data/equipment";
import { CATEGORY_COLOR } from "../lib/categoryColor";
import { TopChangesList } from "../components/fitter/TopChangesList";
import { deriveTopChanges, type GroupShaftTarget } from "../lib/fitter/topChanges";

interface FitterPageProps {
  session: Session;
  equipment: EquipmentSet;
  handedness: Handedness;
  fittingFocus: FittingFocus;
  budgetUSD?: number;
  /** Optional body measurements for the static-fit length/lie starting point — see
   *  lib/fitter/staticFit.ts. Undefined fields simply skip that card. */
  heightIn?: number;
  wristToFloorIn?: number;
}

// No questionnaire UI anymore (see the stripped-down Recommendations page) — computeFittingNeeds
// still needs an intake to fall back on when there's no measured data, so a fixed, reasonable
// default stands in rather than asking the golfer to fill out a form.
const INTAKE = DEFAULT_INTAKE;

export function FitterPage({ session, equipment, handedness, fittingFocus, budgetUSD, heightIn, wristToFloorIn }: FitterPageProps) {
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  // Scope the club tabs to the golfer's chosen fitting focus — falls back to the full bag if
  // nothing logged actually falls inside the focus, so a mismatched focus doesn't leave this
  // page empty.
  const orderedClubs = useMemo(() => {
    const inFocus = session.clubs.filter((c) => clubMatchesFocus(c.club, fittingFocus));
    const scoped = inFocus.length > 0 ? inFocus : session.clubs;
    return scoped.slice().sort((a, b) => byClubOrder(a.club, b.club));
  }, [session.clubs, fittingFocus]);
  const activeEntry = orderedClubs.find((c) => c.id === selectedClubId) ?? orderedClubs[0];
  const selectedClub: ClubType | undefined = activeEntry?.club;

  const stats = useMemo(() => {
    if (!activeEntry) return null;
    return computeClubStats({ ...activeEntry, shots: flagOutliers(activeEntry.shots) });
  }, [activeEntry]);

  const needs = useMemo(
    () => (selectedClub ? computeFittingNeeds(selectedClub, stats, INTAKE) : null),
    [selectedClub, stats],
  );

  const currentBuild = selectedClub ? equipment.current.builds[selectedClub] : undefined;
  const currentShaft = findShaft(currentBuild?.shaftId);
  const currentBall = findBall(equipment.current.ballId);
  const currentHead = findHead(currentBuild?.headId);

  // Irons and wedges are built on one shaft platform across the whole set, not fit club-by-club —
  // aggregate club speed across every iron/wedge in the bag (median of medians, one number per
  // club) and derive a single shared target from that, rather than each club's own measured speed.
  const groupShaftTarget: GroupShaftTarget | undefined = useMemo(() => {
    const ironWedgeEntries = session.clubs.filter((c) => {
      const cat = categoryOf(c.club);
      return cat === "iron" || cat === "wedge";
    });
    if (ironWedgeEntries.length === 0) return undefined;
    const clubSpeeds = ironWedgeEntries
      .map((c) => computeClubStats({ ...c, shots: flagOutliers(c.shots) })?.clubSpeed)
      .filter((cs): cs is NonNullable<typeof cs> => cs !== undefined && cs.n > 0)
      .map((cs) => cs.median);
    const aggregateClubSpeed = clubSpeeds.length > 0 ? median(clubSpeeds) : undefined;
    const target = shaftTargetFor("iron", aggregateClubSpeed, INTAKE.skillLevel);
    return { ...target, clubCount: ironWedgeEntries.length };
  }, [session.clubs]);

  const topChanges = useMemo(
    () =>
      selectedClub && needs
        ? deriveTopChanges(
            selectedClub,
            needs,
            stats,
            currentBuild,
            currentShaft,
            currentBall,
            handedness,
            currentHead,
            groupShaftTarget,
            { heightIn, wristToFloorIn },
          )
        : [],
    [selectedClub, needs, stats, currentBuild, currentShaft, currentBall, handedness, currentHead, groupShaftTarget, heightIn, wristToFloorIn],
  );

  if (!activeEntry || !selectedClub) {
    return (
      <div className="p-3 sm:p-4">
        <p className="text-sm text-[rgba(28,27,24,0.5)]">Add shot data on the Data tab to get recommendations.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-3 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-3 font-mono text-xs font-semibold uppercase tracking-wide text-[#1e4d36]">
            Recommendations
          </div>
          <h1 className="text-[26px] font-bold leading-tight tracking-tight text-[#1c1b18] sm:text-[32px]">
            {topChanges.length === 0
              ? "No changes to flag"
              : `${topChanges.length} change${topChanges.length === 1 ? "" : "s"}, ranked by confidence`}
          </h1>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {orderedClubs.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedClubId(c.id)}
              className="rounded-full px-3.5 py-1.5 text-xs font-medium"
              style={{
                background: activeEntry.id === c.id ? CATEGORY_COLOR[categoryOf(c.club)].hex : "#fff",
                color: activeEntry.id === c.id ? "#fff" : "rgba(28,27,24,0.6)",
                border: `1px solid ${activeEntry.id === c.id ? CATEGORY_COLOR[categoryOf(c.club)].hex : "#e5e2dc"}`,
              }}
            >
              {clubDisplayLabel(c.club)}
            </button>
          ))}
        </div>
      </div>

      <TopChangesList changes={topChanges} budgetUSD={budgetUSD} />

      <p className="text-[10px] text-[rgba(28,27,24,0.4)]">
        Directional recommendations based on general fitting conventions, not a guarantee — an
        actual fitting session with the physical clubs is the only way to confirm a combination
        works for your swing.
      </p>
    </div>
  );
}
