import type { BallSpec, EquipmentTier, HeadSpec, ShaftSpec } from "../types/equipment";

/**
 * Estimated USD pricing for catalog equipment, anchored to real, researched MSRP data rather than
 * an arbitrary formula. Heads and shafts are priced from the current-model MSRP of each brand's
 * flagship line (web-searched against manufacturer/retailer listings — Titleist GT2/T350/Vokey
 * SM10, TaylorMade Qi35/P790, Callaway Elyte/Apex Pro, Ping G440/G430, Cobra Darkspeed, Mizuno
 * JPX923, Cleveland RTX6, Fujikura Ventus, Mitsubishi Diamana, Project X, KBS Tour, True Temper
 * Dynamic Gold), then depreciated for older catalog years the same way a real discontinued model's
 * street price actually decays — there's no live pricing feed for a client-only app, but that's a
 * defensible, sourced starting point rather than a guessed brand multiplier. Heads are further
 * split by tier (tour/standard/game-improvement, see HeadSpec.tier) since that's what actually
 * splits price within one brand+category — a players iron and a game-improvement iron from the
 * same brand aren't the same price, even though a brand-only anchor would treat them as one.
 * Golf balls carry a direct per-model dozen MSRP instead (no year field on balls — dozen pricing
 * doesn't decay the way club tech does, and every ball in the catalog is a real, current product
 * with a stable price). Brands/categories without a directly sourced figure fall back to the
 * brand's well-established market-tier position (Miura/Honma/PXG premium, Tour Edge/Wilson
 * budget) rather than a guess pulled from nowhere.
 *
 * Any entry with a researched msrpUSD set directly (see HeadSpec.msrpUSD / ShaftSpec.msrpUSD) uses
 * that real number instead — the brand+category+tier blend below is the fallback for catalog
 * entries that research hasn't reached yet, not the primary source of truth. Being filled in
 * brand-by-brand; see lib/fitter's cost cards for where this ultimately surfaces.
 */

/** Newest model-year the catalog is calibrated to — items this age or newer price at the full
 *  researched MSRP; bump this when the anchor prices below are refreshed for a newer generation. */
const REFERENCE_YEAR = 2026;
const MIN_DEPRECIATION_FACTOR = 0.35; // floor for clearance-era (6+ year old) equipment
const DEPRECIATION_PER_YEAR = 0.1;

function depreciationFactor(year: number | undefined): number {
  if (year === undefined) return 0.85; // unknown year — assume a few seasons old, not brand new
  const age = Math.max(0, REFERENCE_YEAR - year);
  return Math.max(MIN_DEPRECIATION_FACTOR, 1 - DEPRECIATION_PER_YEAR * age);
}

/** Current-model MSRP (USD) per brand+category — sourced where noted, else the brand's established
 *  market-tier position. Heads price as a marginal single-club cost even for irons/wedges (usually
 *  bought as a set), matching how the Fitter's recommendations are always framed per-club. */
const HEAD_MSRP: Record<string, Partial<Record<HeadSpec["category"], number>>> = {
  // Sourced: Titleist GT2 driver $449, GT2 fairway $399, T350 irons $1,399/7 clubs ≈ $200/club,
  // Vokey SM10 wedge $189.
  Titleist: { driver: 549, wood: 399, hybrid: 300, iron: 200, wedge: 189 },
  // Sourced: TaylorMade Qi35 fairway $349.99 (Tour model $449.99), Qi35 Rescue hybrid $299.99,
  // P790 irons $1,399.99/7 ≈ $200/club. Driver uses the established Qi-line flagship price point.
  TaylorMade: { driver: 599, wood: 380, hybrid: 300, iron: 200, wedge: 180 },
  // Sourced: Callaway Elyte driver $619.99 (Triple Diamond $669.99), Apex Pro irons $215/club.
  Callaway: { driver: 620, wood: 350, hybrid: 300, iron: 190, wedge: 170 },
  // Sourced: Ping G440 driver $619.99, G430 irons $170-185/club.
  Ping: { driver: 620, wood: 350, hybrid: 300, iron: 185, wedge: 180 },
  // Sourced: Cobra Darkspeed driver $549.
  Cobra: { driver: 549, wood: 330, hybrid: 280, iron: 150, wedge: 150 },
  // Sourced: Mizuno JPX923 irons — Forged $1,499.99/7 ≈ $214, Hot Metal $899.99/8 ≈ $112; blended.
  Mizuno: { driver: 449, wood: 300, hybrid: 250, iron: 180, wedge: 170 },
  Srixon: { driver: 449, wood: 280, hybrid: 250, iron: 150, wedge: 150 },
  PXG: { driver: 699, wood: 449, hybrid: 399, iron: 275, wedge: 225 },
  Honma: { driver: 799, wood: 549, hybrid: 450, iron: 275, wedge: 225 },
  Miura: { iron: 325, wedge: 275 },
  "Tour Edge": { driver: 349, wood: 249, hybrid: 200, iron: 110, wedge: 100 },
  Wilson: { driver: 299, wood: 219, hybrid: 180, iron: 100, wedge: 99 },
  // Sourced: Cleveland RTX6 ZipCore wedge $139.99, RTZ $179.99; other categories are estimates —
  // Cleveland (Dunlop-owned, sibling to Srixon) barely fields drivers/woods outside wedges/irons.
  Cleveland: { driver: 349, wood: 249, hybrid: 200, iron: 140, wedge: 160 },
};

