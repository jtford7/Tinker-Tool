import type { TopChange } from "../../lib/fitter/topChanges";

const CONFIDENCE_STYLE: Record<TopChange["confidence"], { label: string; bg: string; color: string }> = {
  high: { label: "HIGH CONFIDENCE", bg: "rgba(30,77,54,0.1)", color: "#1e4d36" },
  medium: { label: "MEDIUM CONFIDENCE", bg: "rgba(184,134,11,0.12)", color: "#B8860B" },
  low: { label: "LOW CONFIDENCE", bg: "rgba(59,91,125,0.12)", color: "#3b5b7d" },
};

const VALUE_TIER_STYLE: Record<NonNullable<TopChange["valueTier"]>, { bg: string; border: string; color: string }> = {
  strong: { bg: "rgba(30,77,54,0.06)", border: "rgba(30,77,54,0.3)", color: "#1e4d36" },
  "worth-it": { bg: "rgba(30,77,54,0.06)", border: "rgba(30,77,54,0.3)", color: "#1e4d36" },
  marginal: { bg: "rgba(184,134,11,0.08)", border: "rgba(184,134,11,0.35)", color: "#8a6508" },
  questionable: { bg: "rgba(232,89,12,0.08)", border: "rgba(232,89,12,0.35)", color: "#c2410c" },
};

/** Distinct from CONFIDENCE_STYLE's green/amber/blue — a muted purple keeps "this looks like
 *  swing, not gear" visually separate from every equipment-confidence badge so it doesn't read as
 *  just another confidence level. */
const SWING_NOTE_STYLE = { label: "LIKELY SWING, NOT GEAR", bg: "rgba(107,70,140,0.1)", color: "#6b468c" };

interface TopChangesListProps {
  changes: TopChange[];
  /** The golfer's optional budget from the "Start Tinkering" intake — undefined means no limit was
   *  given, in which case no budget badge shows at all rather than a misleading "within $undefined". */
  budgetUSD?: number;
}

/** The "three changes, ranked by confidence" summary — a plain-language distillation of the
 *  Fitter's math, sitting above the specific shaft/head/ball catalog picks. */
export function TopChangesList({ changes, budgetUSD }: TopChangesListProps) {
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
          <div key={i} className="rounded-lg border border-[#e5e2dc] bg-white p-7">
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-[1.4fr_1fr_1fr]">
              <div>
                <div className="mb-2.5 flex flex-wrap gap-1.5">
                  <span
                    className="inline-block rounded px-[9px] py-1 font-mono text-[10.5px] font-bold tracking-wide"
                    style={{ background: conf.bg, color: conf.color }}
                  >
                    {conf.label}
                  </span>
                  {c.attribution === "swing" && (
                    <span
                      className="inline-block rounded px-[9px] py-1 font-mono text-[10.5px] font-bold tracking-wide"
                      style={{ background: SWING_NOTE_STYLE.bg, color: SWING_NOTE_STYLE.color }}
                    >
                      {SWING_NOTE_STYLE.label}
                    </span>
                  )}
                </div>
                <div className="mb-1 text-[19px] font-semibold tracking-tight text-[#1c1b18]">{c.title}</div>
                <p className="mt-2.5 text-sm leading-relaxed text-[rgba(28,27,24,0.62)]">{c.description}</p>
              </div>
              <div>
                <div className="mb-2.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.4)]">
                  Spec change
                </div>
                <div className="flex items-center gap-2.5 font-numeric text-[15px] font-semibold">
                  {c.specFrom && (
                    <>
                      <span className="text-[rgba(28,27,24,0.45)]">{c.specFrom}</span>
                      <span className="font-normal text-[#1e4d36]">&rarr;</span>
                    </>
                  )}
                  <span className="text-[#1c1b18]">{c.specTo}</span>
                </div>
              </div>
              <div>
                <div className="mb-2.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.4)]">
                  Expected improvement
                </div>
                <div className="font-numeric text-[15px] font-semibold text-[#1e4d36]">{c.improvement ?? "—"}</div>
                {c.costUSD !== undefined && (
                  <div className="mt-1 font-numeric text-[12px] text-[rgba(28,27,24,0.5)]">
                    {c.productOptions && c.productOptions.length > 1 ? "Starting at " : "Est. cost "}
                    {c.costUSD <= 0
                      ? "—"
                      : `~$${Math.round(c.costUSD)}${c.costIncludesInstall ? " (+install)" : ""}`}
                  </div>
                )}
                {budgetUSD !== undefined && c.costUSD !== undefined && c.costUSD > 0 && (
                  <div
                    className="mt-1 font-mono text-[10px] font-semibold uppercase tracking-wide"
                    style={{ color: c.costUSD > budgetUSD ? "#c2410c" : "#1e4d36" }}
                  >
                    {c.costUSD > budgetUSD ? `Over your $${budgetUSD} budget` : "Within your budget"}
                  </div>
                )}
              </div>
            </div>
            {c.productOptions && c.productOptions.length > 0 && (
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {c.productOptions.map((opt, oi) => (
                  <div key={oi} className="rounded-md border border-[#e5e2dc] bg-[rgba(250,249,246,0.6)] p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-mono text-[12px] font-semibold text-[#1e4d36]">{opt.label}</div>
                      <span
                        className="inline-block shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wide"
                        title={
                          opt.dataConfidence === "sourced"
                            ? "Backed by published or measured spin/launch data"
                            : "Estimated from brand/model reputation, not a cited measurement"
                        }
                        style={
                          opt.dataConfidence === "sourced"
                            ? { background: "rgba(30,77,54,0.1)", color: "#1e4d36" }
                            : { background: "rgba(28,27,24,0.08)", color: "rgba(28,27,24,0.5)" }
                        }
                      >
                        {opt.dataConfidence === "sourced" ? "Sourced" : "Estimated"}
                      </span>
                    </div>
                    {opt.rationale && (
                      <p className="mt-1.5 text-xs italic leading-relaxed text-[rgba(28,27,24,0.55)]">{opt.rationale}</p>
                    )}
                    <div className="mt-2 font-numeric text-[13px] font-semibold text-[#1c1b18]">
                      ~${Math.round(opt.costUSD)}
                      {opt.costIncludesInstall && <span className="ml-1 font-normal text-[rgba(28,27,24,0.5)]">(+install)</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {c.valueTier && c.valueVerdict && c.valueRationale && (
              <div
                className="mt-5 rounded-md border px-3.5 py-2.5"
                style={{ background: VALUE_TIER_STYLE[c.valueTier].bg, borderColor: VALUE_TIER_STYLE[c.valueTier].border }}
              >
                <span
                  className="font-mono text-[10.5px] font-bold uppercase tracking-wide"
                  style={{ color: VALUE_TIER_STYLE[c.valueTier].color }}
                >
                  {c.valueVerdict}
                </span>
                <p className="mt-1 text-xs leading-relaxed text-[rgba(28,27,24,0.65)]">{c.valueRationale}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
