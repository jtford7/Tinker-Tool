import { useEffect, useMemo, useState } from "react";
import type { ClubType } from "../types/club";
import { byClubOrder, categoryOf } from "../types/club";
import type { Session } from "../types/shot";
import type { UnitSystem } from "../hooks/useUnits";
import type { useSavedSessions } from "../hooks/useSavedSessions";
import { computeClubStats, flagOutliers } from "../lib/aggregate";
import { analyzeBag } from "../lib/analysis";
import { formatDistance, distanceUnitLabel } from "../lib/units";
import { LineChart } from "../components/charts/LineChart";

const EMPTY_EQUIPMENT = { current: { builds: {} }, candidate: { builds: {} } };

/** "Driver" if every club in the session is the same category, else "Full bag" — a rough label
 *  for what a session was about, since sessions don't record an explicit focus. */
function sessionFocus(s: Session): string {
  const categories = new Set(s.clubs.map((c) => categoryOf(c.club)));
  if (categories.size === 0) return "—";
  if (categories.size > 1) return "Full bag";
  const [only] = categories;
  return only === "driver" ? "Driver" : only.charAt(0).toUpperCase() + only.slice(1) + "s";
}

/** Verdict computed against an empty equipment set (saved sessions don't snapshot equipment) — so
 *  only swing-data-driven flags (launch/spin window, smash factor) inform it, not shaft-weight
 *  mismatches that need a build to compare against. */
function sessionVerdict(s: Session): string {
  const analysis = analyzeBag(s, EMPTY_EQUIPMENT);
  return analysis.recommendations[0]?.action ?? "Setup checks out";
}

function sessionAvgCarry(s: Session): number | undefined {
  const carries = s.clubs
    .map((c) => computeClubStats({ ...c, shots: flagOutliers(c.shots) }))
    .filter((st): st is NonNullable<typeof st> => !!st && st.carryDistance.n > 0)
    .map((st) => st.carryDistance.median);
  if (carries.length === 0) return undefined;
  return carries.reduce((a, b) => a + b, 0) / carries.length;
}

function sessionDispersion(s: Session): number | undefined {
  const devs = s.clubs
    .map((c) => computeClubStats({ ...c, shots: flagOutliers(c.shots) }))
    .filter((st): st is NonNullable<typeof st> => !!st && st.curveDistance.n > 0)
    .map((st) => st.curveDistance.stdDev);
  if (devs.length === 0) return undefined;
  return devs.reduce((a, b) => a + b, 0) / devs.length;
}

interface SessionsPageProps {
  session: Session;
  onLoad: (session: Session) => void;
  onStartNew: () => void;
  units: UnitSystem;
  savedSessionsApi: ReturnType<typeof useSavedSessions>;
}

