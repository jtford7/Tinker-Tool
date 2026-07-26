import { useMemo, useState } from "react";
import type { useSession } from "../hooks/useSession";
import type { useEquipmentSet } from "../hooks/useEquipmentSet";
import type { Handedness } from "../hooks/useHandedness";
import { categoryOf, clubDisplayLabel, type ClubType } from "../types/club";
import { DEFAULT_INTAKE } from "../types/fitter";
import { computeFittingNeeds } from "../lib/fitter/needs";
import { computeClubStats, flagOutliers } from "../lib/aggregate";
import { findBall, findShaft } from "../data/equipment";
import { CATEGORY_COLOR } from "../lib/categoryColor";
import { TopChangesList } from "../components/fitter/TopChangesList";
import { deriveTopChanges } from "../lib/fitter/topChanges";
import { EquipmentPage } from "./EquipmentPage";

interface FitterPageProps {
  sessionApi: ReturnType<typeof useSession>;
  equipmentApi: ReturnType<typeof useEquipmentSet>;
  handedness: Handedness;
}

// No questionnaire UI anymore (see the stripped-down Recommendations page) — computeFittingNeeds
// still needs an intake to fall back on when there's no measured data, so a fixed, reasonable
// default stands in rather than asking the golfer to fill out a form.
const INTAKE = DEFAULT_INTAKE;

export function FitterPage({ sessionApi, equipmentApi }: FitterPageProps) {
  const { session } = sessionApi;
  const { equipment } = equipmentApi;
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [equipmentOpen, setEquipmentOpen] = useState(false);
  const activeEntry = session.clubs.find((c) => c.id === selectedClubId) ?? session.clubs[0];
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

  const topChanges = useMemo(
    () => (selectedClub && needs ? deriveTopChanges(selectedClub, needs, stats, currentBuild, currentShaft, currentBall) : []),
    [selectedClub, needs, stats, currentBuild, currentShaft, currentBall],
  );

  if (!activeEntry || !selectedClub) {
    return (
      <div className="p-3 sm:p-4">
        <p className="text-sm text-[rgba(28,27,24,0.5)]">Add shot data on the Dashboard tab to get recommendations.</p>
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
            Three changes, ranked by confidence
          </h1>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {session.clubs.map((c) => (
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

      <div className="rounded-lg border border-[#e5e2dc] bg-white">
        <button
          type="button"
          onClick={() => setEquipmentOpen((v) => !v)}
          className="flex w-full items-center justify-between px-5 py-3.5 text-left text-sm font-semibold text-[#1c1b18]"
        >
          Equipment — current &amp; candidate builds
          <span className="font-mono text-xs text-[rgba(28,27,24,0.4)]">{equipmentOpen ? "▲ hide" : "▼ edit"}</span>
        </button>
        {equipmentOpen && (
          <div className="border-t border-[#e5e2dc]">
            <EquipmentPage equipment={equipment} equipmentApi={equipmentApi} session={session} compact />
          </div>
        )}
      </div>

      <TopChangesList changes={topChanges} />

      <p className="text-[10px] text-[rgba(28,27,24,0.4)]">
        Directional recommendations based on general fitting conventions, not a guarantee — an
        actual fitting session with the physical clubs is the only way to confirm a combination
        works for your swing.
      </p>
    </div>
  );
}
