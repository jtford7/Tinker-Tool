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
        <h4 className="mb-1.5 text-xs font-semibold text-zinc-300">{title}</h4>
        <p className="text-xs text-zinc-500">No matching options in the database for this category.</p>
      </div>
    );
  }

  return (
    <div>
      <h4 className="mb-1.5 text-xs font-semibold text-zinc-300">{title}</h4>
      <div className="space-y-1.5">
        {options.map((o, i) => {
          const isCurrent = o.item.id === currentId;
          return (
            <div
              key={o.item.id}
              className="rounded-md border-l-4 bg-zinc-900/60 px-3 py-2 text-xs"
              style={{ borderLeftColor: i === 0 ? accentColor : "#383835" }}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-zinc-100">
                  {i === 0 && (
                    <span
                      className="mr-1.5 rounded px-1 py-0.5 text-[9px] font-semibold uppercase text-zinc-950"
                      style={{ backgroundColor: accentColor }}
                    >
                      Top pick
                    </span>
                  )}
                  {o.item.brand} {o.item.model}
                </span>
                {isCurrent && (
                  <span className="rounded border border-zinc-600 px-1.5 py-0.5 text-[9px] uppercase text-zinc-400">
                    Currently gaming
                  </span>
                )}
              </div>
              {o.reasons.length > 0 && (
                <ul className="mt-1 space-y-0.5 text-zinc-400">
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
