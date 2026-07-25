import type { HeadSpec, ShaftSpec, BallSpec, LaunchSpinProfile } from "../../types/equipment";
import type { FitterIntake, ScoredOption } from "../../types/fitter";
import type { ClubCategory } from "../../types/club";
import type { Delta, FittingNeeds } from "./needs";
import { HEADS, SHAFTS, BALLS } from "../../data/equipment";

const FLEX_ORDER = ["L", "A", "R", "S", "X"] as const;

/** Applies to head recommendations only (see scoreHeads) — head technology turns over on a yearly
 *  cycle, so a 2019 driver head genuinely is dated in a way a 2019 shaft usually isn't (see the
 *  comment in scoreShafts). Older heads are still in the catalog for session/report use (matching
 *  what someone already owns); this only restricts what gets actively recommended. Falls back to
 *  the newest available if nothing in a category clears the bar yet, rather than showing nothing. */
const MIN_RECOMMENDED_YEAR = 2024;

function restrictToRecent<T extends { year?: number }>(pool: T[]): { pool: T[]; fellBack: boolean } {
  const recent = pool.filter((x) => (x.year ?? 0) >= MIN_RECOMMENDED_YEAR);
  return recent.length > 0 ? { pool: recent, fellBack: false } : { pool, fellBack: true };
}

function profileScore(profile: LaunchSpinProfile | undefined, delta: Delta): number {
  if (!profile) return 0;
  const wantsLow = delta === -1;
  const wantsHigh = delta === 1;
  if (wantsLow) return profile === "low" ? 3 : profile === "mid" ? 0 : -3;
  if (wantsHigh) return profile === "high" ? 3 : profile === "mid" ? 0 : -3;
  return profile === "mid" ? 1 : 0;
}

function flexScore(options: ShaftSpec["flexOptions"], target: FittingNeeds["flexTarget"]): number {
  if (options.includes(target)) return 2;
  const targetIdx = FLEX_ORDER.indexOf(target);
  const closest = Math.min(...options.map((f) => Math.abs(FLEX_ORDER.indexOf(f) - targetIdx)));
  return closest === 1 ? 1 : 0;
}

export function scoreShafts(category: ClubCategory, needs: FittingNeeds, limit = 4): ScoredOption<ShaftSpec>[] {
  // Unlike heads, shaft models don't go "obsolete" on a yearly cycle — a 2019 Ventus Black or a
  // Tour AD from the late 2010s is still a mainstream, widely-fit tour shaft today. So shafts are
  // scored across the whole catalog (with a mild recency tiebreak), not restricted to MIN_RECOMMENDED_YEAR.
  const shaftCategory = category === "iron" || category === "wedge" ? "iron" : "wood";
  const pool = SHAFTS.filter((s) => s.category === shaftCategory);

  const scored = pool.map((shaft) => {
    const midWeight = (shaft.weightRangeGrams[0] + shaft.weightRangeGrams[1]) / 2;
    const weightScore = -Math.abs(midWeight - needs.weightTargetGrams) / 5;
    const spinScore = profileScore(shaft.spinProfile, needs.spinDelta);
    const launchScore = profileScore(shaft.launchProfile, needs.launchDelta);
    const flexPts = flexScore(shaft.flexOptions, needs.flexTarget);
    const recencyTiebreak = shaft.year ? (shaft.year - 2017) * 0.05 : 0;
    const score = weightScore + spinScore + launchScore + flexPts + recencyTiebreak;

    const reasons: string[] = [];
    if (shaft.description) reasons.push(shaft.description);
    reasons.push(`${Math.round(midWeight)}g vs your ~${needs.weightTargetGrams}g target.`);
    if (needs.spinDelta !== 0) reasons.push(`${shaft.spinProfile}-spin profile ${needs.spinDelta === -1 ? "(you need less spin)" : "(you need more spin)"}.`);
    if (needs.launchDelta !== 0) reasons.push(`${shaft.launchProfile}-launch profile ${needs.launchDelta === -1 ? "(you need less launch)" : "(you need more launch)"}.`);
    if (shaft.flexOptions.includes(needs.flexTarget)) reasons.push(`Offered in your ${needs.flexTarget} flex target.`);
    if (shaft.year) reasons.push(`${shaft.year} release.`);

    return { item: shaft, score, reasons };
  });

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}

