import type { Flag } from "../types/analysis";

const COLORS: Record<Flag["severity"], string> = {
  green: "border-emerald-700 bg-emerald-950/40 text-emerald-300",
  yellow: "border-amber-700 bg-amber-950/40 text-amber-300",
  red: "border-red-700 bg-red-950/40 text-red-300",
};

const DOT: Record<Flag["severity"], string> = {
  green: "bg-emerald-400",
  yellow: "bg-amber-400",
  red: "bg-red-400",
};

export function FlagRow({ flag }: { flag: Flag }) {
  return (
    <div className={`rounded border px-3 py-2 text-xs ${COLORS[flag.severity]}`}>
      <div className="flex items-start gap-2">
        <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${DOT[flag.severity]}`} />
        <div>
          <span className="font-semibold">{flag.metric}</span>
          <p className="mt-0.5 text-zinc-300">{flag.message}</p>
          {flag.math && <p className="mt-1 font-numeric text-[10px] text-zinc-500">{flag.math}</p>}
        </div>
      </div>
    </div>
  );
}
