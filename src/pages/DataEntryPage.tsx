import { useSession } from "../hooks/useSession";
import { ClubPicker } from "../components/ClubPicker";
import { ClubEntryPanel } from "../components/ClubEntryPanel";
import { UploadImport } from "../components/UploadImport";
import { flagOutliers } from "../lib/aggregate";
import type { Session } from "../types/shot";

interface DataEntryPageProps {
  session: Session;
  sessionApi: ReturnType<typeof useSession>;
}

export function DataEntryPage({ session, sessionApi }: DataEntryPageProps) {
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

  return (
    <div className="p-3 sm:p-4">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input
          value={session.name}
          onChange={(e) =>
            sessionApi.setSession((s) => ({ ...s, name: e.target.value }))
          }
          className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-sm text-zinc-100"
        />
        <input
          type="date"
          value={session.date}
          onChange={(e) =>
            sessionApi.setSession((s) => ({ ...s, date: e.target.value }))
          }
          className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 font-numeric text-sm text-zinc-100"
        />
      </div>

      <UploadImport onImport={importShots} />

      <ClubPicker existing={session.clubs.map((c) => c.club)} onAdd={addClub} />

      {session.clubs.length === 0 && (
        <p className="text-sm text-zinc-500">
          Add a club above to start entering shot data.
        </p>
      )}

      {session.clubs.map((entry) => {
        const flagged = { ...entry, shots: flagOutliers(entry.shots) };
        return (
          <ClubEntryPanel
            key={entry.id}
            entry={flagged}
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
