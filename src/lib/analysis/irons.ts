import type { ClubStats } from "../../types/shot";
import type { Flag } from "../../types/analysis";
import type { ClubType } from "../../types/club";
import { categoryOf } from "../../types/club";
import { descentAngleTarget } from "./benchmarks";
import { round } from "../stats";

export function analyzeIronOrWedge(club: ClubType, stats: ClubStats): Flag[] {
  const flags: Flag[] = [];
  const category = categoryOf(club);
  const [lo, hi] = descentAngleTarget(category, club);
  const descent = stats.descentAngle.median;

  if (stats.descentAngle.n === 0) {
    // no landing angle in this data source — nothing to flag
  } else if (descent < lo) {
    flags.push({
      severity: descent < lo - 4 ? "red" : "yellow",
      category: "descent",
      metric: "Descent Angle",
      message: `Descent angle of ${round(descent)}° is shallow for ${club} (target ${lo}-${hi}°) — suggests insufficient spin or dynamic loft for the carry distance being hit, which costs stopping power on the green.`,
      math: `${round(descent)}° vs ${lo}-${hi}° target band for this club.`,
    });
  } else if (descent > hi) {
    flags.push({
      severity: "yellow",
      category: "descent",
      metric: "Descent Angle",
      message: `Descent angle of ${round(descent)}° is steeper than the ${lo}-${hi}° target for ${club} — not usually a problem on its own, but check it's not paired with a distance shortfall from excess spin.`,
    });
  } else {
    flags.push({
      severity: "green",
      category: "descent",
      metric: "Descent Angle",
      message: `Descent angle of ${round(descent)}° is in the ${lo}-${hi}° target band for ${club}.`,
    });
  }

  if (category === "wedge" && stats.dynamicLoft.n > 0 && stats.spinRate.n > 0) {
    // Spin vs bounce/grind is head-design dependent; flag only the low-spin-for-loft signal here,
    // and explicitly attribute it to head/groove/ball rather than shaft.
    const dynLoft = stats.dynamicLoft.median;
    const expectedSpinFloor = 7500 - dynLoft * 60; // rough: higher loft wedges spin more per fresh grooves
    if (stats.spinRate.median < expectedSpinFloor - 500) {
      flags.push({
        severity: "yellow",
        category: "ball-fit",
        metric: "Wedge Spin",
        message: `Spin rate of ${Math.round(stats.spinRate.median)}rpm looks low for a ${round(dynLoft)}° dynamic loft wedge. This is head/grind and groove-condition dependent — could be worn grooves, a low-spin ball choice, or the head's grind, not a shaft issue.`,
        math: `${Math.round(stats.spinRate.median)}rpm vs a rough ${Math.round(expectedSpinFloor)}rpm floor expected for this loft with fresh grooves.`,
      });
    }
  } else if (category === "wedge" && stats.dynamicLoft.n === 0) {
    flags.push({
      severity: "green",
      category: "ball-fit",
      metric: "Data Coverage",
      message: `This data source doesn't include dynamic loft, so the spin-vs-loft check is skipped for ${club}.`,
    });
  }

  return flags;
}
