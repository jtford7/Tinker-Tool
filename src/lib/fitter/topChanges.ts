import type { ClubStats } from "../../types/shot";
import type { ClubType } from "../../types/club";
import { categoryOf, NOMINAL_LOFT } from "../../types/club";
import type { BallSpec, HeadSpec, ClubBuild, DataConfidence, LaunchSpinProfile, ShaftFlex, ShaftSpec } from "../../types/equipment";
import type { Handedness } from "../../hooks/useHandedness";
import type { FittingNeeds } from "./needs";
import { computeShaftDeltaImpact, describeHeadChange, projectShaftChange, PROFILE_STEP } from "../analysis/impact";
import { HEADS, SHAFTS, BALLS } from "../../data/equipment";
import { estimateBallPriceUSD, estimateHeadPriceUSD, estimateShaftPriceUSD, INSTALL_LABOR_USD } from "../pricing";
import { judgeValue, type CostCategory, type ImpactMetric } from "./valueJudgment";
import { diagnoseDirectionalMiss } from "./lieDiagnosis";
import { staticFitEstimate } from "./staticFit";

/** Cost of a shop adjustment (loft bend, lie bend) that doesn't involve buying new equipment —
 *  a flat estimate, not derived from the equipment catalog like head/shaft/ball costs are. */
const SHOP_ADJUSTMENT_COST_USD = 30;

function attachValueJudgment(
  change: TopChange,
  impactMagnitude: number,
  metric: ImpactMetric,
  costUSD: number,
  costCategory: CostCategory,
  costIncludesInstall = false,
): TopChange {
  const judgment = judgeValue(impactMagnitude, metric, costUSD, costCategory);
  return {
    ...change,
    costUSD,
    costIncludesInstall,
    valueTier: judgment.verdict,
    valueVerdict: judgment.verdictLabel,
    valueRationale: judgment.rationale,
  };
}

const FLEX_LABEL: Record<ShaftFlex, string> = {
  L: "Ladies",
  A: "Senior",
  R: "Regular",
  S: "Stiff",
  X: "Extra Stiff",
};

/** Shaft flex/weight target for a whole iron/wedge set, plus how many clubs it applies to — passed
 *  in by the caller (the Fitter page aggregates clubSpeed across every iron/wedge in the bag)
 *  since a set is fit as one platform, not club-by-club. See lib/fitter/needs.ts's shaftTargetFor. */
export interface GroupShaftTarget {
  weightTargetGrams: number;
  flexTarget: ShaftFlex;
  clubCount: number;
}

export type Confidence = "high" | "medium" | "low";

export interface TopChange {
  confidence: Confidence;
  title: string;
  description: string;
  specFrom?: string;
  specTo: string;
  improvement?: string;
  /** A specific real catalog product this change points toward, e.g. "Fujikura Ventus Red 5R" —
   *  shown as a small label under the title, distinct from the generic spec-change column. */
  product?: string;
  /** The matched catalog product's own researched fitting rationale (its `description` field on
   *  HeadSpec/ShaftSpec/BallSpec), shown alongside `product` so a recommendation explains *why*
   *  that specific part was picked, not just that it was. Undefined whenever no product matched. */
  productRationale?: string;
  /** Whether the matched product's tendency tags (spinTendency/launchTendency/launchProfile/
   *  driverSpinTendency/etc — whichever the match was scored on) are "sourced" from published/
   *  measured data or "estimated" from reputation — see DataConfidence. Undefined is treated as
   *  "estimated", same as an undefined dataConfidence on the underlying spec. */
  productDataConfidence?: DataConfidence;
  /** Estimated USD cost of making this change (catalog MSRP estimate, or a flat shop-adjustment
   *  fee) — the other half of "is this worth it," alongside the improvement above. */
  costUSD?: number;
  /** Whether costUSD bundles a shop install-labor charge on top of the part's MSRP (a shaft/head
   *  swap always does; a ball purchase or a loft/lie bend never does) — drives the "(+install)"
   *  suffix in TopChangesList so the labor component is visible instead of silently baked in. */
  costIncludesInstall?: boolean;
  /** Which of the four value bands this fell into — for styling the verdict without string-
   *  matching valueVerdict. See lib/fitter/valueJudgment.ts. */
  valueTier?: "strong" | "worth-it" | "marginal" | "questionable";
  /** Short "is this worth it" verdict label, e.g. "Worth the investment" or "Steep cost for the
   *  gain". */
  valueVerdict?: string;
  /** The full plain-language sentence behind the verdict. */
  valueRationale?: string;
  /** Whether this card is an equipment change or a note that the pattern looks swing/mechanics-
   *  driven instead — undefined means "equipment" (every existing card is one), same as every
   *  other optional field here that predates this distinction. See lib/fitter/lieDiagnosis.ts. */
  attribution?: "equipment" | "swing";
}