export function scoreHeads(category: ClubCategory, needs: FittingNeeds, intake: FitterIntake, limit = 4): ScoredOption<HeadSpec>[] {
  const categoryPool = HEADS.filter((h) => h.category === category);
  const { pool, fellBack } = restrictToRecent(categoryPool);
  const wantsForgiving = intake.priority === "forgiveness" || intake.missTendency === "inconsistent" || intake.skillLevel === "beginner";
  const wantsWorkable = intake.priority === "workability" || intake.skillLevel === "tour" || intake.skillLevel === "advanced";

  const scored = pool.map((head) => {
    const spinScore = profileScore(head.spinTendency, needs.spinDelta);
    const launchScore = profileScore(head.launchTendency, needs.launchDelta);
    const forgiveScore = wantsForgiving ? profileScore(head.forgiveness, 1) : head.forgiveness === "high" ? 0 : 0.5;
    const workScore = wantsWorkable ? profileScore(head.workability, 1) : 0;
    const recencyTiebreak = head.year ? (head.year - 2017) * 0.05 : 0;
    const score = spinScore + launchScore + forgiveScore + workScore + recencyTiebreak;

    const reasons: string[] = [];
    if (head.description) reasons.push(head.description);
    if (needs.spinDelta !== 0 && head.spinTendency) reasons.push(`${head.spinTendency}-spin head ${needs.spinDelta === -1 ? "(you need less spin)" : "(you need more spin)"}.`);
    if (needs.launchDelta !== 0 && head.launchTendency) reasons.push(`${head.launchTendency}-launch head ${needs.launchDelta === -1 ? "(you need less launch)" : "(you need more launch)"}.`);
    if (wantsForgiving && head.forgiveness) reasons.push(`${head.forgiveness} forgiveness — matches your ${intake.skillLevel === "beginner" ? "skill level" : intake.missTendency === "inconsistent" ? "inconsistent strike pattern" : "forgiveness priority"}.`);
    if (wantsWorkable && head.workability) reasons.push(`${head.workability} workability — matches your ${intake.priority === "workability" ? "workability priority" : "skill level"}.`);
    if (head.year) reasons.push(`${head.year} release.`);

    return { item: head, score, reasons };
  });

  const results = scored.sort((a, b) => b.score - a.score).slice(0, limit);
  if (fellBack && results.length > 0) {
    results[0].reasons.unshift(
      `No ${MIN_RECOMMENDED_YEAR}+ head in the catalog for this category yet — showing the newest available (${results[0].item.year ?? "unknown year"}).`,
    );
  }
  return results;
}

/** Exported so the Fitter UI can explain this target in plain language, not just bake it into a
 *  score — same anchor values scoreBalls scores against. */
export function ballCompressionTarget(clubSpeed: number | undefined, skillLevel: FitterIntake["skillLevel"]): number {
  if (clubSpeed) return clubSpeed < 85 ? 60 : clubSpeed < 100 ? 85 : 100;
  if (skillLevel === "beginner") return 60;
  if (skillLevel === "tour") return 100;
  return 85;
}

export function scoreBalls(intake: FitterIntake, clubSpeed: number | undefined, driverSpinDelta: Delta, limit = 4): ScoredOption<BallSpec>[] {
  const targetCompression = ballCompressionTarget(clubSpeed, intake.skillLevel);

  const wantsShortGameSpin = intake.priority === "accuracy" || intake.priority === "feel";

  const scored = BALLS.map((ball) => {
    // Compression is a feel preference more than a mechanical one — weighted as a fine tiebreaker
    // (a 2-3pt gap barely matters) rather than on equal footing with the ±3 spin-tendency match,
    // which is the actual driver of how a ball behaves off the tee and around the green.
    const compressionScore = ball.compression ? -Math.abs(ball.compression - targetCompression) / 40 : 0;
    const driverScore = profileScore(ball.driverSpinTendency, driverSpinDelta);
    const shortGameScore = wantsShortGameSpin ? profileScore(ball.shortGameSpinTendency, 1) : 0;
    const score = compressionScore + driverScore + shortGameScore;

    const reasons: string[] = [];
    if (ball.description) reasons.push(ball.description);
    if (ball.compression) reasons.push(`${ball.compression} compression vs your ~${targetCompression} target.`);
    if (driverSpinDelta !== 0) reasons.push(`${ball.driverSpinTendency}-spin off the driver ${driverSpinDelta === -1 ? "(you need less)" : "(you need more)"}.`);
    if (wantsShortGameSpin) reasons.push(`${ball.shortGameSpinTendency} short-game spin — matches your ${intake.priority} priority.`);

    return { item: ball, score, reasons };
  });

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}
