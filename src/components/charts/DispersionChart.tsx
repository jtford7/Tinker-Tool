import type { Handedness } from "../../hooks/useHandedness";

interface DispersionPoint {
  side: number; // yds, + = right for a right-handed golfer (mirrored for left-handed)
  carry: number; // yds
  excluded?: boolean;
}

interface DispersionChartProps {
  points: DispersionPoint[];
  color: string;
  width?: number;
  height?: number;
  handedness?: Handedness;
}

/** Shot-shape scatter: side distance vs carry, echoing the classic launch-monitor
 *  "dispersion" chart. Target line at side=0, hairline recessive gridlines,
 *  r=4 markers with a surface-color ring per the dataviz skill's mark specs. The `side` sign
 *  convention (+ = right) is defined for a right-handed golfer; for a left-handed golfer the same
 *  positive/negative shot shape mirrors to the opposite physical side, so the axis caption flips. */
export function DispersionChart({ points, color, width = 320, height = 320, handedness = "right" }: DispersionChartProps) {
  const padding = { top: 12, right: 16, bottom: 24, left: 16 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  const included = points.filter((p) => !p.excluded && Number.isFinite(p.side) && Number.isFinite(p.carry));
  if (included.length === 0) {
    return <p className="text-xs text-[rgba(28,27,24,0.5)]">No carry/side data available for this club.</p>;
  }

  const carries = included.map((p) => p.carry);
  const sides = included.map((p) => p.side);
  const maxAbsSide = Math.max(10, ...sides.map((s) => Math.abs(s))) * 1.2;
  const carryLo = Math.min(...carries) * 0.9;
  const carryHi = Math.max(...carries) * 1.05;

  const x = (side: number) => innerW / 2 + (side / maxAbsSide) * (innerW / 2);
  const y = (carry: number) => innerH - ((carry - carryLo) / (carryHi - carryLo || 1)) * innerH;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      style={{ maxWidth: width, height: "auto" }}
      role="img"
      aria-label="Dispersion chart: side distance vs carry"
    >
      <g transform={`translate(${padding.left},${padding.top})`}>
        {[carryLo, (carryLo + carryHi) / 2, carryHi].map((cv, i) => (
          <g key={i}>
            <line x1={0} x2={innerW} y1={y(cv)} y2={y(cv)} stroke="#e5e2dc" strokeWidth={1} />
            <text x={4} y={y(cv) - 3} fontSize={9} fill="rgba(28,27,24,0.45)">
              {Math.round(cv)}y
            </text>
          </g>
        ))}
        {/* target line */}
        <line x1={x(0)} x2={x(0)} y1={0} y2={innerH} stroke="#b8860b" strokeWidth={1} strokeDasharray="3 4" />
        {included.map((p, i) => (
          <g key={i}>
            <circle cx={x(p.side)} cy={y(p.carry)} r={6} fill="#faf9f6" />
            <circle cx={x(p.side)} cy={y(p.carry)} r={4} fill={Math.abs(p.side) > 16 ? "#e8590c" : color}>
              <title>
                Carry {p.carry.toFixed(1)}yds, {p.side >= 0 ? "+" : ""}
                {p.side.toFixed(1)}yds side
              </title>
            </circle>
          </g>
        ))}
        <text x={innerW / 2} y={innerH + 16} textAnchor="middle" fontSize={10} fill="rgba(28,27,24,0.45)">
          {handedness === "right" ? "← left / right →" : "← right / left →"}
        </text>
      </g>
    </svg>
  );
}
