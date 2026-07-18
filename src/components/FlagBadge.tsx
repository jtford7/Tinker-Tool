import type { Flag } from "../types/analysis";
import { STATUS_COLOR } from "../lib/categoryColor";

const STATUS: Record<Flag["severity"], { color: string; icon: string; label: string }> = {
  green: { color: STATUS_COLOR.good, icon: "✓", label: "Good" },
  yellow: { color: STATUS_COLOR.warning, icon: "!", label: "Watch" },
  red: { color: STATUS_COLOR.critical, icon: "✕", label: "Fix" },
};

export function FlagRow({ flag }: { flag: Flag }) {
  const s = STATUS[flag.severity];
  return (
    <div
      className="rounded-md border-l-4 bg-zinc-900/60 px-3 py-2 text-xs shadow-sm transition-colors hover:bg-zinc-900"
      style={{ borderLeftColor: s.color }}
    >
      <div className="flex items-start gap-2">
        <span
          className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-zinc-950"
          style={{ backgroundColor: s.color }}
          aria-label={s.label}
        >
          {s.icon}
        </span>
        <div>
          <span className="font-semibold text-zinc-100">{flag.metric}</span>
          <p className="mt-0.5 text-zinc-300">{flag.message}</p>
          {flag.math && <p className="mt-1 font-numeric text-[10px] text-zinc-500">{flag.math}</p>}
        </div>
      </div>
    </div>
  );
}
