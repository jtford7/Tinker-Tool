import type { ClubStats } from "../../types/shot";
import type { ClubType } from "../../types/club";
import { categoryOf, NOMINAL_LOFT } from "../../types/club";
import type { ClubBuild, ShaftFlex, ShaftSpec } from "../../types/equipment";
import type { FittingNeeds } from "./needs";
import { projectShaftChange } from "../analysis/impact";

const FLEX_LABEL: Record<ShaftFlex, string> = {
  L: "Ladies",
  A: "Senior",
  R: "Regular",
  S: "Stiff",
  X: "Extra Stiff",
};

export type Confidence = "high" | "medium" | "low";

export interface TopChange {
  confidence: Confidence;
  title: string;
  description: string;
  specFrom?: string;
  specTo: string;
  improvement?: string;
}

/** Distills the Fitter's shaft/head math into up to three plain "change this" cards, ranked by how
 *  much of the underlying signal came from real measured data vs. the questionnaire. This sits
 *  above the specific shaft/head/ball catalog picks below it — a summary, not a replacement. */
export function deriveTopChanges(
  club: ClubType,
  needs: FittingNeeds,
  stats: ClubStats | null,
  currentBuild: ClubBuild | undefined,
  currentShaft: ShaftSpec | undefined,
): TopChange[] {
  const category = categoryOf(club);
  const changes: TopChange[] = [];
  const hasMeasuredClubSpeed = needs.clubSpeed !== undefined;

  // 1. Shaft flex/weight.
  const currentFlex = currentBuild?.shaftFlex;
  const currentWeight = currentBuild?.shaftWeightGrams ?? (currentShaft ? Math.round((currentShaft.weightRangeGrams[0] + currentShaft.weightRangeGrams[1]) / 2) : undefined);
  const flexMismatch = currentFlex !== undefined && currentFlex !== needs.flexTarget;
  const weightMismatch = currentWeight !== undefined && Math.abs(currentWeight - needs.weightTargetGrams) >= 8;
  if (flexMismatch || weightMismatch || (!currentFlex && !currentWeight)) {
    const targetLabel = FLEX_LABEL[needs.flexTarget];
    const specFrom =
      currentFlex || currentWeight ? `${currentFlex ? FLEX_LABEL[currentFlex] : "?"} / ${currentWeight ?? "?"}g` : undefined;
    const specTo = `${targetLabel} / ${needs.weightTargetGrams}g`;
    changes.push({
      confidence: hasMeasuredClubSpeed ? "high" : "low",
      title: flexMismatch || weightMismatch ? "Adjust shaft flex and weight" : "Confirm shaft flex and weight",
      description: hasMeasuredClubSpeed
        ? `Measured club speed points to a ${targetLabel} flex around ${needs.weightTargetGrams}g for ${club} — ${
            currentFlex || currentWeight ? "your current build doesn't match that." : "you haven't logged a current build to compare against."
          }`
        : `No measured club speed yet — ${targetLabel} flex around ${needs.weightTargetGrams}g is an estimate from your skill level, not your actual swing.`,
      specFrom,
      specTo,
    });
  }

  // 2. Loft (driver/wood only — no reliable dialed-in "current loft" is tracked, so this uses the
  //    nominal loft for the club as a stand-in, clearly framed as directional).
  if ((category === "driver" || category === "wood") && needs.launchDelta !== 0) {
    const nominal = NOMINAL_LOFT[club];
    const delta = needs.launchDelta === 1 ? 1.5 : -1.5;
    changes.push({
      confidence: stats && stats.launchAngle.n > 0 ? "medium" : "low",
      title: needs.launchDelta === 1 ? `Increase ${club.toLowerCase()} loft` : `Decrease ${club.toLowerCase()} loft`,
      description:
        stats && stats.launchAngle.n > 0
          ? `Launch is consistently ${needs.launchDelta === 1 ? "below" : "above"} the optimal window across your recorded shots — static loft looks like part of the shortfall, not swing path alone.`
          : `Based on your questionnaire answers, not measured launch data — add shot data for ${club} to confirm this actually needs a loft change.`,
      specFrom: `${nominal}°`,
      specTo: `${round1(nominal + delta)}°`,
    });
  }

  // 3. Lie angle — always low confidence: a consistent horizontal miss can come from lie angle,
  //    face angle, path, or grip, and this app can't isolate which without a real fitting session.
  if (stats && stats.curveDistance.n >= 3 && Math.abs(stats.curveDistance.median) > 4) {
    const missRight = stats.curveDistance.median > 0;
    changes.push({
      confidence: "low",
      title: "Consider lie angle",
      description: `A consistent ${missRight ? "right" : "left"}-side miss can point to lie angle, but face angle/path/gear-effect can cause the same pattern — this app can't isolate which without a real fitting session (see the shot-shape flags below).`,
      specFrom: "Standard",
      specTo: missRight ? "Slightly upright" : "Slightly flat",
    });
  }

  return changes
    .sort((a, b) => confidenceRank(b.confidence) - confidenceRank(a.confidence))
    .slice(0, 3);
}

function confidenceRank(c: Confidence): number {
  return c === "high" ? 2 : c === "medium" ? 1 : 0;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

// Re-exported so callers that want an explicit shaft-vs-shaft projection (when a specific
// candidate shaft is already chosen) can still reach for it without a second import path.
export { projectShaftChange };
