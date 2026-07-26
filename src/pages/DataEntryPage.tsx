import { useEffect, useState } from "react";
import { useSession } from "../hooks/useSession";
import type { useEquipmentSet } from "../hooks/useEquipmentSet";
import { useSavedSessions } from "../hooks/useSavedSessions";
import type { UnitSystem } from "../hooks/useUnits";
import { ClubPicker } from "../components/ClubPicker";
import { ClubEntryPanel } from "../components/ClubEntryPanel";
import { UploadImport } from "../components/UploadImport";
import { TemplateSection } from "../components/TemplateSection";
import { SegmentedToggle } from "../components/SegmentedToggle";
import { flagOutliers } from "../lib/aggregate";
import { byClubOrder, categoryOf, clubDisplayLabel, type ClubType } from "../types/club";
import { CATEGORY_COLOR } from "../lib/categoryColor";
import type { Session } from "../types/shot";
import { EquipmentSelect } from "../components/EquipmentSelect";
import { BALLS, findBall } from "../data/equipment";

interface DataEntryPageProps {
  session: Session;
  sessionApi: ReturnType<typeof useSession>;
  equipmentApi: ReturnType<typeof useEquipmentSet>;
  units: UnitSystem;
  onRunAnalysis: () => void;
}

type EntryMode = "manual" | "csv";

