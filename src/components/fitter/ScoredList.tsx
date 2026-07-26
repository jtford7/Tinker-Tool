import type { ScoredOption } from "../../types/fitter";

interface ScoredListProps<T extends { id: string; brand: string; model: string }> {
  title: string;
  options: ScoredOption<T>[];
  accentColor: string;
  currentId?: string;
}

export function ScoredList<T extends { id: string; brand: string; model: string }>({
  title,
  options,
  accentColor,
  currentId,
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
          return (
            <div
              key={o.item.id}
              className="rounded-md border-l-4 bg-white px-3 py-2 text-xs"
              style={{ borderLeftColor: i === 0 ? accentColor : "#e5e2dc" }}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-[#1c1b18]">
                  {i === 0 && (
                    <span
                      className="mr-1.5 rounded px-1 py-0.5 text-[9px] font-semibold uppercase text-white"
                      style={{ backgroundColor: accentColor }}
                    >
                      Top pick
                    </span>
                  )}
                  {o.item.brand} {o.item.model}
                </span>
                {isCurrent && (
                  <span className="rounded border border-[#c9c4ba] px-1.5 py-0.5 text-[9px] uppercase text-[rgba(28,27,24,0.55)]">
                    Currently gaming
                  </span>
                )}
              </div>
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
