interface CarryHistogramProps {
  values: number[];
  color: string;
  width?: number;
  height?: number;
  bins?: number;
}

/** Carry-distance histogram with a dashed mean line — one axis of the dashboard's evidence grid. */
export function CarryHistogram({ values, color, width = 320, height = 240, bins = 5 }: CarryHistogramProps) {
  const clean = values.filter((v) => Number.isFinite(v));
  if (clean.length === 0) {
    return <p className="text-xs text-[rgba(28,27,24,0.5)]">No carry data available for this club.</p>;
  }

  const padding = { top: 12, right: 12, bottom: 24, left: 12 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  const min = Math.min(...clean);
  const max = Math.max(...clean);
  const span = Math.max(max - min, 5);
  const binSize = span / bins;
  const counts = new Array(bins).fill(0);
  clean.forEach((v) => {
    let idx = Math.floor((v - min) / binSize);
    if (idx >= bins) idx = bins - 1;
    if (idx < 0) idx = 0;
    counts[idx]++;
  });
  const maxCount = Math.max(...counts, 1);
  const barW = innerW / bins - 8;
  const mean = clean.reduce((a, b) => a + b, 0) / clean.length;
  const meanX = ((mean - min) / span) * innerW;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" style={{ maxWidth: width, height: "auto" }} role="img" aria-label="Carry distance histogram">
      <g transform={`translate(${padding.left},${padding.top})`}>
        {counts.map((count, i) => {
          const h = (count / maxCount) * innerH;
          return (
            <rect key={i} x={i * (innerW / bins) + 4} y={innerH - h} width={barW} height={h} rx={2} fill={color} fillOpacity={0.85} />
          );
        })}
        <line x1={meanX} x2={meanX} y1={0} y2={innerH} stroke="#1c1b18" strokeWidth={1.5} strokeDasharray="2 3" />
        <text x={meanX} y={innerH + 16} textAnchor="middle" fontSize={10} fill="rgba(28,27,24,0.55)">
          mean {Math.round(mean)}yds
        </text>
      </g>
    </svg>
  );
}
