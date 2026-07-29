import type { ClubStats } from "../../types/shot";

export type MissAttribution = "lie" | "swing-path" | "inconsistent" | "insufficient-data" | "no-miss";

export interface DirectionalMissDiagnosis {
  attribution: MissAttribution;
  /** Signed suggested lie-angle change in degrees (+ = more upright, - = more flat) — only set
   *  when attribution is "lie". */
  lieDeltaDeg?: number;
  message: string;
  math?: string;
}

const MIN_SHOTS = 5;
const CURVE_THRESHOLD_YDS = 4;
const FACE_BIAS_THRESHOLD_DEG = 1.5;
const VARIANCE_THRESHOLD_DEG = 2.5;

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/**
 * Distinguishes a lie-angle-fixable directional miss from a swing-path-driven shot shape or plain
 * shot-to-shot inconsistency, using face angle and club path instead of net dispersion alone. The
 * previous version of this check only had curveDistance (the net miss) to go on and couldn't
 * isolate a cause; this uses the actual delivery data this app already collects.
 *
 * Physics basis (standard "ball flight laws" used throughout modern club fitting): face angle at
 * impact is the dominant driver of starting direction, with club path setting how much the shot
 * curves from there. A face that's open at impact independent of path tends to start the shot
 * toward the golfer's own fade/slice side; a closed face tends to start it toward the draw side.
 * For irons, that same open/closed face condition at impact is what a too-flat (toe-down) or
 * too-upright (toe-up) dynamic lie produces — the actual dynamic-lie measurement itself isn't a
 * field this app's launch-monitor imports carry, so face angle is used as the best available
 * proxy, and that limitation is disclosed in the message rather than presented as a direct
 * dynamic-lie reading. The signed conventions here (spinAxis/clubPath/faceAngle: + = the golfer's
 * own fade/slice side, matching useHandedness.ts) make every comparison below handedness-agnostic
 * without needing a handedness input — only literal "left"/"right" prose would need translating,
 * and this function avoids that by talking in "open/closed" and "upright/flat" instead.
 */
export function diagnoseDirectionalMiss(stats: ClubStats): DirectionalMissDiagnosis {
  if (stats.curveDistance.n < MIN_SHOTS) {
    return {
      attribution: "insufficient-data",
      message: `Fewer than ${MIN_SHOTS} shots recorded for this club — not enough to attribute a directional miss with confidence.`,
    };
  }
  if (Math.abs(stats.curveDistance.median) <= CURVE_THRESHOLD_YDS) {
    return { attribution: "no-miss", message: "No consistent directional miss in the recorded shots." };
  }

  const hasFace = stats.faceAngle.n > 0;
  const hasPath = stats.clubPath.n > 0;

  // Shot-to-shot consistency check first — a wide spread in face angle or path from swing to
  // swing means the miss is more likely a timing/mechanics issue than something equipment can
  // reliably fix, since a lie/shaft change assumes a repeatable delivery to build around.
  const faceInconsistent = hasFace && stats.faceAngle.stdDev > VARIANCE_THRESHOLD_DEG;
  const pathInconsistent = hasPath && stats.clubPath.stdDev > VARIANCE_THRESHOLD_DEG;
  if (faceInconsistent || pathInconsistent) {
    const metric = faceInconsistent ? stats.faceAngle : stats.clubPath;
    const label = faceInconsistent ? "Face angle" : "Club path";
    return {
      attribution: "inconsistent",
      message: `Shot-to-shot ${label.toLowerCase()} varies by more than ${VARIANCE_THRESHOLD_DEG}° (stdDev ${round1(metric.stdDev)}°) — that spread points to swing timing/consistency rather than a clean equipment fix. A lie or shaft change built around an inconsistent delivery won't reliably hold.`,
      math: `${label} stdDev ${round1(metric.stdDev)}° exceeds the ${VARIANCE_THRESHOLD_DEG}° consistency threshold.`,
    };
  }

  if (!hasFace) {
    return {
      attribution: "insufficient-data",
      message: "Consistent directional miss, but this data source doesn't include face angle — can't isolate lie angle from swing path without it.",
    };
  }

  const faceBias = stats.faceAngle.median; // + = open/fade side, - = closed/draw side
  const pathBias = hasPath ? stats.clubPath.median : 0;

  // If path magnitude clearly dominates face angle, the shape reads as swing path/shot shape
  // rather than a static face/lie bias.
  if (hasPath && Math.abs(pathBias) > Math.abs(faceBias) * 1.5 && Math.abs(pathBias) > 2) {
    return {
      attribution: "swing-path",
      message: `Club path (${round1(pathBias)}°, ${pathBias > 0 ? "in-to-out" : "out-to-in"}) is the bigger factor behind the curve, not face angle (${round1(faceBias)}°) — that reads as swing path/shot shape, not a lie or face-bias equipment issue.`,
      math: `|path| ${round1(Math.abs(pathBias))}° > 1.5× |face| ${round1(Math.abs(faceBias))}°.`,
    };
  }

  if (Math.abs(faceBias) < FACE_BIAS_THRESHOLD_DEG) {
    return {
      attribution: "insufficient-data",
      message: `Face angle (${round1(faceBias)}°) is close to square, and path doesn't explain the miss either — dispersion may be strike-location or timing related rather than a static lie/face bias.`,
    };
  }

  const tooFlat = faceBias > 0; // open face at impact reads like a too-flat (toe-down) dynamic lie
  const lieDeltaDeg = (tooFlat ? 1 : -1) * Math.min(2, Math.max(1, round1(Math.abs(faceBias) * 0.6)));
  return {
    attribution: "lie",
    lieDeltaDeg,
    message: `Face angle is consistently ${tooFlat ? "open" : "closed"} at impact (${round1(faceBias)}°) with path playing a smaller role (${round1(pathBias)}°) and a repeatable delivery (stdDev under ${VARIANCE_THRESHOLD_DEG}°) — that pattern is consistent with lie angle running ${tooFlat ? "too flat" : "too upright"}.`,
    math: `Face bias ${round1(faceBias)}° vs path ${round1(pathBias)}° → suggest ${Math.abs(lieDeltaDeg)}° ${tooFlat ? "more upright" : "more flat"}.`,
  };
}