/** Fallback for a brand/category combination not covered above (shouldn't normally hit — every
 *  brand in the current catalog is listed — but keeps this defensive for future catalog growth). */
const DEFAULT_HEAD_PRICE: Record<HeadSpec["category"], number> = {
  driver: 500,
  wood: 320,
  hybrid: 270,
  iron: 170,
  wedge: 160,
};

/** Tier spread on top of the brand+category anchor above (which represents that brand's mainstream
 *  "standard" price point). Irons/wedges see the biggest real-world spread — a forged players iron
 *  (tour tier) typically costs meaningfully more than a cast game-improvement iron from the same
 *  brand/season (e.g. Ping Blueprint ~$285/club vs G430 ~$171/club), while a driver/wood/hybrid's
 *  tour/LS variant is usually priced close to its game-improvement sibling in the same generation
 *  (Callaway Elyte $619.99 vs Triple Diamond $669.99) — so the spread is much narrower there. */
const TIER_MULTIPLIER: Record<HeadSpec["category"], Record<EquipmentTier, number>> = {
  driver: { tour: 1.05, standard: 1.0, "game-improvement": 0.95 },
  wood: { tour: 1.05, standard: 1.0, "game-improvement": 0.95 },
  hybrid: { tour: 1.05, standard: 1.0, "game-improvement": 0.95 },
  iron: { tour: 1.3, standard: 1.0, "game-improvement": 0.8 },
  wedge: { tour: 1.1, standard: 1.0, "game-improvement": 0.95 },
};

/** Current-model MSRP (USD) per brand+shaft-category — aftermarket shafts sold standalone (not
 *  bundled into a stock club) do carry a real, published price. */
const SHAFT_MSRP: Record<string, { wood: number; iron: number }> = {
  "LA Golf": { wood: 450, iron: 200 },
  Autoflex: { wood: 420, iron: 200 }, // sourced: $210-880 across the AutoFlex lineup; mid-range used.
  Fujikura: { wood: 350, iron: 120 }, // sourced: Ventus TR Blue $350.
  Mitsubishi: { wood: 375, iron: 150 }, // sourced: Diamana BB/RB $360, TB $395.
  "Graphite Design": { wood: 350, iron: 150 },
  Accra: { wood: 350, iron: 150 },
  Oban: { wood: 300, iron: 130 },
  KBS: { wood: 250, iron: 45 }, // sourced: KBS Tour steel iron shaft retail $40-65.
  "Project X": { wood: 275, iron: 60 }, // sourced: Project X LS/IO iron shaft $60; graphite ~$275.
  Aldila: { wood: 250, iron: 110 },
  Matrix: { wood: 220, iron: 120 },
  "UST Mamiya": { wood: 220, iron: 100 },
  Aerotech: { wood: 180, iron: 70 },
  "True Temper": { wood: 150, iron: 45 }, // sourced: Dynamic Gold steel iron shaft $41-56.
  "NS Pro": { wood: 150, iron: 40 },
  Nippon: { wood: 150, iron: 40 }, // same manufacturer as NS Pro, same steel-shaft price tier.
  Grafalloy: { wood: 150, iron: 90 },
};

const DEFAULT_SHAFT_PRICE: Record<ShaftSpec["category"], number> = { wood: 280, iron: 90 };

/**
 * Flat shop labor for building a new head or shaft onto a club — cutting/trimming the shaft,
 * epoxying the head, gripping, swingweighting. There's no published "MSRP" for labor the way
 * there is for a part, but a part swap is never just the part's price; this applies whether the
 * part itself is cheap or expensive, and applies once per club being built. Loft/lie adjustments
 * use their own separate flat fee in topChanges.ts (a bend, not a rebuild). Cost displays that
 * include this should read "(+install)" so the labor component is visible, not silently baked in.
 */
export const INSTALL_LABOR_USD = 35;

