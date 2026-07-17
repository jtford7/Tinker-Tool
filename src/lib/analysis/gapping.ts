import type { ClubEntry, ClubStats } from "../../types/shot";
import type { Flag } from "../../types/analysis";
import { NOMINAL_LOFT, categoryOf } from "../../types/club";
import type { BagEquipment } from "../../types/equipment";
import { findShaft } from "../../data/equipment";
import { round } from "../stats";

interface ClubWithStats {
  entry: ClubEntry;
  stats: ClubStats;
}

/** Bag-wide checks that only make sense comparing adjacent clubs: distance gapping, spin
 *  progression, and shaft weight/flex progression. Sorted by nominal loft ascending (driver -> LW),
 *  which is the practical "through the bag" order fitters gap against. */
export function analyzeGapping(clubs: ClubWithStats[], equipment?: BagEquipment): Flag[] {
  const flags: Flag[] = [];
  const sorted = [...clubs].sort(
    (a, b) => NOMINAL_LOFT[a.entry.club] - NOMINAL_LOFT[b.entry.club],
  );

  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    const carryA = a.stats.carryDistance.median;
    const carryB = b.stats.carryDistance.median;
    const gap = carryA - carryB;

    if (gap < 5) {
      flags.push({
        severity: "yellow",
        category: "distance-gapping",
        metric: "Distance Gap",
        message: `${a.entry.club} (${round(carryA)}yds) and ${b.entry.club} (${round(carryB)}yds) are only ${round(gap)}yds apart — an overlap that leaves a redundant club in the bag.`,
        math: `${round(carryA)} − ${round(carryB)} = ${round(gap)}yds gap (target ~10-15yds).`,
      });
    } else if (gap > 20) {
      flags.push({
        severity: "yellow",
        category: "distance-gapping",
        metric: "Distance Gap",
        message: `${a.entry.club} (${round(carryA)}yds) to ${b.entry.club} (${round(carryB)}yds) is a ${round(gap)}yd gap — bigger than the ~10-15yd target, likely leaving a yardage hole between them.`,
        math: `${round(carryA)} − ${round(carryB)} = ${round(gap)}yds gap (target ~10-15yds).`,
      });
    }

    // Spin progression: should generally step up (shorter club = more spin) through irons/wedges.
    if (categoryOf(a.entry.club) === "iron" || categoryOf(a.entry.club) === "wedge") {
      const spinA = a.stats.spinRate.median;
      const spinB = b.stats.spinRate.median;
      if (spinB < spinA - 200) {
        flags.push({
          severity: "yellow",
          category: "gapping",
          metric: "Spin Progression",
          message: `Spin drops from ${Math.round(spinA)}rpm (${a.entry.club}) to ${Math.round(spinB)}rpm (${b.entry.club}) — a spin crossover between adjacent clubs, a classic sign of a mis-lofted or mis-gapped iron in the set.`,
          math: `${Math.round(spinA)}rpm → ${Math.round(spinB)}rpm (Δ${Math.round(spinB - spinA)}rpm) despite ${b.entry.club} being the shorter/higher-lofted club.`,
        });
      }
    }

    // Shaft weight/flex progression: should generally get heavier/stiffer toward the short irons.
    if (equipment) {
      const buildA = equipment.builds[a.entry.club];
      const buildB = equipment.builds[b.entry.club];
      const weightA = buildA?.shaftWeightGrams ?? findShaft(buildA?.shaftId)?.weightRangeGrams[0];
      const weightB = buildB?.shaftWeightGrams ?? findShaft(buildB?.shaftId)?.weightRangeGrams[0];
      if (weightA && weightB && weightB < weightA - 2) {
        flags.push({
          severity: "yellow",
          category: "shaft-fit",
          metric: "Shaft Weight Progression",
          message: `Shaft weight drops from ${weightA}g (${a.entry.club}) to ${weightB}g (${b.entry.club}) — an inversion, since weight/flex should generally step up toward the short irons.`,
          math: `${weightA}g → ${weightB}g (Δ${weightB - weightA}g) going to the shorter club.`,
        });
      }
    }
  }

  return flags;
}

export type { ClubWithStats };
