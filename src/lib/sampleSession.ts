import type { ClubEntry, Session, ShotMetrics } from "../types/shot";
import { blankMetrics, newShot } from "./newShot";

/** Small jitter so a "sample" club's shots don't look like five identical robot swings — real
 *  launch monitor data always has some scatter, and the Dashboard's outlier/dispersion charts look
 *  broken with zero variance. Deterministic (no Math.random) so the demo looks the same every time
 *  it's loaded, which matters for a "here's what this looks like" preview. */
function jitter(base: number, spread: number, i: number): number {
  const wave = Math.sin(i * 2.4) * 0.6 + Math.sin(i * 1.1) * 0.4;
  return Math.round((base + wave * spread) * 10) / 10;
}

function sampleShots(club: Parameters<typeof newShot>[0], base: Partial<ShotMetrics>, n: number) {
  return Array.from({ length: n }, (_, i) => {
    const shot = newShot(club);
    const metrics: ShotMetrics = { ...blankMetrics(), ...base };
    (Object.keys(base) as (keyof ShotMetrics)[]).forEach((k) => {
      const v = base[k];
      if (typeof v === "number" && v !== 0) metrics[k] = jitter(v, Math.abs(v) * 0.03, i);
    });
    shot.metrics = metrics;
    return shot;
  });
}

/** A fabricated, clearly-labeled demo bag — a driver running hot on spin (so the Dashboard flags
 *  it and Recommendations has something real to suggest), a mid iron dialed in, and a wedge — so
 *  "See how it works" has enough range to show off flags, charts, and recommendation cards without
 *  the golfer entering anything themselves. Never auto-saved; loading it only fills the in-progress
 *  session, same as loading any other session from History. */
export function buildSampleSession(): Session {
  const driver: ClubEntry = {
    id: crypto.randomUUID(),
    club: "Driver",
    shots: sampleShots(
      "Driver",
      { ballSpeed: 154, clubSpeed: 104, smashFactor: 1.48, launchAngle: 11.5, spinRate: 3350, spinAxis: 3, carryDistance: 234, totalDistance: 251, peakHeight: 92, descentAngle: 38, curveDistance: 12 },
      6,
    ),
  };
  const sevenIron: ClubEntry = {
    id: crypto.randomUUID(),
    club: "7i",
    shots: sampleShots(
      "7i",
      { ballSpeed: 118, clubSpeed: 82, smashFactor: 1.28, launchAngle: 17.8, spinRate: 6800, spinAxis: -1, carryDistance: 162, totalDistance: 168, peakHeight: 68, descentAngle: 48, curveDistance: -3 },
      6,
    ),
  };
  const wedge: ClubEntry = {
    id: crypto.randomUUID(),
    club: "PW",
    shots: sampleShots(
      "PW",
      { ballSpeed: 88, clubSpeed: 72, smashFactor: 1.16, launchAngle: 28, spinRate: 9200, spinAxis: 1, carryDistance: 112, totalDistance: 115, peakHeight: 58, descentAngle: 54, curveDistance: 2 },
      5,
    ),
  };

  return {
    id: crypto.randomUUID(),
    name: "Sample Session",
    date: new Date().toISOString().slice(0, 10),
    clubs: [driver, sevenIron, wedge],
  };
}
