import type { BallSpec, HeadSpec, ShaftSpec } from "../types/equipment";

/**
 * Estimated USD pricing for catalog equipment — the app has no real price feed, and hand-entering
 * "precise" numbers for ~500 catalog items would just be fabricating false precision. Instead this
 * derives a defensible estimate from three real market factors: brand positioning (a Miura iron
 * head costs more than a Tour Edge one), category (a driver head costs more than a wedge head),
 * and age (clearance/prior-year pricing). Same "directional, not exact" spirit as the rest of the
 * fitting-benchmark math in this app — good enough to compare options against each other and
 * against a budget, not a real retail quote.
 */

/** Newest model-year the catalog is calibrated to — items this age or newer price at full
 *  baseline; bump this when the catalog's newest entries move forward a year. */
const REFERENCE_YEAR = 2026;
const MIN_DEPRECIATION_FACTOR = 0.35; // floor for clearance-era (6+ year old) equipment
const DEPRECIATION_PER_YEAR = 0.1;

function depreciationFactor(year: number | undefined): number {
  if (year === undefined) return 0.85; // unknown year — assume a few seasons old, not brand new
  const age = Math.max(0, REFERENCE_YEAR - year);
  return Math.max(MIN_DEPRECIATION_FACTOR, 1 - DEPRECIATION_PER_YEAR * age);
}

/** Brand price positioning, relative to a 1.0 "standard OEM" baseline — grounded in real market
 *  reputation (Miura/Honma hand-forged and luxury-priced; Kirkland Signature and Costco/DTC brands
 *  are famously cheap; Titleist/TaylorMade/Callaway/Ping/PXG sit at the premium end of mainstream
 *  OEM retail). Brands not listed fall back to 1.0. */
const HEAD_BRAND_TIER: Record<string, number> = {
  Miura: 1.35,
  Honma: 1.3,
  PXG: 1.3,
  Titleist: 1.15,
  TaylorMade: 1.15,
  Callaway: 1.15,
  Ping: 1.15,
  Cobra: 1.0,
  Mizuno: 1.0,
  Srixon: 1.0,
  Cleveland: 1.0,
  "Tour Edge": 0.75,
  Wilson: 0.75,
};

const SHAFT_BRAND_TIER: Record<string, number> = {
  "LA Golf": 1.3,
  Autoflex: 1.25,
  Fujikura: 1.2,
  Mitsubishi: 1.2,
  "Graphite Design": 1.2,
  Accra: 1.2,
  Oban: 1.15,
  KBS: 1.1,
  "Project X": 1.1,
  Aldila: 1.05,
  Matrix: 1.0,
  "UST Mamiya": 1.0,
  Aerotech: 1.0,
  "True Temper": 0.9,
  "NS Pro": 0.9,
  Grafalloy: 0.9,
};

const BALL_BRAND_TIER: Record<string, number> = {
  Titleist: 1.2,
  Honma: 1.15,
  TaylorMade: 1.1,
  Bridgestone: 1.05,
  Callaway: 1.05,
  Mizuno: 1.0,
  Srixon: 0.95,
  Volvik: 0.9,
  Snell: 0.85,
  OnCore: 0.85,
  Vice: 0.8,
  Maxfli: 0.7,
  Inesis: 0.65,
  Wilson: 0.65,
  Cut: 0.75,
  Pinnacle: 0.6,
  "Kirkland Signature": 0.55,
};

/** Standard-tier, current-year baseline (USD) — component/part price only, not including labor
 *  (see INSTALL_LABOR_USD below). Heads/shafts are per-club; irons/wedges are usually bought as
 *  part of a set, but this prices the marginal single-club cost, matching how the Fitter's
 *  recommendations are always framed per-club. Balls are priced per dozen, how they're actually
 *  sold. Calibrated to real current retail (a stock driver runs $550-650, aftermarket premium wood
 *  shafts run $350-500+, etc.) — these were previously modeled well below real market prices. */
const HEAD_BASE_PRICE: Record<HeadSpec["category"], number> = {
  driver: 550,
  wood: 350,
  hybrid: 280,
  iron: 190,
  wedge: 190,
};

const SHAFT_BASE_PRICE: Record<ShaftSpec["category"], number> = {
  wood: 400,
  iron: 150,
};

const BALL_BASE_PRICE = 50;

/**
 * Flat shop labor for building a new head or shaft onto a club — cutting/trimming the shaft,
 * epoxying the head, gripping, swingweighting. A part swap is never just the part's price; this
 * applies whether the part itself is cheap or expensive, and applies once per club being built.
 * Loft/lie adjustments use their own separate flat fee in topChanges.ts (a bend, not a rebuild).
 */
export const INSTALL_LABOR_USD = 35;

export function estimateHeadPriceUSD(head: HeadSpec): number {
  const tier = HEAD_BRAND_TIER[head.brand] ?? 1.0;
  return Math.round(HEAD_BASE_PRICE[head.category] * tier * depreciationFactor(head.year));
}

export function estimateShaftPriceUSD(shaft: ShaftSpec): number {
  const tier = SHAFT_BRAND_TIER[shaft.brand] ?? 1.0;
  return Math.round(SHAFT_BASE_PRICE[shaft.category] * tier * depreciationFactor(shaft.year));
}

/** Balls don't carry a model year in the catalog (marking/construction doesn't age the way club
 *  tech does) — brand tier alone drives the estimate. */
export function estimateBallPriceUSD(ball: BallSpec): number {
  const tier = BALL_BRAND_TIER[ball.brand] ?? 1.0;
  return Math.round(BALL_BASE_PRICE * tier);
}