/** Picks the closest real shaft in the catalog to a flex/weight target, for the shaft-change
 *  card's "product" line — a single best-guess pick, not the old full scored catalog list. */
function bestShaftMatch(category: "wood" | "iron", flexTarget: ShaftFlex, weightTargetGrams: number): ShaftSpec | undefined {
  const candidates = SHAFTS.filter((s) => s.category === category && s.flexOptions.includes(flexTarget));
  if (candidates.length === 0) return undefined;
  return candidates.reduce((best, s) => {
    const mid = (s.weightRangeGrams[0] + s.weightRangeGrams[1]) / 2;
    const bestMid = (best.weightRangeGrams[0] + best.weightRangeGrams[1]) / 2;
    return Math.abs(mid - weightTargetGrams) < Math.abs(bestMid - weightTargetGrams) ? s : best;
  });
}

/** Picks a real lower-spin ball for the ball-switch card — any catalog ball whose driver spin
 *  tendency reads "low", preferring the lowest compression as a (rough) tiebreak. */
/** Tour-caliber lines only — Titleist Pro V1/Pro V1x/Left Dash/AVX, TaylorMade TP5/TP5x, Srixon
 *  Z-Star family, Callaway Chrome Tour/Chrome Soft family. A plain "lowest compression among
 *  low-spin balls" pick keeps surfacing bargain-bin distance balls (Wilson Duo Soft+, Callaway
 *  Supersoft) as the default recommendation just because they're soft — soft isn't the same as
 *  tour-caliber, and this app shouldn't default-recommend a ball nobody actually wants fit into. */
const TOUR_BALL_PATTERNS: RegExp[] = [/^Pro V1/, /^AVX$/, /^TP5/, /^Z-Star/, /^Chrome Tour/, /^Chrome Soft/];

function bestLowSpinBall(): BallSpec | undefined {
  const lowSpin = BALLS.filter((b) => b.driverSpinTendency === "low");
  const tourCaliber = lowSpin.filter((b) => TOUR_BALL_PATTERNS.some((re) => re.test(b.model)));
  const pool = tourCaliber.length > 0 ? tourCaliber : lowSpin;
  if (pool.length === 0) return undefined;
  // Within the tour-caliber pool, prefer the low-driver-spin/high-greenside-spin combination that
  // real tour balls are built for (low off the tee, still checks up around the green) before
  // falling back to compression as the tiebreak.
  const withGreenSpin = pool.filter((b) => b.shortGameSpinTendency === "high");
  const finalPool = withGreenSpin.length > 0 ? withGreenSpin : pool;
  return finalPool.reduce((best, b) => ((b.compression ?? 100) < (best.compression ?? 100) ? b : best));
}

/** Picks a real high-greenside-spin ball for the wedge-only ball-switch card — the counterpart to
 *  bestLowSpinBall's driver trigger, but optimizing for the opposite end of the bag (checking up
 *  around the green, not carrying off the tee). Same tour-caliber restriction and lowest-compression
 *  tiebreak, since a soft, spinny tour ball is what actually delivers more greenside spin, not a
 *  hard distance ball that happens to be labeled high-spin. */