export function DataEntryPage({ session, sessionApi, equipmentApi, units, onRunAnalysis }: DataEntryPageProps) {
  const {
    addClub,
    removeClub,
    addShot,
    removeShot,
    updateShot,
    resetOverride,
    toggleExcludeShot,
    importShots,
    addShotsToClub,
    setManualShotCount,
  } = sessionApi;
  const { save } = useSavedSessions();
  const [mode, setMode] = useState<EntryMode>("manual");
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [addingClub, setAddingClub] = useState(false);

  // Land on a single club card by default — "Driver" — rather than an empty picker, matching the
  // home page's single-club focus. Only auto-adds once, on first visit to an empty session.
  useEffect(() => {
    if (session.clubs.length === 0) addClub("Driver" as ClubType);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const orderedClubs = session.clubs.slice().sort((a, b) => byClubOrder(a.club, b.club));
  const activeEntry = orderedClubs.find((c) => c.id === selectedClubId) ?? orderedClubs[0];

  function handleImport(imports: { club: ClubType; shots: import("../types/shot").ShotEntry[] }[]) {
    // If the auto-added placeholder club (a single untouched all-zero shot) is about to receive
    // imported shots, drop the placeholder first so it doesn't drag the averages toward zero.
    for (const { club } of imports) {
      const placeholder = session.clubs.find(
        (c) => c.club === club && c.shots.length === 1 && Object.values(c.shots[0].metrics).every((v) => v === 0),
      );
      if (placeholder) removeClub(placeholder.id);
    }
    importShots(imports);
    setMode("manual");
  }

  return (
    <div className="p-3 sm:p-4">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-2 font-mono text-xs font-semibold uppercase tracking-wide text-[#1e4d36]">New session</div>
          <h1 className="mb-1.5 text-[26px] font-bold leading-tight tracking-tight text-[#1c1b18] sm:text-[32px]">
            Enter launch monitor data
          </h1>
          <p className="text-sm text-[rgba(28,27,24,0.55)]">Averages per club are fine — more shots per club improves confidence.</p>
        </div>
        <SegmentedToggle
          value={mode}
          onChange={setMode}
          options={[
            { value: "manual", label: "Manual entry" },
            { value: "csv", label: "CSV upload" },
          ]}
        />
      </div>

      {mode === "csv" ? (
        <>
          <UploadImport onImport={handleImport} onSaveSession={() => save(session)} />
          <TemplateSection onImportShots={handleImport} equipmentApi={equipmentApi} onSaveSession={() => save(session)} />
        </>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-1.5">
            {orderedClubs.map((c) => {
              const active = activeEntry?.id === c.id;
              const color = CATEGORY_COLOR[categoryOf(c.club)].hex;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedClubId(c.id)}
                  className="rounded-full px-3.5 py-1.5 text-xs font-medium"
                  style={{
                    background: active ? color : "#fff",
                    color: active ? "#fff" : "rgba(28,27,24,0.6)",
                    border: `1px solid ${active ? color : "#e5e2dc"}`,
                  }}
                >
                  {clubDisplayLabel(c.club)}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setAddingClub((v) => !v)}
              className="rounded-full border border-dashed border-[#e5e2dc] px-3.5 py-1.5 text-xs font-medium text-[rgba(28,27,24,0.5)] hover:border-[#c9c4ba]"
            >
              {addingClub ? "Cancel" : "+ Add club"}
            </button>
          </div>

          {addingClub && (
            <ClubPicker
              existing={session.clubs.map((c) => c.club)}
              onAdd={(club) => {
                addClub(club);
                setAddingClub(false);
              }}
            />
          )}

          {session.clubs.length > 0 &&
            (() => {
              const selectedBall = findBall(equipmentApi.equipment.current.ballId);
              const ballOptions = BALLS.map((b) => ({
                id: b.id,
                label: `${b.brand} ${b.model}`,
                description: b.description,
                iconKind: "ball" as const,
                iconColor: "#e6e6e0",
              }));
              return (
                <div className="mb-4 rounded-lg border border-[#e5e2dc] bg-white p-5">
                  <div className="mb-2.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.5)]">
                    Ball in play
                  </div>
                  <div className="max-w-[320px]">
                    <EquipmentSelect
                      options={ballOptions}
                      value={equipmentApi.equipment.current.ballId}
                      onChange={(id) => equipmentApi.setBall("current", id ?? "")}
                      placeholder="Select ball…"
                    />
                  </div>
                  {selectedBall && (
                    <p className="mt-2 text-xs text-[rgba(28,27,24,0.5)]">
                      {selectedBall.brand} {selectedBall.model}
                      {selectedBall.description ? ` — ${selectedBall.description}` : ""}
                    </p>
                  )}
                </div>
              );
            })()}

          {activeEntry &&
            (() => {
              const entry = activeEntry;
              const flagged = { ...entry, shots: flagOutliers(entry.shots) };
              const isIronOrWedge = categoryOf(entry.club) === "iron" || categoryOf(entry.club) === "wedge";
              const ironWedgeClubs = session.clubs
                .map((c) => c.club)
                .filter((club) => categoryOf(club) === "iron" || categoryOf(club) === "wedge");
              return (
                <ClubEntryPanel
                  key={entry.id}
                  entry={flagged}
                  units={units}
                  build={equipmentApi.equipment.current.builds[entry.club]}
                  onChangeBuild={(build) => equipmentApi.updateBuild("current", entry.club, build)}
                  groupLabel="all irons & wedges"
                  onApplyBuildToGroup={
                    isIronOrWedge && ironWedgeClubs.length > 1
                      ? () =>
                          equipmentApi.applyBuildToClubs(
                            "current",
                            ironWedgeClubs,
                            equipmentApi.equipment.current.builds[entry.club] ?? {},
                          )
                      : undefined
                  }
                  onAddShot={() => addShot(entry.id)}
                  onRemoveShot={(shotId) => removeShot(entry.id, shotId)}
                  onRemoveClub={() => removeClub(entry.id)}
                  onUpdateShot={(shotId, field, value) => updateShot(entry.id, shotId, field, value)}
                  onResetOverride={(shotId, field) => resetOverride(entry.id, shotId, field)}
                  onToggleExclude={(shotId) => toggleExcludeShot(entry.id, shotId)}
                  onPasteShots={(shots) => addShotsToClub(entry.id, shots)}
                  onChangeShotCount={(n) => setManualShotCount(entry.id, n)}
                />
              );
            })()}

          {session.clubs.length > 0 && (
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={onRunAnalysis}
                className="rounded px-5 py-2.5 text-sm font-semibold text-white"
                style={{ background: "var(--cat-driver)" }}
              >
                Run analysis →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
