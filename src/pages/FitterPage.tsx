import { useMemo, useState } from "react";
import type { Session } from "../types/shot";
import type { EquipmentSet } from "../types/equipment";
import type { Handedness } from "../hooks/useHandedness";
import { CLUB_TYPES, categoryOf, type ClubType } from "../types/club";
import { DEFAULT_INTAKE, type FitterIntake } from "../types/fitter";
import { computeFittingNeeds } from "../lib/fitter/needs";
import { ballCompressionTarget, scoreBalls, scoreHeads, scoreShafts } from "../lib/fitter/scoreEquipment";
import { computeClubStats, flagOutliers } from "../lib/aggregate";
import { findBall, findHead, findShaft } from "../data/equipment";
import { CATEGORY_COLOR } from "../lib/categoryColor";
import { projectShaftChange } from "../lib/analysis/impact";
import { IntakeForm } from "../components/fitter/IntakeForm";
import { ScoredList } from "../components/fitter/ScoredList";
import { TopChangesList } from "../components/fitter/TopChangesList";
import { deriveTopChanges } from "../lib/fitter/topChanges";

interface FitterPageProps {
  session: Session;
  equipment: EquipmentSet;
  handedness: Handedness;
}

export function FitterPage({ session, equipment, handedness }: FitterPageProps) {
  const [intake, setIntake] = useState<FitterIntake>(DEFAULT_INTAKE);
  const clubsWithData = useMemo(() => new Set(session.clubs.map((c) => c.club)), [session.clubs]);
  const [selectedClub, setSelectedClub] = useState<ClubType>(
    session.clubs[0]?.club ?? "Driver",
  );

  const stats = useMemo(() => {
    const entry = session.clubs.find((c) => c.club === selectedClub);
    if (!entry) return null;
    return computeClubStats({ ...entry, shots: flagOutliers(entry.shots) });
  }, [session.clubs, selectedClub]);

  const needs = useMemo(
    () => computeFittingNeeds(selectedClub, stats, intake),
    [selectedClub, stats, intake],
  );

  const category = categoryOf(selectedClub);
  const catColor = CATEGORY_COLOR[category];

  const shaftOptions = useMemo(() => scoreShafts(category, needs), [category, needs]);
  const headOptions = useMemo(() => scoreHeads(category, needs, intake), [category, needs, intake]);
  const ballOptions = useMemo(
    () => scoreBalls(intake, needs.clubSpeed, needs.spinDelta),
    [intake, needs.clubSpeed, needs.spinDelta],
  );

  const displayedReasons = useMemo(() => {
    const reasons = [...needs.reasons];
    if (needs.clubSpeed === undefined) {
      const target = ballCompressionTarget(undefined, intake.skillLevel);
      reasons.push(
        `Ball compression target (~${target}) is also estimated from your "${intake.skillLevel}" skill level, not a measured swing speed.`,
      );
    }
    return reasons;
  }, [needs.reasons, needs.clubSpeed, intake.skillLevel]);

  const currentBuild = equipment.current.builds[selectedClub];
  const currentShaft = findShaft(currentBuild?.shaftId);
  const currentHead = findHead(currentBuild?.headId);
  const currentBall = findBall(equipment.current.ballId);

  const topChanges = useMemo(
    () => deriveTopChanges(selectedClub, needs, stats, currentBuild, currentShaft),
    [selectedClub, needs, stats, currentBuild, currentShaft],
  );

  return (
    <div className="space-y-6 p-3 sm:p-4">
      <section className="rounded-lg border border-[#e5e2dc] bg-white p-3">
        <h2 className="mb-1 text-sm font-semibold text-[#1c1b18]">Data Fitter</h2>
        <p className="mb-3 text-xs text-[rgba(28,27,24,0.5)]">
          Recommends a shaft, head, and ball per club — using your measured launch monitor data
          where it's available, and these questions to fill the gaps or confirm what the numbers
          say. Works with a club that has no data at all, using the questionnaire alone.
        </p>
        <IntakeForm intake={intake} onChange={setIntake} handedness={handedness} />
      </section>

      <section className="rounded-lg border border-[#e5e2dc] bg-white p-3">
        <div className="mb-2 flex items-center gap-2">
          <h3 className="text-sm font-semibold text-[#1c1b18]">Club to fit</h3>
          <select
            value={selectedClub}
            onChange={(e) => setSelectedClub(e.target.value as ClubType)}
            className="rounded border border-[#e5e2dc] bg-white px-2 py-1 font-numeric text-xs text-[#1c1b18]"
          >
            {CLUB_TYPES.map((c) => (
              <option key={c} value={c}>
                {c}
                {clubsWithData.has(c) ? " (has data)" : ""}
              </option>
            ))}
          </select>
        </div>
        <p className="text-xs text-[rgba(28,27,24,0.5)]">
          {stats
            ? `Using your measured session data for ${selectedClub} (median club speed ${stats.clubSpeed.n ? Math.round(stats.clubSpeed.median) + "mph" : "n/a"}).`
            : `No session data for ${selectedClub} — recommendations are based on the questionnaire only.`}
        </p>
        {(currentShaft || currentHead || currentBall) && (
          <p className="mt-1 text-xs text-[rgba(28,27,24,0.5)]">
            Currently gaming: {currentHead ? `${currentHead.brand} ${currentHead.model}` : "I don't know (head)"} /{" "}
            {currentShaft ? `${currentShaft.brand} ${currentShaft.model}` : "I don't know (shaft)"} /{" "}
            {currentBall ? `${currentBall.brand} ${currentBall.model}` : "I don't know (ball)"} — set these on
            Data Input or the Equipment tab.
          </p>
        )}
      </section>

      {displayedReasons.length > 0 && (
        <section className="rounded-lg border-l-4 bg-white p-3" style={{ borderLeftColor: catColor.hex }}>
          <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.55)]">
            What's driving this recommendation
          </h3>
          <ul className="space-y-1 text-xs text-[rgba(28,27,24,0.7)]">
            {displayedReasons.map((r, i) => (
              <li key={i}>• {r}</li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-1 text-sm font-semibold text-[#1c1b18]">Three changes, ranked by confidence</h2>
        <p className="mb-3 text-xs text-[rgba(28,27,24,0.5)]">
          A plain-language summary of the math below — specific shaft/head/ball picks from the
          catalog follow underneath.
        </p>
        <TopChangesList changes={topChanges} />
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-lg border border-[#e5e2dc] bg-white p-3">
          <ScoredList
            title={`Shaft — ${selectedClub}`}
            options={shaftOptions}
            accentColor={catColor.hex}
            currentId={currentShaft?.id}
            specFor={(shaft) => {
              const midWeight = Math.round((shaft.weightRangeGrams[0] + shaft.weightRangeGrams[1]) / 2);
              const to = `${shaft.flexOptions.join("/")} flex, ~${midWeight}g`;
              if (!currentShaft) return { to };
              const currentMid = Math.round((currentShaft.weightRangeGrams[0] + currentShaft.weightRangeGrams[1]) / 2);
              const from = `${currentShaft.flexOptions.join("/")}, ~${currentMid}g`;
              const impact = projectShaftChange(currentShaft, shaft);
              return { from, to, improvement: impact ? `Carry ${impact.carryDelta}` : undefined };
            }}
          />
        </div>
        <div className="rounded-lg border border-[#e5e2dc] bg-white p-3">
          <ScoredList
            title={`Head — ${selectedClub}`}
            options={headOptions}
            accentColor={catColor.hex}
            currentId={currentHead?.id}
            specFor={(head) => ({
              from: currentHead ? `${currentHead.brand} ${currentHead.model}` : undefined,
              to: `${head.brand} ${head.model}`,
            })}
          />
        </div>
        <div className="rounded-lg border border-[#e5e2dc] bg-white p-3">
          <ScoredList
            title="Ball"
            options={ballOptions}
            accentColor={catColor.hex}
            currentId={currentBall?.id}
            specFor={(ball) => ({
              from: currentBall ? `${currentBall.brand} ${currentBall.model}` : undefined,
              to: `${ball.brand} ${ball.model}`,
            })}
          />
        </div>
      </section>

      <p className="text-[10px] text-[rgba(28,27,24,0.4)]">
        Directional recommendations based on published equipment profiles and general fitting
        conventions, not a guarantee — an actual fitting session with the physical clubs is the only
        way to confirm a combination works for your swing.
      </p>
    </div>
  );
}
