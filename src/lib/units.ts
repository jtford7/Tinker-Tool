import type { UnitSystem } from "../hooks/useUnits";

const MPH_TO_KPH = 1.60934;
const YDS_TO_M = 0.9144;

/** Formats a speed stored in mph, converting to km/h when `units` is metric. */
export function formatSpeed(mph: number, units: UnitSystem, decimals = 0): string {
  if (!Number.isFinite(mph)) return "—";
  const v = units === "metric" ? mph * MPH_TO_KPH : mph;
  return v.toFixed(decimals);
}

/** Formats a distance stored in yards, converting to meters when `units` is metric. */
export function formatDistance(yds: number, units: UnitSystem, decimals = 0): string {
  if (!Number.isFinite(yds)) return "—";
  const v = units === "metric" ? yds * YDS_TO_M : yds;
  return v.toFixed(decimals);
}

export function speedUnitLabel(units: UnitSystem): string {
  return units === "metric" ? "KPH" : "MPH";
}

export function distanceUnitLabel(units: UnitSystem): string {
  return units === "metric" ? "M" : "YD";
}