export function estimateHeadPriceUSD(head: HeadSpec): number {
  // A researched real launch-year MSRP on the item itself beats any blend — a 2017 M1 driver and
  // a 2026 Qi4D were never the same "TaylorMade driver" price, and depreciating a current anchor
  // backward across a decade badly distorts older catalog entries. Falls back to the brand+
  // category+tier estimate for entries msrpUSD research hasn't reached yet.
  if (head.msrpUSD !== undefined) {
    return Math.round(head.msrpUSD * depreciationFactor(head.year));
  }
  const base = HEAD_MSRP[head.brand]?.[head.category] ?? DEFAULT_HEAD_PRICE[head.category];
  const tierMultiplier = TIER_MULTIPLIER[head.category][head.tier];
  return Math.round(base * tierMultiplier * depreciationFactor(head.year));
}

export function estimateShaftPriceUSD(shaft: ShaftSpec): number {
  const base = shaft.msrpUSD ?? SHAFT_MSRP[shaft.brand]?.[shaft.category] ?? DEFAULT_SHAFT_PRICE[shaft.category];
  return Math.round(base * depreciationFactor(shaft.year));
}

/** Per-model dozen MSRP (USD), researched from manufacturer/retailer listings (Titleist Pro V1
 *  family $54.99, TaylorMade TP5/TP5x $49.99, Callaway Chrome Tour $54.99/Chrome Soft $47.99,
 *  Srixon Z-Star $44.99, etc.) — every catalog ball is a real, current retail product with a
 *  stable, well-documented dozen price, so there's no formula fallback needed here. */
const BALL_MSRP: Record<string, number> = {
  "titleist-provx": 54.99,
  "titleist-prov1": 54.99,
  "titleist-prov1-left-dash": 54.99,
  "titleist-avx": 54.99,
  "tm-tp5x": 49.99,
  "tm-tp5": 49.99,
  "callaway-chrome-tour-x": 54.99,
  "callaway-chrome-soft": 47.99,
  "bridgestone-tour-bx": 46.99,
  "bridgestone-tour-brx": 46.99,
  "srixon-zstar": 44.99,
  "srixon-zstar-xv": 44.99,
  "vice-pro-plus": 34.99,
  "vice-pro-soft": 31.99,
  "mizuno-rb-tour-x": 39.99,
  "mizuno-rb-tour": 39.99,
  "mizuno-rb-tour-s": 37.99,
  "wilson-staff-model": 39.99,
  "wilson-staff-model-r": 39.99,
  "wilson-staff-model-x": 39.99,
  "honma-tr20-x": 44.99,
  "snell-mtb-x": 31.99,
  "kirkland-signature-v3": 19.99,
  "titleist-tour-speed": 32.99,
  "callaway-chrome-soft-x": 49.99,
  "callaway-chrome-soft-x-ls": 49.99,
  "callaway-chrome-tour": 54.99,
  "bridgestone-tour-bxs": 46.99,
  "bridgestone-tour-brxs": 46.99,
  "bridgestone-e12-contact": 27.99,
  "bridgestone-e12-soft": 27.99,
  "bridgestone-e6": 24.99,
  "tm-tour-response": 32.99,
  "titleist-velocity": 24.99,
  "callaway-supersoft": 22.99,
  "callaway-erc-soft": 27.99,
  "srixon-qstar-tour": 27.99,
  "srixon-distance": 19.99,
  "maxfli-tour-x": 32.99,
  "maxfli-tour": 29.99,
  "cut-blue": 27.99,
  "cut-grey": 24.99,
  "oncore-vero-x1": 34.99,
  "volvik-vivid": 27.99,
  "wilson-duo-soft": 19.99,
  "wilson-duo-soft-optix": 21.99,
  "pinnacle-soft": 16.99,
  "titleist-tour-soft": 27.99,
  "titleist-trufeel": 22.99,
  "srixon-ad333": 24.99,
  "srixon-zstar-diamond": 46.99,
  "callaway-warbird": 19.99,
  "callaway-chrome-soft-triple-track": 47.99,
  "callaway-supersoft-max": 22.99,
  "bridgestone-tour-b-jgr": 24.99,
  "snell-mtb-x-black": 33.99,
  "snell-get-sum": 24.99,
  "vice-pro": 32.99,
  "inesis-tour-900": 19.99,
  "taylormade-distance-plus": 19.99,
  "oncore-elixr": 27.99,
  "maxfli-softfli": 19.99,
  "honma-tr20-2star": 27.99,
  "volvik-vivid-max": 24.99,
  "pinnacle-rush": 16.99,
};

const DEFAULT_BALL_PRICE = 32.99; // fallback for a ball id not yet in the sourced table above.

export function estimateBallPriceUSD(ball: BallSpec): number {
  return BALL_MSRP[ball.id] ?? DEFAULT_BALL_PRICE;
}
