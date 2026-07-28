import type { Session, ShotEntry, ShotMetrics } from "../types/shot";
import type { ClubType } from "../types/club";

/** Fabricated shot rows for the Landing page's "See a sample dashboard" preview — not real launch
 *  monitor data. Driver rows match the investor deck's own demo numbers (ball speed/smash/launch/
 *  spin/carry); the other metrics and the 7-iron/PW rows are invented in the same style so every
 *  chart on the Dashboard (dispersion, launch/spin window, carry histogram, gapping) has something
 *  believable to draw. */
function shot(club: ClubType, m: Partial<ShotMetrics> & Pick<ShotMetrics, "ballSpeed" | "carryDistance">): ShotEntry {
  const clubSpeed = Math.round((m.ballSpeed / (m.smashFactor ?? 1.47)) * 10) / 10;
  return {
    id: crypto.randomUUID(),
    club,
    source: "manual",
    metrics: {
      clubSpeed,
      smashFactor: 1.47,
      launchAngle: 10,
      spinRate: 2500,
      spinAxis: 0,
      attackAngle: 0,
      clubPath: 0,
      faceAngle: 0,
      dynamicLoft: m.launchAngle ?? 10,
      spinLoft: 0,
      totalDistance: m.carryDistance + 8,
      peakHeight: 90,
      descentAngle: 45,
      curveDistance: 0,
      ...m,
    },
  };
}

const DRIVER_SHOTS: ShotEntry[] = [
  shot("Driver", { ballSpeed: 154.2, smashFactor: 1.48, launchAngle: 13.1, spinRate: 2540, carryDistance: 241, curveDistance: 14 }),
  shot("Driver", { ballSpeed: 152.8, smashFactor: 1.46, launchAngle: 12.4, spinRate: 2610, carryDistance: 236, curveDistance: 18 }),
  shot("Driver", { ballSpeed: 155.6, smashFactor: 1.49, launchAngle: 13.6, spinRate: 2490, carryDistance: 244, curveDistance: 9 }),
  shot("Driver", { ballSpeed: 153.5, smashFactor: 1.47, launchAngle: 12.9, spinRate: 2580, carryDistance: 239, curveDistance: 21 }),
  shot("Driver", { ballSpeed: 154.9, smashFactor: 1.48, launchAngle: 13.3, spinRate: 2520, carryDistance: 243, curveDistance: 5 }),
];

const IRON7_SHOTS: ShotEntry[] = [
  shot("7i", { ballSpeed: 116.4, smashFactor: 1.33, launchAngle: 17.8, spinRate: 6900, carryDistance: 158, curveDistance: -6 }),
  shot("7i", { ballSpeed: 115.2, smashFactor: 1.32, launchAngle: 18.4, spinRate: 7050, carryDistance: 154, curveDistance: -2 }),
  shot("7i", { ballSpeed: 117.1, smashFactor: 1.34, launchAngle: 17.5, spinRate: 6800, carryDistance: 161, curveDistance: 3 }),
  shot("7i", { ballSpeed: 116.0, smashFactor: 1.33, launchAngle: 18.0, spinRate: 6950, carryDistance: 157, curveDistance: -4 }),
];

const PW_SHOTS: ShotEntry[] = [
  shot("PW", { ballSpeed: 96.8, smashFactor: 1.22, launchAngle: 26.5, spinRate: 9200, carryDistance: 118, curveDistance: -3 }),
  shot("PW", { ballSpeed: 95.6, smashFactor: 1.21, launchAngle: 27.1, spinRate: 9400, carryDistance: 114, curveDistance: 1 }),
  shot("PW", { ballSpeed: 97.4, smashFactor: 1.23, launchAngle: 26.0, spinRate: 9050, carryDistance: 121, curveDistance: -5 }),
];

/** A fresh sample session each time it's requested — new id/date so it never collides with a
 *  real saved session, and is never itself persisted. */
export function buildSampleSession(): Session {
  return {
    id: "sample-session",
    name: "Sample Session",
    date: new Date().toISOString().slice(0, 10),
    clubs: [
      { id: "sample-driver", club: "Driver", shots: DRIVER_SHOTS },
      { id: "sample-7i", club: "7i", shots: IRON7_SHOTS },
      { id: "sample-pw", club: "PW", shots: PW_SHOTS },
    ],
  };
}
