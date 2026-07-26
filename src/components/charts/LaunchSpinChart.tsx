interface LaunchSpinPoint {
  launch: number;
  spin: number;
  excluded?: boolean;
}

interface OptimalWindow {
  launchLo: number;
  launchHi: number;
  spinLo: number;
  spinHi: number;
}

interface LaunchSpinChartProps {
  points: LaunchSpinPoint[];
  window?: OptimalWindow;
  color: string;
  width?: number;
  height?: number;
}

/** Launch angle (x) vs spin rate (y) scatter, with an optional optimal-window overlay rect —
 *  points inside the window render in the category color, points outside in signal orange. */
export function LaunchSpinChart({ points, window, color, width = 320, height = 240 }: LaunchSpinChartProps) {
  const padding = { top: 12, right: 16, bottom: 24, left: 34 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  const included = points.filter((p) => !p.excluded && Number.isFinite(p.launch) && Number.isFinite(p.spin));
  if (included.length === 0) {
    return <p className="text-xs text-[rgba(28,27,24,0.5)]">No launch/spin data available for this club.</p>;
  }

  const launches = included.map((p) => p.launch);
  const spins = included.map((p) => p.spin);
  const lMin = Math.min(...launches, window?.launchLo ?? Infinity) - 1.5;
  const lMax = Math.max(...launches, window?.launchHi ?? -Infinity) + 1.5;
  const sMin = Math.min(...spins, window?.spinLo ?? Infinity) - 150;
  const sMax = Math.max(...spins, window?.spinHi ?? -Infinity) + 150;

  const x = (v: number) => ((v - lMin) / (lMax - lMin || 1)) * innerW;
  const y = (v: number) => innerH - ((v - sMin) / (sMax - sMin || 1)) * innerH;

  const inWindow = (p: LaunchSpinPoint) =>
    !window || (p.launch >= window.launchLo && p.launch <= window.launchHi && p.spin >= window.spinLo && p.spin <= window.spinHi);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" style={{ maxWidth: width, height: "auto" }} role="img" aria-label="Launch vs spin chart">
      <g transform={`translate(${padding.left},${padding.top})`}>
        {window && (
          <rect
            x={x(window.launchLo)}
            y={y(window.spinHi)}
            width={x(window.launchHi) - x(window.launchLo)}
            height={y(window.spinLo) - y(window.spinHi)}
            fill={color}
            fillOpacity={0.08}
            stroke={color}
            strokeWidth={1}
            strokeDasharray="4 3"
          />
        )}
        <line x1={0} x2={0} y1={0} y2={innerH} stroke="#e5e2dc" strokeWidth={1} />
        <line x1={0} x2={innerW} y1={innerH} y2={innerH} stroke="#e5e2dc" strokeWidth={1} />
        {included.map((p, i) => (
          <g key={i}>
            <circle cx={x(p.launch)} cy={y(p.spin)} r={6} fill="#faf9f6" />
            <circle cx={x(p.launch)} cy={y(p.spin)} r={4} fill={inWindow(p) ? color : "#e8590c"}>
              <title>
                {p.launch.toFixed(1)}° launch, {Math.round(p.spin)}rpm spin
              </title>
            </circle>
          </g>
        ))}
        <text x={innerW / 2} y={innerH + 16} textAnchor="middle" fontSize={10} fill="rgba(28,27,24,0.45)">
          launch angle &rarr;
        </text>
        <text x={-innerH / 2} y={-24} transform="rotate(-90)" textAnchor="middle" fontSize={10} fill="rgba(28,27,24,0.45)">
          spin rate &rarr;
        </text>
      </g>
    </svg>
  );
}