export function SessionsPage({ session, onLoad, onStartNew, units, savedSessionsApi }: SessionsPageProps) {
  const { sessions, save, remove, loading } = savedSessionsApi;
  const [selectedClub, setSelectedClub] = useState<ClubType | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  // Without visible feedback, a successful save looked identical to a no-op click, which is
  // exactly what read as "the save button doesn't work" — and a save that silently failed (e.g.
  // localStorage quota/private-browsing) looked identical to a successful one. justSaved only
  // flips true when save() actually confirms the write landed; saveFailed surfaces the other case
  // instead of pretending it worked. Both reset whenever the session changes so neither lingers
  // stale over new data.
  const [justSaved, setJustSaved] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  useEffect(() => {
    setJustSaved(false);
    setSaveFailed(false);
  }, [session.id, session.clubs.length]);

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
    return Array.from(set).sort(byClubOrder);
  }, [sessions]);

  const activeClub = selectedClub ?? clubsAcrossSessions[0] ?? null;

  const compareStats = useMemo(() => {
    if (compareIds.length !== 2) return null;
    const [sa, sb] = compareIds.map((id) => sessions.find((s) => s.id === id));
    if (!sa || !sb) return null;
    return { sa, sb };
  }, [compareIds, sessions]);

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
      <div>
        <div className="mb-3 font-mono text-xs font-semibold uppercase tracking-wide text-[#1e4d36]">Session history</div>
        <h1 className="mb-2 text-[26px] font-bold leading-tight tracking-tight text-[#1c1b18] sm:text-[32px]">
          Compare fitting sessions
        </h1>
        <p className="text-sm text-[rgba(28,27,24,0.55)]">Select two sessions to compare.</p>
      </div>

      <section className="rounded-lg border border-[#e5e2dc] bg-white p-3">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#1c1b18]">Current session</h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={async () => {
                const ok = await save(session);
                setJustSaved(ok);
                setSaveFailed(!ok);
              }}
              disabled={session.clubs.length === 0}
              className="rounded px-3 py-1.5 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-40"
              style={{ background: "var(--cat-driver)" }}
            >
              {justSaved ? "Saved ✓" : `Save "${session.name}"`}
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
            ? "Add shot data on the Data tab before saving."
            : `${session.clubs.length} club${session.clubs.length === 1 ? "" : "s"}, ${session.date}.`}
        </p>
        {saveFailed && (
          <p className="mt-1 text-xs text-red-700">
            Couldn't save — your browser's local storage may be full or blocked (private browsing
            mode blocks this in some browsers).
          </p>
        )}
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
        {loading ? (
          <p className="text-xs text-[rgba(28,27,24,0.5)]">Loading saved sessions…</p>
        ) : sessions.length === 0 ? (
          <p className="text-xs text-[rgba(28,27,24,0.5)]">No saved sessions yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#e5e2dc] bg-white">
            <table className="w-full min-w-[640px] border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#e5e2dc] text-left font-mono text-[10px] uppercase tracking-wide text-[rgba(28,27,24,0.4)]">
                  <th className="w-8 px-3 py-2"></th>
                  <th className="px-2 py-2 font-normal">Date</th>
                  <th className="px-2 py-2 font-normal">Focus</th>
                  <th className="px-2 py-2 font-normal">Verdict</th>
                  <th className="px-2 py-2 text-right font-normal">Avg Carry</th>
                  <th className="px-3 py-2 text-right font-normal">Dispersion</th>
                </tr>
              </thead>
              <tbody>
                {sessions
                  .slice()
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((s) => {
                    const checked = compareIds.includes(s.id);
                    const avgCarry = sessionAvgCarry(s);
                    const dispersion = sessionDispersion(s);
                    return (
                      <tr
                        key={s.id}
                        onClick={() => toggleCompare(s.id)}
                        className="cursor-pointer border-b border-[#e5e2dc] last:border-b-0 hover:bg-[#faf9f6]"
                        style={{ background: checked ? "rgba(30,77,54,0.05)" : undefined }}
                      >
                        <td className="px-3 py-2.5">
                          <span
                            aria-hidden="true"
                            className="block h-4 w-4 shrink-0 rounded border"
                            style={{
                              borderColor: checked ? "#1e4d36" : "#e5e2dc",
                              background: checked ? "#1e4d36" : "transparent",
                            }}
                          />
                        </td>
                        <td className="px-2 py-2.5 font-numeric text-[rgba(28,27,24,0.7)]">{s.date}</td>
                        <td className="px-2 py-2.5 font-semibold text-[#1c1b18]">{sessionFocus(s)}</td>
                        <td className="px-2 py-2.5 text-[rgba(28,27,24,0.6)]">{sessionVerdict(s)}</td>
                        <td className="px-2 py-2.5 text-right font-numeric font-semibold text-[#1c1b18]">
                          {avgCarry !== undefined ? `${formatDistance(avgCarry, units, 0)} ${distanceUnitLabel(units)}` : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-right font-numeric font-semibold text-[#1c1b18]">
                          {dispersion !== undefined ? `${formatDistance(dispersion, units, 1)} ${distanceUnitLabel(units)}` : "—"}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (
                                session.clubs.length === 0 ||
                                confirm(`Load "${s.name}"? "${session.name}" has unsaved data that will be lost unless you've already saved it.`)
                              ) {
                                onLoad(s);
                              }
                            }}
                            className="mr-2 rounded border border-[#e5e2dc] px-2 py-1 text-[rgba(28,27,24,0.7)] hover:bg-[#f1efe9]"
                          >
                            Load
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (confirm(`Delete "${s.name}"? This can't be undone.`)) remove(s.id);
                            }}
                            className="rounded border border-red-300 px-2 py-1 text-red-600 hover:bg-red-50"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {compareStats &&
        (() => {
          const { sa, sb } = compareStats;
          const carryA = sessionAvgCarry(sa);
          const carryB = sessionAvgCarry(sb);
          const dispA = sessionDispersion(sa);
          const dispB = sessionDispersion(sb);
          const deltaCarry = carryA !== undefined && carryB !== undefined ? carryB - carryA : undefined;
          const deltaDisp = dispA !== undefined && dispB !== undefined ? dispB - dispA : undefined;
          return (
            <section className="rounded-lg border border-[#e5e2dc] bg-white p-7">
              <h2 className="mb-5 text-sm font-semibold text-[#1c1b18]">Comparison</h2>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                <div>
                  <div className="mb-2 font-mono text-[11px] font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.45)]">
                    Session
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-numeric text-lg text-[rgba(28,27,24,0.4)]">{sa.date}</span>
                    <span className="text-[rgba(28,27,24,0.3)]">&rarr;</span>
                    <span className="font-numeric text-lg font-semibold text-[#1c1b18]">{sb.date}</span>
                  </div>
                </div>
                <div>
                  <div className="mb-2 font-mono text-[11px] font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.45)]">
                    Avg carry
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-numeric text-lg text-[rgba(28,27,24,0.4)]">
                      {carryA !== undefined ? Math.round(carryA) : "—"}
                    </span>
                    <span className="text-[rgba(28,27,24,0.3)]">&rarr;</span>
                    <span className="font-numeric text-lg font-semibold text-[#1c1b18]">
                      {carryB !== undefined ? Math.round(carryB) : "—"}
                    </span>
                    {deltaCarry !== undefined && (
                      <span className="font-numeric text-xs font-semibold" style={{ color: deltaCarry >= 0 ? "#1e4d36" : "#e8590c" }}>
                        {deltaCarry >= 0 ? "+" : ""}
                        {Math.round(deltaCarry)} yds
                      </span>
                    )}
                  </div>
                </div>
                <div>
                  <div className="mb-2 font-mono text-[11px] font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.45)]">
                    Dispersion
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-numeric text-lg text-[rgba(28,27,24,0.4)]">
                      {dispA !== undefined ? dispA.toFixed(1) : "—"}
                    </span>
                    <span className="text-[rgba(28,27,24,0.3)]">&rarr;</span>
                    <span className="font-numeric text-lg font-semibold text-[#1c1b18]">
                      {dispB !== undefined ? dispB.toFixed(1) : "—"}
                    </span>
                    {deltaDisp !== undefined && (
                      <span className="font-numeric text-xs font-semibold" style={{ color: deltaDisp <= 0 ? "#1e4d36" : "#e8590c" }}>
                        {deltaDisp >= 0 ? "+" : ""}
                        {deltaDisp.toFixed(1)} yds
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </section>
          );
        })()}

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
