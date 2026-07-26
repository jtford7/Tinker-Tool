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
  const [compareIds, setCompareIds] = useState<string[]>([]);

  function toggleCompare(id: string) {
    setCompareIds((prev) => {
      let next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      if (next.length > 2) next = next.slice(1);
      return next;
    });
  }

  const clubsAcrossSessions = useMemo(() => {
    const set = new Set<ClubType>();
    for (const s of sessions) for (const c of s.clubs) set.add(c.club);
    return Array.from(set);
  }, [sessions]);

  const activeClub = selectedClub ?? clubsAcrossSessions[0] ?? null;

  const compareStats = useMemo(() => {
    if (compareIds.length !== 2 || !activeClub) return null;
    const [sa, sb] = compareIds.map((id) => sessions.find((s) => s.id === id));
    if (!sa || !sb) return null;
    const ea = sa.clubs.find((c) => c.club === activeClub);
    const eb = sb.clubs.find((c) => c.club === activeClub);
    if (!ea || !eb) return null;
    const statsA = computeClubStats({ ...ea, shots: flagOutliers(ea.shots) });
    const statsB = computeClubStats({ ...eb, shots: flagOutliers(eb.shots) });
    if (!statsA || !statsB) return null;
    return { sa, sb, statsA, statsB };
  }, [compareIds, sessions, activeClub]);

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
            ? "Add shot data on the Data Input tab before saving."
            : `${session.clubs.length} club${session.clubs.length === 1 ? "" : "s"}, ${session.date}.`}
        </p>
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.55)]">
            Saved Sessions
          </h2>
          {sessions.length > 0 && (
            <span className="text-[10px] uppercase tracking-wide text-[rgba(28,27,24,0.4)]">
              Select two to compare
            </span>
          )}
        </div>
        {sessions.length === 0 ? (
          <p className="text-xs text-[rgba(28,27,24,0.5)]">No saved sessions yet.</p>
        ) : (
          <div className="space-y-1.5">
            {sessions
              .slice()
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((s) => {
                const checked = compareIds.includes(s.id);
                return (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-md border-l-4 bg-white px-3 py-2 text-xs"
                  style={{ borderLeftColor: "var(--cat-hybrid)" }}
                >
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => toggleCompare(s.id)}
                      aria-label="Select for comparison"
                      className="h-4 w-4 shrink-0 rounded border"
                      style={{
                        borderColor: checked ? "#1e4d36" : "#e5e2dc",
                        background: checked ? "#1e4d36" : "transparent",
                      }}
                    />
                    <div>
                      <span className="font-medium text-[#1c1b18]">{s.name}</span>
                      <span className="ml-2 font-numeric text-[rgba(28,27,24,0.5)]">{s.date}</span>
                      <span className="ml-2 text-[rgba(28,27,24,0.5)]">
                        {s.clubs.length} club{s.clubs.length === 1 ? "" : "s"}
                      </span>
                    </div>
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
                );
              })}
          </div>
        )}
      </section>

      {compareStats && (
        <section className="rounded-lg border border-[#e5e2dc] bg-white p-3">
          <h2 className="mb-3 text-sm font-semibold text-[#1c1b18]">
            Comparison &mdash; {activeClub}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              { label: "Club speed", key: "clubSpeed" as const, unit: "mph", decimals: 0, lowerIsBetter: false },
              { label: "Smash factor", key: "smashFactor" as const, unit: "", decimals: 3, lowerIsBetter: false },
              { label: "Dispersion (std dev)", key: "curveDistance" as const, unit: "yds", decimals: 1, lowerIsBetter: true, useStdDev: true },
            ].map((m) => {
              const va = m.useStdDev ? compareStats.statsA[m.key].stdDev : compareStats.statsA[m.key].median;
              const vb = m.useStdDev ? compareStats.statsB[m.key].stdDev : compareStats.statsB[m.key].median;
              const delta = vb - va;
              const better = m.lowerIsBetter ? delta <= 0 : delta >= 0;
              return (
                <div key={m.label}>
                  <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.45)]">
                    {m.label}
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-numeric text-lg text-[rgba(28,27,24,0.4)]">
                      {Number.isFinite(va) ? va.toFixed(m.decimals) : "—"}
                    </span>
                    <span className="text-[rgba(28,27,24,0.3)]">&rarr;</span>
                    <span className="font-numeric text-lg font-semibold text-[#1c1b18]">
                      {Number.isFinite(vb) ? vb.toFixed(m.decimals) : "—"}
                    </span>
                    {Number.isFinite(delta) && (
                      <span
                        className="font-numeric text-xs font-semibold"
                        style={{ color: better ? "#1e4d36" : "#e8590c" }}
                      >
                        {delta >= 0 ? "+" : ""}
                        {delta.toFixed(m.decimals)} {m.unit}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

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
