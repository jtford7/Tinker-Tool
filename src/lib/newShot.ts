import type { ClubType } from "../types/club";
import type { ShotEntry, ShotMetrics } from "../types/shot";

export function blankMetrics(): ShotMetrics {
  return {
    ballSpeed: 0,
    clubSpeed: 0,
    smashFactor: 0,
    launchAngle: 0,
    spinRate: 0,
    spinAxis: 0,
    attackAngle: 0,
    clubPath: 0,
    faceAngle: 0,
    dynamicLoft: 0,
    spinLoft: 0,
    carryDistance: 0,
    totalDistance: 0,
    peakHeight: 0,
    descentAngle: 0,
    curveDistance: 0,
  };
}

export function newShot(club: ClubType): ShotEntry {
  return {
    id: crypto.randomUUID(),
    club,
    source: "manual",
    metrics: blankMetrics(),
  };
}
