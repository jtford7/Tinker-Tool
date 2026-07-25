import { useState } from "react";
import { useSession } from "../hooks/useSession";
import type { useEquipmentSet } from "../hooks/useEquipmentSet";
import { useSavedSessions } from "../hooks/useSavedSessions";
import { ClubPicker } from "../components/ClubPicker";
import { ClubEntryPanel } from "../components/ClubEntryPanel";
import { UploadImport } from "../components/UploadImport";
import { TemplateSection } from "../components/TemplateSection";
import { flagOutliers } from "../lib/aggregate";
import { categoryOf } from "../types/club";
import type { Session } from "../types/shot";

interface DataEntryPageProps {
  session: Session;
  sessionApi: ReturnType<typeof useSession>;
  equipmentApi: ReturnType<typeof useEquipmentSet>;
}

export function DataEntryPage({ session, sessionApi, equipmentApi }: DataEntryPageProps) {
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
  } = sessionApi;
  const { save } = useSavedSessions();
  const [justSaved, setJustSaved] = useState(false);

  function handleSave() {
    save(session);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2500);
  }

  return (
    <div className="p-3 sm:p-4">
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="block">
          <span className="mb-1 block text-[10px] uppercase text-zinc-500">Session name</span>
          <input
            value={session.name}
            onChange={(e) =>
              sessionApi.setSession((s) => ({ ...s, name: e.target.value }))
            }
            className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-sm text-zinc-100"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[10px] uppercase text-zinc-500">Date</span>
          <input
            type="date"
            value={session.date}
            onChange={(e) =>
              sessionApi.setSession((s) => ({ ...s, date: e.target.value }))
            }
            className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 font-numeric text-sm text-zinc-100"
          />
        </label>
        <button
          type="button"
          onClick={handleSave}
          disabled={session.clubs.length === 0}
          title="Save this session so it's tracked in Sessions for trend comparison"
          className="rounded px-3 py-1.5 text-xs font-medium text-white shadow-sm disabled:cursor-not-allowed disabled:opacity-40"
          style={{ background: "linear-gradient(135deg, var(--cat-driver), var(--cat-wood))" }}
        >
          {justSaved ? "Saved ✓" : "💾 Save session"}
        </button>
      </div>

      <UploadImport onImport={importShots} onSaveSession={handleSave} />
      <TemplateSection onImportShots={importShots} equipmentApi={equipmentApi} onSaveSession={handleSave} />

      {session.clubs.length === 0 && <GettingStarted />}

      <ClubPicker existing={session.clubs.map((c) => c.club)} onAdd={addClub} />

      {session.clubs.map((entry) => {
        const flagged = { ...entry, shots: flagOutliers(entry.shots) };
        const isIronOrWedge = categoryOf(entry.club) === "iron" || categoryOf(entry.club) === "wedge";
        const ironWedgeClubs = session.clubs
          .map((c) => c.club)
          .filter((club) => categoryOf(club) === "iron" || categoryOf(club) === "wedge");
        return (
          <ClubEntryPanel
            key={entry.id}
            entry={flagged}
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
          />
        );
      })}
    </div>
  );
}

const STEPS = [
  {
    color: "var(--cat-driver)",
    title: "Get shot data in",
    body: "Drop a TrackMan/Foresight file above, paste a block from a spreadsheet into any club's table, or just add a club below and type numbers in by hand.",
  },
  {
    color: "var(--cat-wood)",
    title: "Set equipment",
    body: "On the Equipment tab, tell it what you're currently gaming — and optionally a candidate build you're considering — from the seeded 2017–2025 database.",
  },
  {
    color: "var(--cat-iron)",
    title: "Get recommendations",
    body: "The Report tab flags what's off in your current setup with the math shown. The Fitter tab goes further — it recommends specific shafts/heads/balls, even for a club with no data yet.",
  },
];

function GettingStarted() {
  return (
    <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
      {STEPS.map((step, i) => (
        <div key={step.title} className="rounded-lg border-l-4 bg-zinc-900/40 p-3" style={{ borderLeftColor: step.color }}>
          <div className="mb-1 flex items-center gap-2">
            <span
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-zinc-950"
              style={{ backgroundColor: step.color }}
            >
              {i + 1}
            </span>
            <h3 className="text-xs font-semibold text-zinc-100">{step.title}</h3>
          </div>
          <p className="text-xs text-zinc-400">{step.body}</p>
        </div>
      ))}
    </div>
  );
}