function bestHighGreensideSpinBall(): BallSpec | undefined {
  const highSpin = BALLS.filter((b) => b.shortGameSpinTendency === "high");
  const tourCaliber = highSpin.filter((b) => TOUR_BALL_PATTERNS.some((re) => re.test(b.model)));
  const pool = tourCaliber.length > 0 ? tourCaliber : highSpin;
  if (pool.length === 0) return undefined;
  return pool.reduce((best, b) => ((b.compression ?? 100) < (best.compression ?? 100) ? b : best));
}

/** Picks the catalog head in this category that best matches the desired spin/launch tendency
 *  (whichever the swing needs actually call for — an undefined desired value doesn't score), for
 *  the head-swap card's product pick. Excludes the current head so it never "recommends" the same
 *  head the golfer is already gaming. */
function bestHeadMatch(
  category: "driver" | "wood" | "hybrid",
  desiredSpin: LaunchSpinProfile | undefined,
  desiredLaunch: LaunchSpinProfile | undefined,
  excludeId: string | undefined,
): HeadSpec | undefined {
  const candidates = HEADS.filter((h) => h.category === category && h.id !== excludeId && h.spinTendency && h.launchTendency);
  if (candidates.length === 0) return undefined;
  const score = (h: HeadSpec) =>
    (desiredSpin && h.spinTendency === desiredSpin ? 1 : 0) + (desiredLaunch && h.launchTendency === desiredLaunch ? 1 : 0);
  return candidates.reduce((best, h) => (score(h) > score(best) ? h : best));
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
  currentBall?: BallSpec,
  // Kept for API stability with callers (FitterPage) — no longer used internally now that the
  // lie-angle diagnosis below talks in handedness-agnostic "open/closed"/"upright/flat" terms
  // instead of literal "left"/"right" compass words. See lib/fitter/lieDiagnosis.ts.
  _handedness: Handedness = "right",
  currentHead?: HeadSpec,
  groupShaftTarget?: GroupShaftTarget,
  staticFitInputs?: { heightIn?: number; wristToFloorIn?: number },
): TopChange[] {
  const category = categoryOf(club);
  const changes: TopChange[] = [];
  const hasMeasuredClubSpeed = needs.clubSpeed !== undefined;

  // 1. Shaft flex/weight. Irons/wedges use the whole-set target passed in via groupShaftTarget
  //    (a real iron/wedge set is built on one consistent shaft platform, not fit club-by-club) —
  //    falling back to the per-club needs target only if the caller didn't supply one.
  const isSetShaft = (category === "iron" || category === "wedge") && groupShaftTarget !== undefined;
  const flexTarget = isSetShaft ? groupShaftTarget!.flexTarget : needs.flexTarget;
  const weightTargetGrams = isSetShaft ? groupShaftTarget!.weightTargetGrams : needs.weightTargetGrams;
  const clubCount = isSetShaft ? Math.max(1, groupShaftTarget!.clubCount) : 1;
  const currentFlex = currentBuild?.shaftFlex;
  const currentWeight = currentBuild?.shaftWeightGrams ?? (currentShaft ? Math.round((currentShaft.weightRangeGrams[0] + currentShaft.weightRangeGrams[1]) / 2) : undefined);
  const flexMismatch = currentFlex !== undefined && currentFlex !== flexTarget;
  const weightMismatch = currentWeight !== undefined && Math.abs(currentWeight - weightTargetGrams) >= 8;
  if (flexMismatch || weightMismatch || (!currentFlex && !currentWeight)) {
    const targetLabel = FLEX_LABEL[flexTarget];
    const specFrom =
      currentFlex || currentWeight ? `${currentFlex ? FLEX_LABEL[currentFlex] : "?"} / ${currentWeight ?? "?"}g` : undefined;
    const specTo = `${targetLabel} / ${weightTargetGrams}g`;
    const shaftCategory = category === "iron" || category === "wedge" ? "iron" : "wood";
    const matchedShaft = bestShaftMatch(shaftCategory, flexTarget, weightTargetGrams);
    // Quantify the change the same way the shaft-vs-shaft what-if comparison does, so this card
    // isn't left with a blank "Expected improvement" whenever a current shaft is on file. Falls
    // back to a weight-only estimate when a shaft weight is logged but not matched to a real
    // catalog shaft (no flex/launch/spin profile to project from in that case).
    const projection = matchedShaft ? projectShaftChange(currentShaft, matchedShaft) : null;
    const weightOnlyImpact =
      !projection && currentWeight !== undefined ? computeShaftDeltaImpact(weightTargetGrams - currentWeight, 0, 0) : null;
    const carryLo = projection?.carryLo ?? weightOnlyImpact?.carryLo;
    const carryHi = projection?.carryHi ?? weightOnlyImpact?.carryHi;
    const improvement = carryLo !== undefined && carryHi !== undefined ? `~${carryLo}-${carryHi}yds carry` : undefined;
    const setNote = isSetShaft && clubCount > 1 ? ` This is a set-level call across all ${clubCount} of your irons/wedges, not a per-club pick.` : "";
    const shaftChange: TopChange = {
      confidence: hasMeasuredClubSpeed ? "high" : "low",
      title: flexMismatch || weightMismatch ? "Adjust shaft flex and weight" : "Confirm shaft flex and weight",
      description: (hasMeasuredClubSpeed
        ? `Measured club speed points to a ${targetLabel} flex around ${weightTargetGrams}g for ${
            isSetShaft ? "your iron/wedge set" : club
          } — ${
            currentFlex || currentWeight ? "your current build doesn't match that." : "you haven't logged a current build to compare against."
          }`
        : `No measured club speed yet — ${targetLabel} flex around ${weightTargetGrams}g is an estimate from your skill level, not your actual swing.`) + setNote,
      specFrom,
      specTo,
      improvement,
      product: matchedShaft ? `${matchedShaft.brand} ${matchedShaft.model}` : undefined,
      productRationale: matchedShaft?.description,
      productDataConfidence: matchedShaft?.dataConfidence,
    };
    if (matchedShaft && carryLo !== undefined && carryHi !== undefined) {
      // Full price of the new shaft(s) plus labor — there's no trade-in credit for the shaft
      // being replaced at a real fitting shop, so this shouldn't net against what the old one is
      // separately worth. That undercounted the true cost whenever the old shaft happened to be
      // similarly priced to the new one.
      const cost = (estimateShaftPriceUSD(matchedShaft) + INSTALL_LABOR_USD) * clubCount;
      changes.push(attachValueJudgment(shaftChange, (carryLo + carryHi) / 2, "carryYds", cost, "shaft", true));
    } else {
      changes.push(shaftChange);
    }
  }

  // 1b. Ball switch — driver-only trigger, since driver spin is the standard real-world diagnostic
  //     for "is my ball too spinny" and ball choice is a single bag-wide pick, not per-club — so
  //     this card should only ever surface from the driver tab, not be duplicated across every
  //     wood in the bag.
  if (category === "driver" && needs.spinDelta === -1 && currentBall?.driverSpinTendency !== "low") {
    const lowSpinBall = bestLowSpinBall();
    if (lowSpinBall) {
      const currentBallLabel = currentBall ? `${currentBall.brand} ${currentBall.model}` : "current ball";
      const ballChange: TopChange = {
        confidence: hasMeasuredClubSpeed && stats && stats.spinRate.n > 0 ? "medium" : "low",
        title: "Switch to a lower-spin ball",
        description: currentBall
          ? `You're currently gaming a ${currentBallLabel} — with spin already running high off the driver, a firmer, lower-spin ball compounds the issue rather than correcting it.`
          : `Spin is running high off the driver — no current ball is logged, but a firmer, lower-spin construction would help rather than compound the issue.`,
        specFrom: currentBallLabel,
        specTo: `${lowSpinBall.brand} ${lowSpinBall.model}`,
        improvement: "-150 to -250 RPM driver spin",
        product: `${lowSpinBall.brand} ${lowSpinBall.model}`,
        productRationale: lowSpinBall.description,
        productDataConfidence: lowSpinBall.dataConfidence,
      };
      // Full dozen price of the new ball — you buy a new sleeve/dozen outright, you don't get a
      // refund on the balls already in your bag, so this isn't a net-of-current delta either.
      const ballCost = estimateBallPriceUSD(lowSpinBall);
      changes.push(attachValueJudgment(ballChange, 200, "spinRpm", ballCost, "ball"));
    }
  }

  // 1b-ii. Ball switch — wedge-only trigger, the short-game counterpart to the driver trigger
  //        above. needs.spinDelta already flags "more spin needed" for a wedge whose measured
  //        descent angle is too shallow to hold greens (see needs.ts) — a real, physics-grounded
  //        signal that a low-greenside-spin ball is part of why shots aren't checking up, distinct
  //        from the driver trigger's off-the-tee spin reading. Same bag-wide-pick reasoning as the
  //        driver card: only ever surfaces from a wedge tab, not duplicated across every wedge.
  if (category === "wedge" && needs.spinDelta === 1 && currentBall?.shortGameSpinTendency !== "high") {
    const highSpinBall = bestHighGreensideSpinBall();
    if (highSpinBall) {
      const currentBallLabel = currentBall ? `${currentBall.brand} ${currentBall.model}` : "current ball";
      const ballChange: TopChange = {
        confidence: stats && stats.descentAngle.n > 0 ? "medium" : "low",
        title: "Switch to a higher-spin ball around the greens",
        description: currentBall
          ? `You're currently gaming a ${currentBallLabel} — shots aren't checking up the way a higher-greenside-spin construction would help with.`
          : `Descent angle looks shallow for this wedge — no current ball is logged, but a softer, higher-greenside-spin construction would help shots hold the green.`,
        specFrom: currentBallLabel,
        specTo: `${highSpinBall.brand} ${highSpinBall.model}`,
        improvement: "+300 to +500 RPM greenside spin",
        product: `${highSpinBall.brand} ${highSpinBall.model}`,
        productRationale: highSpinBall.description,
        productDataConfidence: highSpinBall.dataConfidence,
      };
      // Full dozen price, same reasoning as the driver ball card — no trade-in credit for the
      // current sleeve.
      const ballCost = estimateBallPriceUSD(highSpinBall);
      changes.push(attachValueJudgment(ballChange, 400, "spinRpm", ballCost, "ball"));
    }
  }

  // 1c. Head fit (driver/wood/hybrid — the categories where a head swap materially moves spin/
  //     launch via CG and face design; irons/wedges are more about set composition than a single
  //     "better" head). Desired tendency comes straight off the same spin/launch deltas the shaft
  //     card uses, so both cards point the same direction when both fire.
  if (category === "driver" || category === "wood" || category === "hybrid") {
    const desiredSpin: LaunchSpinProfile | undefined = needs.spinDelta === -1 ? "low" : needs.spinDelta === 1 ? "high" : undefined;
    const desiredLaunch: LaunchSpinProfile | undefined = needs.launchDelta === -1 ? "low" : needs.launchDelta === 1 ? "high" : undefined;
    const currentMatches =
      currentHead &&
      (desiredSpin === undefined || currentHead.spinTendency === desiredSpin) &&
      (desiredLaunch === undefined || currentHead.launchTendency === desiredLaunch);
    if ((desiredSpin || desiredLaunch) && !currentMatches) {
      const matchedHead = bestHeadMatch(category, desiredSpin, desiredLaunch, currentHead?.id);
      if (matchedHead) {
        const launchStepDelta = PROFILE_STEP[matchedHead.launchTendency ?? "mid"] - PROFILE_STEP[currentHead?.launchTendency ?? "mid"];
        const spinStepDelta = PROFILE_STEP[matchedHead.spinTendency ?? "mid"] - PROFILE_STEP[currentHead?.spinTendency ?? "mid"];
        const { carryLo, carryHi } = computeShaftDeltaImpact(0, launchStepDelta, spinStepDelta);
        const currentHeadLabel = currentHead ? `${currentHead.brand} ${currentHead.model}` : "current head";
        const headChange: TopChange = {
          confidence: hasMeasuredClubSpeed && stats && (stats.spinRate.n > 0 || stats.launchAngle.n > 0) ? "medium" : "low",
          title: currentHead ? "Consider a different head" : "Confirm head fits your numbers",
          description:
            describeHeadChange(currentHead, matchedHead) ??
            `No current head is logged for ${club} — based on your numbers, a ${matchedHead.spinTendency}-spin/${matchedHead.launchTendency}-launch head like this fits better than a generic pick.`,
          specFrom: currentHeadLabel,
          specTo: `${matchedHead.brand} ${matchedHead.model}`,
          improvement: carryLo > 0 || carryHi > 0 ? `~${carryLo}-${carryHi}yds carry` : undefined,
          product: `${matchedHead.brand} ${matchedHead.model}`,
          productRationale: matchedHead.description,
          productDataConfidence: matchedHead.dataConfidence,
        };
        // Full price of the new head plus labor, same reasoning as the shaft cost above — no
        // trade-in credit for the head being replaced, so this shouldn't net against its value.
        const headCost = estimateHeadPriceUSD(matchedHead) + INSTALL_LABOR_USD;
        changes.push(attachValueJudgment(headChange, (carryLo + carryHi) / 2, "carryYds", headCost, "head", true));
      }
    }
  }

  // 2. Loft (driver/wood only). Uses the actual logged loft when there is one (from the template's
  //    Loft column or an in-app edit) — that's real data about this specific head, not a guess —
  //    and only falls back to the club's nominal stock loft when nothing's been logged.
  if ((category === "driver" || category === "wood") && needs.launchDelta !== 0) {
    const currentLoft = currentBuild?.loftDeg ?? NOMINAL_LOFT[club];
    const hasLoggedLoft = currentBuild?.loftDeg !== undefined;
    const delta = needs.launchDelta === 1 ? 1.5 : -1.5;
    // Same "~1yd per 0.3deg launch moved toward the optimal window" rule of thumb used by the
    // shaft-vs-shaft what-if math (see analysis/impact.ts) — a small band around that estimate.
    const carryMid = Math.round(Math.abs(delta) / 0.3);
    const carryLo = Math.max(1, carryMid - 2);
    const carryHi = carryMid + 2;
    const loftChange: TopChange = {
      confidence: stats && stats.launchAngle.n > 0 ? "medium" : "low",
      title: needs.launchDelta === 1 ? `Increase ${club.toLowerCase()} loft` : `Decrease ${club.toLowerCase()} loft`,
      description:
        stats && stats.launchAngle.n > 0
          ? `Launch is consistently ${needs.launchDelta === 1 ? "below" : "above"} the optimal window across your recorded shots — static loft looks like part of the shortfall, not swing path alone.`
          : `Based on your questionnaire answers, not measured launch data — add shot data for ${club} to confirm this actually needs a loft change.`,
      specFrom: `${currentLoft}°${hasLoggedLoft ? "" : " (nominal — no loft logged)"}`,
      specTo: `${round1(currentLoft + delta)}°`,
      improvement: `~${carryLo}-${carryHi}yds carry`,
    };
    // A loft change is a bend at the shop, not a new part — flat adjustment fee, not a catalog price.
    changes.push(attachValueJudgment(loftChange, (carryLo + carryHi) / 2, "carryYds", SHOP_ADJUSTMENT_COST_USD, "adjustment"));
  }

  // 3. Lie angle / directional-miss attribution — irons & wedges only, since lie bending is
  //    practically an irons/wedges thing, not a driver/wood one. Uses face angle and club path
  //    (not just net dispersion) to separate a real lie/face-bias fit issue from a swing-path shot
  //    shape or plain shot-to-shot inconsistency — see lib/fitter/lieDiagnosis.ts for the physics
  //    reasoning and the handedness-agnostic sign convention.
  let dynamicLieCallMade = false;
  if ((category === "iron" || category === "wedge") && stats) {
    const diagnosis = diagnoseDirectionalMiss(stats);
    if (diagnosis.attribution === "lie" && diagnosis.lieDeltaDeg !== undefined) {
      dynamicLieCallMade = true;
      const currentLie = currentBuild?.lieDeg ?? 0;
      const newLie = round1(currentLie + diagnosis.lieDeltaDeg);
      const lieChange: TopChange = {
        confidence: "medium",
        title: diagnosis.lieDeltaDeg > 0 ? "Bend lie angle more upright" : "Bend lie angle flatter",
        description: diagnosis.message,
        specFrom: currentLie === 0 ? "Standard" : `${currentLie > 0 ? "+" : ""}${currentLie}°`,
        specTo: `${newLie > 0 ? "+" : ""}${newLie}°`,
        improvement: "Tighter dispersion",
      };
      // A lie bend is a shop adjustment, not a new part — same flat fee as the loft-change card.
      changes.push(attachValueJudgment(lieChange, 4, "dispersionYds", SHOP_ADJUSTMENT_COST_USD, "adjustment"));
    } else if (diagnosis.attribution === "swing-path" || diagnosis.attribution === "inconsistent") {
      changes.push({
        confidence: "low",
        attribution: "swing",
        title: diagnosis.attribution === "inconsistent" ? "Looks like swing consistency, not equipment" : "Looks like swing path, not equipment",
        description: diagnosis.message,
        specTo: "No equipment change indicated",
      });
    } else if (diagnosis.attribution === "insufficient-data" && stats.curveDistance.n >= 3 && Math.abs(stats.curveDistance.median) > 4) {
      // A real miss is there, but not enough shots or fields to attribute it confidently.
      changes.push({
        confidence: "low",
        title: "Consider lie angle",
        description: diagnosis.message,
        specFrom: "Standard",
        specTo: "Fitting session recommended",
      });
    }
  }

  // 4. Static fit (length/lie from height/wrist-to-floor) — irons/wedges only, same as the dynamic
  //    lie diagnosis above. Only surfaces when the dynamic diagnosis hasn't already made a
  //    confident "lie" call from real shot data — dynamic data is always the better source once it
  //    exists, so this is strictly a starting point for before that data is there, not a competing
  //    second opinion. See lib/fitter/staticFit.ts.
  if ((category === "iron" || category === "wedge") && !dynamicLieCallMade && staticFitInputs) {
    const estimate = staticFitEstimate(staticFitInputs.heightIn, staticFitInputs.wristToFloorIn);
    if (estimate) {
      const currentLength = currentBuild?.lengthDeltaIn ?? 0;
      const newLength = round1(currentLength + estimate.lengthDeltaIn);
      const currentLie = currentBuild?.lieDeg ?? 0;
      const newLie = round1(currentLie + estimate.lieDeltaDeg);
      const staticChange: TopChange = {
        // Always "low" here regardless of staticFitEstimate's own medium/low confidence — a body-
        // measurement starting point should never rank above a card backed by real shot data.
        confidence: "low",
        title: estimate.lengthDeltaIn > 0 ? "Try building longer, more upright" : "Try building shorter, flatter",
        description: estimate.rationale,
        specFrom: `${currentLength === 0 ? "Standard length" : `${currentLength > 0 ? "+" : ""}${currentLength}in`}, ${currentLie === 0 ? "standard lie" : `${currentLie > 0 ? "+" : ""}${currentLie}° lie`}`,
        specTo: `${newLength > 0 ? "+" : ""}${newLength}in, ${newLie > 0 ? "+" : ""}${newLie}° lie`,
        improvement: "Starting point — confirm with shot data",
      };
      changes.push(attachValueJudgment(staticChange, 3, "dispersionYds", SHOP_ADJUSTMENT_COST_USD, "adjustment"));
    }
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
