import { useState } from "react";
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
import { categoryOf, clubDisplayLabel } from "../types/club";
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
  submitLabel?: string;
}

type EntryMode = "manual" | "csv";

export function DataEntryPage({ session, sessionApi, equipmentApi, units, onRunAnalysis, submitLabel = "Run analysis →" }: DataEntryPageProps) {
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
  const [justSaved, setJustSaved] = useState(false);
  const [mode, setMode] = useState<EntryMode>("manual");
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);

  function handleSave() {
    save(session);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2500);
  }

  const activeEntry = session.clubs.find((c) => c.id === selectedClubId) ?? session.clubs[0];

  return (
    <div className="p-3 sm:p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <label className="block">
            <span className="mb-1 block text-[10px] uppercase text-[rgba(28,27,24,0.5)]">Session name</span>
            <input
              value={session.name}
              onChange={(e) =>
                sessionApi.setSession((s) => ({ ...s, name: e.target.value }))
              }
              className="rounded border border-[#e5e2dc] bg-white px-2 py-1 text-sm text-[#1c1b18]"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[10px] uppercase text-[rgba(28,27,24,0.5)]">Date</span>
            <input
              type="date"
              value={session.date}
              onChange={(e) =>
                sessionApi.setSession((s) => ({ ...s, date: e.target.value }))
              }
              className="rounded border border-[#e5e2dc] bg-white px-2 py-1 font-numeric text-sm text-[#1c1b18]"
            />
          </label>
          <button
            type="button"
            onClick={handleSave}
            disabled={session.clubs.length === 0}
            title="Save this session so it's tracked in Sessions for trend comparison"
            className="rounded px-3 py-1.5 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-40"
            style={{ background: "var(--cat-driver)" }}
          >
            {justSaved ? "Saved ✓" : "💾 Save session"}
          </button>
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
          <UploadImport onImport={importShots} onSaveSession={handleSave} />
          <TemplateSection onImportShots={importShots} equipmentApi={equipmentApi} onSaveSession={handleSave} />
        </>
      ) : (
        <>
          <ClubPicker existing={session.clubs.map((c) => c.club)} onAdd={addClub} />

          {session.clubs.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-1.5">
              {session.clubs.map((c) => {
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
            </div>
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
                {submitLabel}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

