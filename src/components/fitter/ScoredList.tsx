import type { ScoredOption } from "../../types/fitter";

interface SpecChange {
  from?: string;
  to: string;
  improvement?: string;
}

interface ScoredListProps<T extends { id: string; brand: string; model: string }> {
  title: string;
  options: ScoredOption<T>[];
  accentColor: string;
  currentId?: string;
  specFor?: (item: T, index: number) => SpecChange | undefined;
}

const CONFIDENCE = [
  { label: "HIGH CONFIDENCE", bg: "rgba(30,77,54,0.1)", color: "#1e4d36" },
  { label: "MEDIUM CONFIDENCE", bg: "rgba(184,134,11,0.12)", color: "#8a6508" },
  { label: "LOW CONFIDENCE", bg: "rgba(59,91,125,0.12)", color: "#3b5b7d" },
];

export function ScoredList<T extends { id: string; brand: string; model: string }>({
  title,
  options,
  accentColor,
  currentId,
  specFor,
}: ScoredListProps<T>) {
  if (options.length === 0) {
    return (
      <div>
        <h4 className="mb-1.5 text-xs font-semibold text-[rgba(28,27,24,0.7)]">{title}</h4>
        <p className="text-xs text-[rgba(28,27,24,0.5)]">No matching options in the database for this category.</p>
      </div>
    );
  }

  return (
    <div>
      <h4 className="mb-1.5 text-xs font-semibold text-[rgba(28,27,24,0.7)]">{title}</h4>
      <div className="flex flex-col gap-3">
        {options.map((o, i) => {
          const isCurrent = o.item.id === currentId;
          const conf = CONFIDENCE[Math.min(i, 2)];
          const spec = specFor?.(o.item, i);
          return (
            <div
              key={o.item.id}
              className="rounded-lg border border-[#e5e2dc] bg-white p-3"
              style={{ borderLeftWidth: 4, borderLeftColor: i === 0 ? accentColor : "#e5e2dc" }}
            >
              <div className={`grid grid-cols-1 gap-3 ${spec ? "sm:grid-cols-[1.4fr_1fr_1fr]" : ""}`}>
                <div>
                  <div className="mb-1.5 flex items-center gap-2">
                    <span
                      className="rounded px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wide"
                      style={{ background: conf.bg, color: conf.color }}
                    >
                      {conf.label}
                    </span>
                    {isCurrent && (
                      <span className="rounded border border-[#c9c4ba] px-1.5 py-0.5 text-[9px] uppercase text-[rgba(28,27,24,0.55)]">
                        Currently gaming
                      </span>
                    )}
                  </div>
                  <div className="text-[13px] font-semibold text-[#1c1b18]">
                    {o.item.brand} {o.item.model}
                  </div>
                  {o.reasons.length > 0 && (
                    <ul className="mt-1 space-y-0.5 text-xs text-[rgba(28,27,24,0.55)]">
                      {o.reasons.map((r, ri) => (
                        <li key={ri}>• {r}</li>
                      ))}
                    </ul>
                  )}
                </div>
                {spec && (
                  <>
                    <div>
                      <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.4)]">
                        Spec change
                      </div>
                      <div className="flex items-center gap-2 font-numeric text-[13px]">
                        {spec.from && (
                          <>
                            <span className="text-[rgba(28,27,24,0.45)]">{spec.from}</span>
                            <span className="text-[#1e4d36]">&rarr;</span>
                          </>
                        )}
                        <span className="font-semibold text-[#1c1b18]">{spec.to}</span>
                      </div>
                    </div>
                    <div>
                      <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.4)]">
                        Expected improvement
                      </div>
                      <div className="font-numeric text-[13px] font-semibold" style={{ color: accentColor }}>
                        {spec.improvement ?? "—"}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
