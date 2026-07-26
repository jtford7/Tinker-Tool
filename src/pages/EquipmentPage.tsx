import type { useEquipmentSet } from "../hooks/useEquipmentSet";
import type { EquipmentSet } from "../types/equipment";
import type { Session } from "../types/shot";
import { byClubOrder, categoryOf } from "../types/club";
import { BuildRow } from "../components/BuildRow";
import { EquipmentSelect } from "../components/EquipmentSelect";
import { BALLS } from "../data/equipment";

interface EquipmentPageProps {
  equipment: EquipmentSet;
  equipmentApi: ReturnType<typeof useEquipmentSet>;
  session: Session;
}

function BagColumn({
  title,
  bag,
  clubs,
  equipmentApi,
  bagKey,
}: {
  title: string;
  bag: EquipmentSet["current"];
  clubs: Session["clubs"];
  equipmentApi: ReturnType<typeof useEquipmentSet>;
  bagKey: "current" | "candidate";
}) {
  const ballOptions = BALLS.map((b) => ({
    id: b.id,
    label: `${b.brand} ${b.model}`,
    description: b.description,
    iconKind: "ball" as const,
    iconColor: "#e6e6e0",
  }));

  const orderedClubs = clubs.slice().sort((a, b) => byClubOrder(a.club, b.club));
  const ironWedgeClubs = orderedClubs
    .map((c) => c.club)
    .filter((club) => categoryOf(club) === "iron" || categoryOf(club) === "wedge");

  return (
    <div className="rounded-lg border border-[#e5e2dc] bg-white p-6">
      <h3 className="mb-4 text-[19px] font-semibold tracking-tight text-[#1c1b18]">{title}</h3>
      <div className="mb-5">
        <label className="mb-2 block font-mono text-[11px] font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.5)]">
          Ball
        </label>
        <EquipmentSelect
          options={ballOptions}
          value={bag.ballId}
          onChange={(id) => equipmentApi.setBall(bagKey, id ?? "")}
          placeholder="Select ball…"
        />
      </div>

      {clubs.length === 0 ? (
        <p className="text-sm text-[rgba(28,27,24,0.5)]">
          Add clubs on the Data tab to build out this bag.
        </p>
      ) : (
        <div>
          <div className="hidden grid-cols-[3rem_1fr_1fr_5.5rem_5rem_4.5rem] gap-2 border-b border-[#e5e2dc] pb-2 font-mono text-[11px] font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.5)] sm:grid">
            <span>Club</span>
            <span>Head</span>
            <span>Shaft</span>
            <span>Flex</span>
            <span>Weight</span>
            <span>Loft</span>
          </div>
          {orderedClubs.map((c) => {
            const isIronOrWedge = categoryOf(c.club) === "iron" || categoryOf(c.club) === "wedge";
            return (
              <BuildRow
                key={c.club}
                club={c.club}
                build={bag.builds[c.club]}
                onChange={(build) => equipmentApi.updateBuild(bagKey, c.club, build)}
                groupLabel="all irons & wedges"
                onApplyToGroup={
                  isIronOrWedge && ironWedgeClubs.length > 1
                    ? () => equipmentApi.applyBuildToClubs(bagKey, ironWedgeClubs, bag.builds[c.club] ?? {})
                    : undefined
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

export function EquipmentPage({ equipment, equipmentApi, session }: EquipmentPageProps) {
  return (
    <div className="p-3 sm:p-4">
      <div className="mb-3 font-mono text-xs font-semibold uppercase tracking-wide text-[#1e4d36]">Equipment</div>
      <h1 className="mb-2 text-[26px] font-bold leading-tight tracking-tight text-[#1c1b18] sm:text-[32px]">
        Current &amp; candidate builds
      </h1>
      <p className="mb-6 text-[13px] text-[rgba(28,27,24,0.5)]">
        Specs and descriptions in this catalog (weight/torque ranges, compression, spin/launch
        tendencies) are general product knowledge, not scraped or verified against manufacturer
        spec sheets — treat them as a reasonable starting point, not exact figures.
      </p>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <BagColumn
          title="Current Bag"
          bag={equipment.current}
          clubs={session.clubs}
          equipmentApi={equipmentApi}
          bagKey="current"
        />
        <BagColumn
          title="Candidate Bag"
          bag={equipment.candidate}
          clubs={session.clubs}
          equipmentApi={equipmentApi}
          bagKey="candidate"
        />
      </div>
    </div>
  );
}
