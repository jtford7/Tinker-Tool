import { useMemo, useState } from "react";
import type { ClubType } from "../types/club";
import type { Session } from "../types/shot";
import { useSavedSessions } from "../hooks/useSavedSessions";
import { computeClubStats, flagOutliers } from "../lib/aggregate";
import { LineChart } from "../components/charts/LineChart";

interface SessionsPageProps {
  session: Session;
  onLoad: (session: Session) => void;
  onStartNew: () => void;
}

export function SessionsPage({ session, onLoad, onStartNew }: SessionsPageProps) {
  const { sessions, save, remove } = useSavedSessions();
  const [selectedClub, setSelectedClub] = useState<ClubType | null>(null);

  const clubsAcrossSessions = useMemo(() => {
    const set = new Set<ClubType>();
    for (const s of sessions) for (const c of s.clubs) set.add(c.club);
    return Array.from(set);
  }, [sessions]);

  const activeClub = selectedClub ?? clubsAcrossSessions[0] ?? null;

  const trend = useMemo(() => {
    if (!activeClub) return [];
    return sessions
      .filter((s) => s.clubs.some((c) => c.club === activeClub))
      .map((s) => {
        const entry = s.clubs.find((c) => c.club === activeClub)!;
        const stats = computeClubStats({ ...entry, shots: flagOutliers(entry.shots) });
        return { date: s.date, name: s.name, stats };
      })
      .filter((r) => r.stats)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [sessions, activeClub]);

  return (
    <div className="space-y-6 p-3 sm:p-4">
      <section className="rounded-lg border border-[#e5e2dc] bg-white p-3">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#1c1b18]">Current session</h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => save(session)}
              disabled={session.clubs.length === 0}
              className="rounded px-3 py-1.5 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-40"
              style={{ background: "var(--cat-driver)" }}
            >
              Save "{session.name}"
            </button>
            <button
              type="button"
              onClick={() => {
                if (
                  session.clubs.length === 0 ||
                  confirm(`Start a new session? "${session.name}" has unsaved data that will be lost unless you've already saved it.`)
                ) {
                  onStartNew();
                }
              }}
              className="rounded border border-[#e5e2dc] px-3 py-1.5 text-xs text-[rgba(28,27,24,0.7)] hover:bg-[#f1efe9]"
            >
              Start new session
            </button>
          </div>
        </div>
        <p className="text-xs text-[rgba(28,27,24,0.5)]">
          {session.clubs.length === 0
            ? "Add shot data on the Data Entry tab before saving."
            : `${session.clubs.length} club${session.clubs.length === 1 ? "" : "s"}, ${session.date}.`}
        </p>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.55)]">
          Saved Sessions
        </h2>
        {sessions.length === 0 ? (
          <p className="text-xs text-[rgba(28,27,24,0.5)]">No saved sessions yet.</p>
        ) : (
          <div className="space-y-1.5">
            {sessions
              .slice()
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-md border-l-4 bg-white px-3 py-2 text-xs"
                  style={{ borderLeftColor: "var(--cat-hybrid)" }}
                >
                  <div>
                    <span className="font-medium text-[#1c1b18]">{s.name}</span>
                    <span className="ml-2 font-numeric text-[rgba(28,27,24,0.5)]">{s.date}</span>
                    <span className="ml-2 text-[rgba(28,27,24,0.5)]">
                      {s.clubs.length} club{s.clubs.length === 1 ? "" : "s"}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          session.clubs.length === 0 ||
                          confirm(`Load "${s.name}"? "${session.name}" has unsaved data that will be lost unless you've already saved it.`)
                        ) {
                          onLoad(s);
                        }
                      }}
                      className="rounded border border-[#e5e2dc] px-2 py-1 text-[rgba(28,27,24,0.7)] hover:bg-[#f1efe9]"
                    >
                      Load
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Delete "${s.name}"? This can't be undone.`)) remove(s.id);
                      }}
                      className="rounded border border-red-300 px-2 py-1 text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}
      </section>

      {clubsAcrossSessions.length > 0 && (
        <section>
          <div className="mb-3 flex items-center gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.55)]">Trends</h2>
            <select
              value={activeClub ?? ""}
              onChange={(e) => setSelectedClub(e.target.value as ClubType)}
              className="rounded border border-[#e5e2dc] bg-white px-2 py-1 font-numeric text-xs text-[#1c1b18]"
            >
              {clubsAcrossSessions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          {trend.length < 2 ? (
            <p className="text-xs text-[rgba(28,27,24,0.5)]">
              Save at least 2 sessions with {activeClub} data to see a trend.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="rounded-lg border border-[#e5e2dc] bg-white p-3">
                <h3 className="mb-2 text-xs font-medium text-[rgba(28,27,24,0.7)]">Club Speed</h3>
                <LineChart
                  points={trend
                    .map((t) => ({ label: t.date.slice(5), value: t.stats!.clubSpeed.median }))
                    .filter((p) => Number.isFinite(p.value))}
                  unit=" mph"
                />
              </div>
              <div className="rounded-lg border border-[#e5e2dc] bg-white p-3">
                <h3 className="mb-2 text-xs font-medium text-[rgba(28,27,24,0.7)]">Smash Factor</h3>
                <LineChart
                  points={trend
                    .map((t) => ({ label: t.date.slice(5), value: t.stats!.smashFactor.median }))
                    .filter((p) => Number.isFinite(p.value))}
                  decimals={3}
                />
              </div>
              <div className="rounded-lg border border-[#e5e2dc] bg-white p-3">
                <h3 className="mb-2 text-xs font-medium text-[rgba(28,27,24,0.7)]">Dispersion (curve std dev)</h3>
                <LineChart
                  points={trend
                    .map((t) => ({ label: t.date.slice(5), value: t.stats!.curveDistance.stdDev }))
                    .filter((p) => Number.isFinite(p.value))}
                  unit=" yds"
                />
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
