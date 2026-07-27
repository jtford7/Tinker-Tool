import { useEffect, useState } from "react";
import { useSession } from "../hooks/useSession";
import type { useEquipmentSet } from "../hooks/useEquipmentSet";
import { useSavedSessions } from "../hooks/useSavedSessions";
import type { UnitSystem } from "../hooks/useUnits";
import { ClubPicker } from "../components/ClubPicker";
import { ClubEntryPanel } from "../components/ClubEntryPanel";
import { UploadImport } from "../components/UploadImport";
import { TemplateSection } from "../components/TemplateSection";
import { flagOutliers } from "../lib/aggregate";
import {
  byClubOrder,
  categoryOf,
  clubDisplayLabel,
  clubMatchesFocus,
  DEFAULT_CLUB_FOR_FOCUS,
  type ClubType,
  type FittingFocus,
} from "../types/club";
import { CATEGORY_COLOR } from "../lib/categoryColor";
import type { Session } from "../types/shot";
import { EquipmentSelect } from "../components/EquipmentSelect";
import { BALLS, findBall } from "../data/equipment";

interface DataEntryPageProps {
  session: Session;
  sessionApi: ReturnType<typeof useSession>;
  equipmentApi: ReturnType<typeof useEquipmentSet>;
  units: UnitSystem;
  fittingFocus: FittingFocus;
  onRunAnalysis: () => void;
}

export function DataEntryPage({
  session,
  sessionApi,
  equipmentApi,
  units,
  fittingFocus,
  onRunAnalysis,
}: DataEntryPageProps) {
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
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [addingClub, setAddingClub] = useState(false);
  const [showImport, setShowImport] = useState(false);

  // Land on a single club card by default — "Driver" — rather than an empty picker, matching the
  // home page's single-club focus. Only auto-adds once, on first visit to an empty session.
  useEffect(() => {
    if (session.clubs.length === 0) addClub(DEFAULT_CLUB_FOR_FOCUS[fittingFocus]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Scope the visible club tabs to the golfer's chosen fitting focus — a session can carry clubs
  // from an earlier full-bag entry, and those shouldn't keep showing once the golfer narrows to,
  // say, "Irons." Falls back to the full bag if nothing in the session actually matches the focus
  // (e.g. they picked "Wedges" but this session only has irons), so a mismatched focus never hides
  // everything. The "+ Add club" picker below has its own matching scope-with-fallback logic.
  const focusedClubs = session.clubs.filter((c) => clubMatchesFocus(c.club, fittingFocus));
  const scopedClubs = focusedClubs.length > 0 ? focusedClubs : session.clubs;
  // If the golfer explicitly picked an off-focus club through the ClubPicker's "show all" escape
  // hatch, keep it visible/selectable while it's the active one rather than having it vanish the
  // instant it's added because it doesn't match the current focus.
  const selectedOutsideFocus = session.clubs.find(
    (c) => c.id === selectedClubId && !scopedClubs.some((sc) => sc.id === c.id),
  );
  const orderedClubs = (selectedOutsideFocus ? [...scopedClubs, selectedOutsideFocus] : scopedClubs)
    .slice()
    .sort((a, b) => byClubOrder(a.club, b.club));
  const activeEntry =
    orderedClubs.find((c) => c.id === selectedClubId) ?? orderedClubs[0];

  function handleImport(
    imports: { club: ClubType; shots: import("../types/shot").ShotEntry[] }[],
  ) {
    // If the auto-added placeholder club (a single untouched all-zero shot) is about to receive
    // imported shots, drop the placeholder first so it doesn't drag the averages toward zero.
    for (const { club } of imports) {
      const placeholder = session.clubs.find(
        (c) =>
          c.club === club &&
          c.shots.length === 1 &&
          Object.values(c.shots[0].metrics).every((v) => v === 0),
      );
      if (placeholder) removeClub(placeholder.id);
    }
    importShots(imports);
    setShowImport(false);
  }

  return (
    <div className="p-3 sm:p-4">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-2 font-mono text-xs font-semibold uppercase tracking-wide text-[#1e4d36]">
            New session
          </div>
          <h1 className="mb-1.5 text-[26px] font-bold leading-tight tracking-tight text-[#1c1b18] sm:text-[32px]">
            Enter launch monitor data
          </h1>
          <p className="text-sm text-[rgba(28,27,24,0.55)]">
            Averages per club are fine — more shots per club improves
            confidence.
          </p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <TemplateSection
            onImportShots={handleImport}
            equipmentApi={equipmentApi}
            onSaveSession={() => save(session)}
          />
          <button
            type="button"
            onClick={() => setShowImport((v) => !v)}
            className="flex h-8 items-center gap-1.5 rounded border border-[#e5e2dc] px-2.5 text-xs font-medium text-[#1c1b18] hover:bg-[#f1efe9]"
          >
            <span aria-hidden="true">⇧+</span>
            {showImport ? "Hide import" : "Import launch monitor file"}
          </button>
        </div>
      </div>

      {showImport && (
        <UploadImport
          onImport={handleImport}
          onSaveSession={() => save(session)}
        />
      )}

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
          fittingFocus={fittingFocus}
          onAdd={(club) => {
            const newId = addClub(club);
            setSelectedClubId(newId);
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
              <h3 className="mb-2.5 text-[19px] font-semibold tracking-tight text-[#1c1b18]">
                Ball in play
              </h3>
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
                  {selectedBall.description
                    ? ` — ${selectedBall.description}`
                    : ""}
                </p>
              )}
            </div>
          );
        })()}

      {activeEntry &&
        (() => {
          const entry = activeEntry;
          const flagged = { ...entry, shots: flagOutliers(entry.shots) };
          const isIronOrWedge =
            categoryOf(entry.club) === "iron" ||
            categoryOf(entry.club) === "wedge";
          const ironWedgeClubs = session.clubs
            .map((c) => c.club)
            .filter(
              (club) =>
                categoryOf(club) === "iron" || categoryOf(club) === "wedge",
            );
          return (
            <ClubEntryPanel
              key={entry.id}
              entry={flagged}
              units={units}
              build={equipmentApi.equipment.current.builds[entry.club]}
              onChangeBuild={(build) =>
                equipmentApi.updateBuild("current", entry.club, build)
              }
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
              onUpdateShot={(shotId, field, value) =>
                updateShot(entry.id, shotId, field, value)
              }
              onResetOverride={(shotId, field) =>
                resetOverride(entry.id, shotId, field)
              }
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
    </div>
  );
}
