/**
 * Turns a quantified performance change ("~8yds carry") and its price into a plain "is this worth
 * it" verdict — the missing half of a recommendation that only ever said what to change, never
 * whether it's actually a good trade. Deliberately simple and tunable (two lookup tables, one
 * formula) rather than a black box, matching how the rest of the fitting-benchmark math in this
 * app works: directional guidance shown with its reasoning, not a mysterious score.
 */

export type ImpactMetric = "carryYds" | "spinRpm" | "dispersionYds";

/** A magnitude of this size (in its own unit) counts as "as good as a single spec change
 *  realistically gets" — 100% of the impact score. Bigger measured gains just cap at 1.0 rather
 *  than blowing the score past what a sane verdict band can use. */
const IMPACT_CEILING: Record<ImpactMetric, number> = {
  carryYds: 15,
  spinRpm: 300,
  dispersionYds: 8,
};

export type CostCategory = "shaft" | "head" | "ball" | "adjustment";

/** Spend at or above this level counts as "as expensive as this category of change gets" — 100%
 *  of the cost score. A shop lie-angle bend and a new driver head aren't on the same scale, so each
 *  cost category gets its own ceiling rather than one number for every kind of change. Shaft cost
 *  can be a whole iron/wedge set (parts + labor, times however many clubs are in the set) rather
 *  than a single club, so its ceiling is sized for that — a full 8-club reshaft, not one shaft. */
const COST_CEILING: Record<CostCategory, number> = {
  shaft: 1600,
  head: 800,
  ball: 70,
  adjustment: 40,
};

export interface ValueJudgment {
  verdict: "strong" | "worth-it" | "marginal" | "questionable";
  verdictLabel: string;
  rationale: string;
}

/**
 * impactScore (0-1, how big a gain relative to what's realistically possible) minus costScore
 * (0-1, how expensive relative to what's typical for this kind of change) gives a single -1..1
 * value axis, bucketed into four verdict bands. A cheap, real gain scores well even if the yards
 * are modest; an expensive change needs a genuinely large gain to clear the bar.
 */
export function judgeValue(
  impactMagnitude: number,
  metric: ImpactMetric,
  costUSD: number,
  costCategory: CostCategory,
): ValueJudgment {
  const impactScore = Math.min(1, Math.abs(impactMagnitude) / IMPACT_CEILING[metric]);
  const costScore = Math.min(1, Math.max(0, costUSD) / COST_CEILING[costCategory]);
  const value = impactScore - costScore;

  const impactPhrase =
    metric === "carryYds"
      ? `~${Math.round(Math.abs(impactMagnitude))}yds of carry`
      : metric === "dispersionYds"
        ? `~${Math.round(Math.abs(impactMagnitude))}yds tighter dispersion`
        : `~${Math.round(Math.abs(impactMagnitude))}rpm of spin correction`;
  const costPhrase = costUSD <= 0 ? "no added cost" : `~$${Math.round(costUSD)}`;

  if (value >= 0.4) {
    return {
      verdict: "strong",
      verdictLabel: "Worth the investment",
      rationale: `${impactPhrase} for ${costPhrase} — a real, noticeable gain at a reasonable price. Worth it.`,
    };
  }
  if (value >= 0.1) {
    return {
      verdict: "worth-it",
      verdictLabel: "Worth it",
      rationale: `${impactPhrase} for ${costPhrase} — a solid return for the spend.`,
    };
  }
  if (value >= -0.2) {
    return {
      verdict: "marginal",
      verdictLabel: "Marginal value",
      rationale: `${impactPhrase} for ${costPhrase} — a modest gain for the cost. Worth doing if you're chasing every detail, easy to skip if not.`,
    };
  }
  return {
    verdict: "questionable",
    verdictLabel: "Steep cost for the gain",
    rationale: `${impactPhrase} for ${costPhrase} — that's a lot to spend for a gain this size. Probably not worth it unless budget's no object.`,
  };
}
