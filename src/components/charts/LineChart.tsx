interface LineChartProps {
  points: { label: string; value: number }[];
  unit?: string;
  width?: number;
  height?: number;
  decimals?: number;
}

/** Single-series trend line — sequential blue, per the dataviz skill's mark specs
 *  (2px line, r=4 markers with a surface-color ring, hairline recessive gridlines). */
export function LineChart({ points, unit = "", width = 480, height = 160, decimals = 1 }: LineChartProps) {
  const padding = { top: 16, right: 16, bottom: 24, left: 44 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  if (points.length === 0) {
    return <p className="text-xs text-[rgba(28,27,24,0.5)]">No data yet.</p>;
  }

  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const yLo = min - span * 0.15;
  const yHi = max + span * 0.15;

  const x = (i: number) =>
    points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW;
  const y = (v: number) => innerH - ((v - yLo) / (yHi - yLo)) * innerH;

  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${x(i)} ${y(p.value)}`).join(" ");
  const gridLines = [yLo, (yLo + yHi) / 2, yHi];
  const endLabelY = y(points[points.length - 1].value) - 10;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      style={{ maxWidth: width, height: "auto" }}
      role="img"
      aria-label={`Trend chart, ${points.length} points`}
    >
      <g transform={`translate(${padding.left},${padding.top})`}>
        {gridLines.map((gv, i) => (
          <g key={i}>
            <line x1={0} x2={innerW} y1={y(gv)} y2={y(gv)} stroke="#e5e2dc" strokeWidth={1} />
            {Math.abs(y(gv) - endLabelY) > 12 && (
              <text x={-8} y={y(gv)} dy="0.32em" textAnchor="end" fontSize={10} fill="rgba(28,27,24,0.45)">
                {gv.toFixed(decimals)}
              </text>
            )}
          </g>
        ))}
        <path d={linePath} fill="none" stroke="var(--seq-blue-500)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={x(i)} cy={y(p.value)} r={6} fill="#faf9f6" />
            <circle cx={x(i)} cy={y(p.value)} r={4} fill="var(--seq-blue-500)">
              <title>
                {p.label}: {p.value.toFixed(decimals)}
                {unit}
              </title>
            </circle>
          </g>
        ))}
        {points.map((p, i) => (
          <text key={i} x={x(i)} y={innerH + 16} textAnchor="middle" fontSize={10} fill="rgba(28,27,24,0.45)">
            {p.label}
          </text>
        ))}
        {points.length > 0 && (
          <text
            x={x(points.length - 1)}
            y={y(points[points.length - 1].value) - 10}
            textAnchor="end"
            fontSize={11}
            fontFamily="var(--font-mono)"
            fill="#1c1b18"
          >
            {points[points.length - 1].value.toFixed(decimals)}
            {unit}
          </text>
        )}
      </g>
    </svg>
  );
}
