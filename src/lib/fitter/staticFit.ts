/**
 * Static fit — a length/lie starting point from a golfer's height and wrist-to-floor measurement,
 * for before real shot data exists to diagnose lie dynamically (see lieDiagnosis.ts, which is
 * always the better source once it has enough shots). This was explicitly "not started" in the
 * uploaded research doc's rules engine — deliberately scoped to a simple, conservative, disclosed
 * rule of thumb rather than a proprietary fitter's chart, matching this app's "show the math, don't
 * fabricate precision" pattern elsewhere (lieDiagnosis.ts, valueJudgment.ts).
 */

/** Reference build the standard men's steel-shaft 7-iron (37.5in) is calibrated for — roughly a
 *  5'9" golfer with a ~34in wrist-to-floor measurement. Static fitting adjusts length/lie relative
 *  to deviation from this baseline. */
const BASELINE_HEIGHT_IN = 69;
const BASELINE_WRIST_TO_FLOOR_IN = 34;

/** Conservative rule-of-thumb slopes from general club-fitting practice — wrist-to-floor is the
 *  more reliable predictor (arm length correlates with swing plane/posture better than height
 *  alone), so it's preferred whenever both are available. Capped so a single body-measurement
 *  estimate never suggests a swing-altering change; that's what dynamic data is for. */
const LENGTH_IN_PER_WRIST_TO_FLOOR_IN = 0.5;
const LENGTH_IN_PER_HEIGHT_IN = 0.125;
const LIE_DEG_PER_LENGTH_IN = 1;
const MAX_LENGTH_DELTA_IN = 1.5;
const MIN_MATERIAL_LENGTH_DELTA_IN = 0.25;

export interface StaticFitEstimate {
  lengthDeltaIn: number;
  lieDeltaDeg: number;
  confidence: "low" | "medium";
  rationale: string;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function clamp(n: number, max: number): number {
  return Math.max(-max, Math.min(max, n));
}

/** Returns null when neither measurement is provided, or when the resulting length delta is too
 *  small to be worth surfacing as a change (within MIN_MATERIAL_LENGTH_DELTA_IN of standard). */
export function staticFitEstimate(heightIn?: number, wristToFloorIn?: number): StaticFitEstimate | null {
  if (wristToFloorIn !== undefined) {
    const lengthDeltaIn = round1(clamp((wristToFloorIn - BASELINE_WRIST_TO_FLOOR_IN) * LENGTH_IN_PER_WRIST_TO_FLOOR_IN, MAX_LENGTH_DELTA_IN));
    if (Math.abs(lengthDeltaIn) < MIN_MATERIAL_LENGTH_DELTA_IN) return null;
    return {
      lengthDeltaIn,
      lieDeltaDeg: round1(lengthDeltaIn * LIE_DEG_PER_LENGTH_IN),
      confidence: "medium",
      rationale: `Wrist-to-floor of ${wristToFloorIn}in vs a ${BASELINE_WRIST_TO_FLOOR_IN}in reference suggests starting ${Math.abs(lengthDeltaIn)}in ${lengthDeltaIn > 0 ? "longer" : "shorter"} than standard — a static starting point from body measurements, not a substitute for a dynamic lie check once you have real shot data.`,
    };
  }
  if (heightIn !== undefined) {
    const lengthDeltaIn = round1(clamp((heightIn - BASELINE_HEIGHT_IN) * LENGTH_IN_PER_HEIGHT_IN, MAX_LENGTH_DELTA_IN));
    if (Math.abs(lengthDeltaIn) < MIN_MATERIAL_LENGTH_DELTA_IN) return null;
    return {
      lengthDeltaIn,
      lieDeltaDeg: round1(lengthDeltaIn * LIE_DEG_PER_LENGTH_IN),
      confidence: "low",
      rationale: `Height alone (${heightIn}in) is a rougher proxy than wrist-to-floor — suggests starting ${Math.abs(lengthDeltaIn)}in ${lengthDeltaIn > 0 ? "longer" : "shorter"} than standard. Add a wrist-to-floor measurement, or real shot data, for a more reliable read.`,
    };
  }
  return null;
}
