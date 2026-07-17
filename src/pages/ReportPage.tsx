import { useMemo } from "react";
import type { Session } from "../types/shot";
import type { EquipmentSet } from "../types/equipment";
import { analyzeBag } from "../lib/analysis";
import { projectShaftChange } from "../lib/analysis/impact";
import { findShaft } from "../data/equipment";
import { FlagRow } from "../components/FlagBadge";

interface ReportPageProps {
  session: Session;
  equipment: EquipmentSet;
}

export function ReportPage({ session, equipment }: ReportPageProps) {
  const analysis = useMemo(() => analyzeBag(session, equipment), [session, equipment]);

  if (session.clubs.length === 0) {
    return (
      <div className="p-4">
        <p className="text-sm text-zinc-500">
          Add shot data on the Data Entry tab to generate a fitting report.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4">
      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-zinc-400">
          Recommendation Plan
        </h2>
        {analysis.recommendations.length === 0 ? (
          <p className="rounded border border-emerald-800 bg-emerald-950/30 px-3 py-2 text-xs text-emerald-300">
            No material issues flagged — current setup matches your numbers.
          </p>
        ) : (
          <ol className="space-y-1.5">
            {analysis.recommendations.map((r) => (
              <li key={r.priority} className="rounded border border-zinc-800 bg-zinc-900/40 px-3 py-2 text-xs">
                <span className="font-numeric text-zinc-500">{r.priority}.</span>{" "}
                <span className="font-medium text-zinc-100">{r.action}</span>
                <p className="mt-0.5 text-zinc-400">{r.rationale}</p>
              </li>
            ))}
          </ol>
        )}
      </section>

      {analysis.bagLevelFlags.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-zinc-400">
            Bag-Level Gapping
          </h2>
          <div className="space-y-1.5">
            {analysis.bagLevelFlags.map((f, i) => (
              <FlagRow key={i} flag={f} />
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-zinc-400">
          Per-Club Assessment
        </h2>
        <div className="space-y-4">
          {analysis.clubs.map((ca) => {
            const currentBuild = equipment.current.builds[ca.club];
            const candidateBuild = equipment.candidate.builds[ca.club];
            const impact =
              currentBuild?.shaftId && candidateBuild?.shaftId
                ? projectShaftChange(findShaft(currentBuild.shaftId), findShaft(candidateBuild.shaftId))
                : null;

            return (
              <div key={ca.club} className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="font-numeric text-sm font-semibold text-zinc-100">{ca.club}</h3>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                      ca.goodStuff
                        ? "bg-emerald-950/60 text-emerald-300"
                        : "bg-amber-950/60 text-amber-300"
                    }`}
                  >
                    {ca.goodStuff ? "Good stuff" : "Opportunity found"}
                  </span>
                </div>
                <p className="mb-2 text-xs text-zinc-400">{ca.verdict}</p>
                <div className="space-y-1.5">
                  {ca.flags.map((f, i) => (
                    <FlagRow key={i} flag={f} />
                  ))}
                </div>
                {impact && (
                  <div className="mt-2 rounded border border-purple-800 bg-purple-950/30 px-3 py-2 text-xs">
                    <p className="font-medium text-purple-300">Projected impact of candidate shaft</p>
                    <p className="mt-1 text-zinc-300">{impact.description}</p>
                    <p className="mt-1 font-numeric text-zinc-300">
                      Launch {impact.launchDelta} · Spin {impact.spinDelta} · Carry {impact.carryDelta}
                    </p>
                    <p className="mt-1 text-[10px] text-zinc-500">{impact.caveat}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
