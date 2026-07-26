interface GapRow {
  club: string;
  carry: number;
  color: string;
  flagged: boolean;
}

interface BagGappingChartProps {
  rows: GapRow[];
}

/** Horizontal bar-per-club gapping readout, sorted driver-to-wedge — bars flagged orange where
 *  the gap to the next club is under/over the ~10-15yd fitting convention. */
export function BagGappingChart({ rows }: BagGappingChartProps) {
  if (rows.length === 0) {
    return <p className="text-xs text-[rgba(28,27,24,0.5)]">Add shot data for at least two clubs to see gapping.</p>;
  }
  const max = Math.max(...rows.map((r) => r.carry), 1);

  return (
    <div className="flex flex-col gap-2">
      {rows.map((r) => (
        <div key={r.club} className="flex items-center gap-2.5">
          <div className="w-10 shrink-0 font-numeric text-xs font-semibold text-[rgba(28,27,24,0.6)]">{r.club}</div>
          <div className="relative h-4 flex-1 rounded bg-[#f1efe9]">
            <div
              className="absolute inset-y-0 left-0 rounded"
              style={{ width: `${(r.carry / max) * 100}%`, background: r.flagged ? "#e8590c" : r.color }}
            />
          </div>
          <div className="w-14 shrink-0 text-right font-numeric text-xs font-semibold text-[#1c1b18]">
            {Math.round(r.carry)}yds
          </div>
        </div>
      ))}
    </div>
  );
}
