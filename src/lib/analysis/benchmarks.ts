/** Linear interpolation over sorted (x, y) anchor points; clamps outside the table's range. */
function interp(anchors: [number, number][], x: number): number {
  if (x <= anchors[0][0]) return anchors[0][1];
  const last = anchors[anchors.length - 1];
  if (x >= last[0]) return last[1];
  for (let i = 0; i < anchors.length - 1; i++) {
    const [x0, y0] = anchors[i];
    const [x1, y1] = anchors[i + 1];
    if (x >= x0 && x <= x1) {
      const t = (x - x0) / (x1 - x0);
      return y0 + t * (y1 - y0);
    }
  }
  return last[1];
}

/**
 * Driver launch/spin optimization windows scaled by club speed. Anchored on the well-known
 * ~95mph -> 13-16 deg / 2200-2700rpm TrackMan optimization zone, extrapolated linearly to
 * slower/faster swing speeds using the general "faster swing = need less launch & spin"
 * relationship. This is a directional approximation, not a fixed chart — real optimization
 * depends on attack angle, altitude, and course conditions too.
 */
const LAUNCH_ANCHORS: [number, number][] = [
  [70, 17.5],
  [80, 16.5],
  [90, 15],
  [95, 14.5],
  [100, 13.5],
  [110, 11.5],
  [120, 10],
];
const LAUNCH_WINDOW = 1.5; // +/- deg around the anchor midpoint

const SPIN_ANCHORS: [number, number][] = [
  [70, 3200],
  [80, 2900],
  [90, 2600],
  [95, 2450],
  [100, 2300],
  [110, 2050],
  [120, 1850],
];
const SPIN_WINDOW = 250; // +/- rpm around the anchor midpoint

export function driverLaunchWindow(clubSpeed: number): [number, number] {
  const mid = interp(LAUNCH_ANCHORS, clubSpeed);
  return [round1(mid - LAUNCH_WINDOW), round1(mid + LAUNCH_WINDOW)];
}

export function driverSpinWindow(clubSpeed: number): [number, number] {
  const mid = interp(SPIN_ANCHORS, clubSpeed);
  return [Math.round(mid - SPIN_WINDOW), Math.round(mid + SPIN_WINDOW)];
}

/** Suggested driver shaft weight (grams) by club speed — general fitting convention, not a hard rule. */
const SHAFT_WEIGHT_ANCHORS: [number, number][] = [
  [75, 50],
  [85, 58],
  [95, 65],
  [105, 70],
  [115, 75],
];

export function suggestedDriverShaftWeight(clubSpeed: number): number {
  return Math.round(interp(SHAFT_WEIGHT_ANCHORS, clubSpeed));
}

/** Descent angle targets by club category — steeper for short irons/wedges for stopping power. */
const DESCENT_TARGETS: Record<string, [number, number]> = {
  driver: [30, 40],
  wood: [35, 42],
  hybrid: [38, 45],
  "long-iron": [40, 46],
  "mid-iron": [44, 49],
  "short-iron": [47, 52],
  wedge: [50, 58],
};

export function descentAngleTarget(
  category: "driver" | "wood" | "hybrid" | "iron" | "wedge",
  club: string,
): [number, number] {
  if (category !== "iron") return DESCENT_TARGETS[category];
  const num = Number.parseInt(club, 10);
  if (num <= 4) return DESCENT_TARGETS["long-iron"];
  if (num <= 7) return DESCENT_TARGETS["mid-iron"];
  return DESCENT_TARGETS["short-iron"];
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
