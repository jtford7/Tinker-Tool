/** Filters out NaN — some import sources (e.g. a TrackMan combine report) don't carry every
 *  metric, so a shot's missing fields are stored as NaN rather than a misleading 0. */
function finite(values: number[]): number[] {
  return values.filter((v) => Number.isFinite(v));
}

export function median(values: number[]): number {
  const clean = finite(values);
  if (clean.length === 0) return NaN;
  const sorted = [...clean].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

export function stdDev(values: number[]): number {
  const clean = finite(values);
  if (clean.length < 2) return NaN;
  const m = clean.reduce((a, b) => a + b, 0) / clean.length;
  const variance =
    clean.reduce((a, b) => a + (b - m) ** 2, 0) / (clean.length - 1);
  return Math.sqrt(variance);
}

/** Quartiles via linear interpolation (same convention as numpy default). */
export function quartiles(values: number[]): { q1: number; q3: number } {
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const interp = (p: number) => {
    const idx = p * (n - 1);
    const lo = Math.floor(idx);
    const hi = Math.ceil(idx);
    if (lo === hi) return sorted[lo];
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
  };
  return { q1: interp(0.25), q3: interp(0.75) };
}

/** Returns true if value falls outside 1.5x IQR from the quartiles (Tukey's fence). */
export function isOutlier(value: number, values: number[]): boolean {
  if (!Number.isFinite(value)) return false;
  const clean = finite(values);
  if (clean.length < 4) return false;
  const { q1, q3 } = quartiles(clean);
  const iqr = q3 - q1;
  if (iqr === 0) return false;
  return value < q1 - 1.5 * iqr || value > q3 + 1.5 * iqr;
}

export function round(value: number, decimals = 1): number {
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
}
