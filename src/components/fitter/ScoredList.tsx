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
      <div className="space-y-1.5">
        {options.map((o, i) => {
          const isCurrent = o.item.id === currentId;
          const conf = CONFIDENCE[Math.min(i, 2)];
          const spec = specFor?.(o.item, i);
          return (
            <div
              key={o.item.id}
              className="rounded-md border-l-4 bg-white px-3 py-2 text-xs"
              style={{ borderLeftColor: i === 0 ? accentColor : "#e5e2dc" }}
            >
              <div className="mb-1 flex items-center justify-between">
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
              <span className="font-medium text-[#1c1b18]">
                {o.item.brand} {o.item.model}
              </span>
              {spec && (
                <div className="mt-1 flex flex-wrap items-center gap-1.5 font-numeric text-[11px]">
                  {spec.from && (
                    <>
                      <span className="text-[rgba(28,27,24,0.45)]">{spec.from}</span>
                      <span className="text-[rgba(28,27,24,0.3)]">&rarr;</span>
                    </>
                  )}
                  <span className="font-semibold text-[#1c1b18]">{spec.to}</span>
                  {spec.improvement && <span className="ml-1 font-semibold" style={{ color: accentColor }}>{spec.improvement}</span>}
                </div>
              )}
              {o.reasons.length > 0 && (
                <ul className="mt-1 space-y-0.5 text-[rgba(28,27,24,0.55)]">
                  {o.reasons.map((r, ri) => (
                    <li key={ri}>• {r}</li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
