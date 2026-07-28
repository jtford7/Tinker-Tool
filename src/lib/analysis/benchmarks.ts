import { categoryOf, type ClubCategory, type ClubType } from "../../types/club";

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

/**
 * Fixed per-club optimal launch/spin windows for every non-driver club — anchored to widely
 * published TrackMan/manufacturer optimization tables. Unlike the driver table above (which scales
 * with clubhead speed), loft dominates the target window far more than swing speed does once
 * you're past the driver, so these are flat per-club anchors. Same caveat as the driver table:
 * directional guidance, not a substitute for a real fitting session. Driver/MiniDriver rows are
 * unused placeholders — those two go through the clubSpeed-scaled driverLaunchWindow/driverSpinWindow
 * path instead (see clubLaunchSpinWindow below).
 */
const CLUB_LAUNCH_SPIN_WINDOW: Record<ClubType, { launch: [number, number]; spin: [number, number] }> = {
  Driver: { launch: [0, 0], spin: [0, 0] },
  MiniDriver: { launch: [0, 0], spin: [0, 0] },
  "2W": { launch: [10, 12.5], spin: [3600, 4400] },
  "3W": { launch: [11, 13.5], spin: [4000, 4800] },
  "5W": { launch: [12.5, 15], spin: [4400, 5200] },
  "7W": { launch: [13.5, 16], spin: [4800, 5600] },
  "9W": { launch: [14.5, 17], spin: [5200, 6000] },
  "2H": { launch: [12.5, 15.5], spin: [4200, 5000] },
  "3H": { launch: [13.5, 16.5], spin: [4500, 5300] },
  "4H": { launch: [14.5, 17.5], spin: [4800, 5600] },
  "5H": { launch: [15.5, 18.5], spin: [5100, 5900] },
  UI: { launch: [13.5, 16.5], spin: [4600, 5400] },
  "2i": { launch: [14, 17], spin: [5000, 5800] },
  "3i": { launch: [15, 18], spin: [5400, 6200] },
  "4i": { launch: [16, 19], spin: [5900, 6700] },
  "5i": { launch: [17, 20], spin: [6300, 7100] },
  "6i": { launch: [18, 21], spin: [6800, 7600] },
  "7i": { launch: [19.5, 22.5], spin: [7300, 8100] },
  "8i": { launch: [21.5, 24.5], spin: [7900, 8700] },
  "9i": { launch: [23.5, 26.5], spin: [8500, 9300] },
  PW: { launch: [25.5, 28.5], spin: [9100, 9900] },
  GW: { launch: [27.5, 30.5], spin: [9600, 10400] },
  SW: { launch: [29.5, 33], spin: [10000, 10800] },
  LW: { launch: [31.5, 35], spin: [10300, 11100] },
};

/** Optimal launch/spin window for any non-driver club (flat, loft-driven). Driver/MiniDriver
 *  should go through `clubLaunchSpinWindowScaled` instead, which uses their clubSpeed-scaled window. */
export function clubLaunchSpinWindow(club: ClubType): { launchLo: number; launchHi: number; spinLo: number; spinHi: number } {
  const w = CLUB_LAUNCH_SPIN_WINDOW[club];
  return { launchLo: w.launch[0], launchHi: w.launch[1], spinLo: w.spin[0], spinHi: w.spin[1] };
}

/** Optimal launch/spin window for any club, given a reference driver clubhead speed — driver and
 *  mini-driver scale with clubhead speed (see driverLaunchWindow/driverSpinWindow); every other
 *  club uses its own flat, loft-driven window from the table above. */
export function clubLaunchSpinWindowScaled(
  club: ClubType,
  driverClubSpeed: number,
): { launchLo: number; launchHi: number; spinLo: number; spinHi: number } {
  if (categoryOf(club) === "driver") {
    const clubSpeed = driverClubSpeed * CLUB_SPEED_RATIO[club];
    const [launchLo, launchHi] = driverLaunchWindow(clubSpeed);
    const [spinLo, spinHi] = driverSpinWindow(clubSpeed);
    return { launchLo, launchHi, spinLo, spinHi };
  }
  return clubLaunchSpinWindow(club);
}

/** Typical clubhead speed relative to driver — well-documented ratios (a 7-iron swings roughly
 *  75% as fast as a driver, etc.) — used to scale ball-speed/launch/spin targets down through the
 *  bag from a single reference driver clubhead speed (the same swing-speed-tier input already used
 *  for the driver-only targets). */
export const CLUB_SPEED_RATIO: Record<ClubType, number> = {
  Driver: 1,
  MiniDriver: 0.98,
  "2W": 0.95,
  "3W": 0.93,
  "5W": 0.9,
  "7W": 0.87,
  "9W": 0.85,
  "2H": 0.89,
  "3H": 0.87,
  "4H": 0.85,
  "5H": 0.83,
  UI: 0.85,
  "2i": 0.85,
  "3i": 0.83,
  "4i": 0.81,
  "5i": 0.79,
  "6i": 0.77,
  "7i": 0.75,
  "8i": 0.73,
  "9i": 0.71,
  PW: 0.69,
  GW: 0.67,
  SW: 0.65,
  LW: 0.63,
};

/** Typical smash factor (ball speed / club speed) band by category — driver's [1.47, 1.50] matches
 *  the multiplier the driver ball-speed target already assumed; shorter, more-lofted clubs run
 *  progressively lower as more of the strike's energy goes into spin loft rather than ball speed. */
const SMASH_BAND: Record<ClubCategory, [number, number]> = {
  driver: [1.47, 1.5],
  wood: [1.42, 1.46],
  hybrid: [1.38, 1.42],
  iron: [1.28, 1.34],
  wedge: [1.15, 1.24],
};

export function smashFactorTarget(club: ClubType): [number, number] {
  return SMASH_BAND[categoryOf(club)];
}

/** Ball-speed target window for any club, given a reference driver clubhead speed. */
export function clubBallSpeedWindow(club: ClubType, driverClubSpeed: number): [number, number] {
  const clubSpeed = driverClubSpeed * CLUB_SPEED_RATIO[club];
  const [smashLo, smashHi] = smashFactorTarget(club);
  return [Math.round(clubSpeed * smashLo), Math.round(clubSpeed * smashHi)];
}

/** Carry-distance target window from a ball-speed window — the same ~1.4-1.55yds-per-mph
 *  convention used for the driver-only target already, applied uniformly across the bag. */
export function carryWindowFromBallSpeed(ballSpeedLo: number, ballSpeedHi: number): [number, number] {
  return [Math.round(ballSpeedLo * 1.4), Math.round(ballSpeedHi * 1.55)];
}
