import type { TopChange } from "../../lib/fitter/topChanges";

const CONFIDENCE_STYLE: Record<TopChange["confidence"], { label: string; bg: string; color: string }> = {
  high: { label: "HIGH CONFIDENCE", bg: "rgba(30,77,54,0.1)", color: "#1e4d36" },
  medium: { label: "MEDIUM CONFIDENCE", bg: "rgba(184,134,11,0.12)", color: "#B8860B" },
  low: { label: "LOW CONFIDENCE", bg: "rgba(59,91,125,0.12)", color: "#3b5b7d" },
};

interface TopChangesListProps {
  changes: TopChange[];
}

/** The "three changes, ranked by confidence" summary — a plain-language distillation of the
 *  Fitter's math, sitting above the specific shaft/head/ball catalog picks. */
export function TopChangesList({ changes }: TopChangesListProps) {
  if (changes.length === 0) {
    return (
      <p className="text-xs text-[rgba(28,27,24,0.5)]">
        No clear changes to flag yet — add shot data or answer the questionnaire above for a read.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {changes.map((c, i) => {
        const conf = CONFIDENCE_STYLE[c.confidence];
        return (
          <div key={i} className="rounded-lg border border-[#e5e2dc] bg-white p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1.4fr_1fr_1fr]">
              <div>
                <span
                  className="mb-1.5 inline-block rounded px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wide"
                  style={{ background: conf.bg, color: conf.color }}
                >
                  {conf.label}
                </span>
                <div className="text-[15px] font-semibold text-[#1c1b18]">{c.title}</div>
                <p className="mt-1 text-xs text-[rgba(28,27,24,0.6)]">{c.description}</p>
              </div>
              <div>
                <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.4)]">
                  Spec change
                </div>
                <div className="flex items-center gap-2 font-numeric text-[13px]">
                  {c.specFrom && (
                    <>
                      <span className="text-[rgba(28,27,24,0.45)]">{c.specFrom}</span>
                      <span className="text-[#1e4d36]">&rarr;</span>
                    </>
                  )}
                  <span className="font-semibold text-[#1c1b18]">{c.specTo}</span>
                </div>
              </div>
              <div>
                <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.4)]">
                  Expected improvement
                </div>
                <div className="font-numeric text-[13px] font-semibold text-[#1e4d36]">{c.improvement ?? "—"}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
