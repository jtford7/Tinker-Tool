import { getSupabaseClient } from "../lib/supabaseClient";
import { spinProfileFromTorque, type BallSpec, type HeadSpec, type ShaftSpec } from "../types/equipment";

// Populated once by loadEquipmentCatalog() before the app renders (see App.tsx) — every consumer
// of these arrays (analysis, template, and fitter code, none of which is async-aware) assumes
// they're already filled in by the time it runs, same as when this data came from static JSON.
export let HEADS: HeadSpec[] = [];
export let SHAFTS: ShaftSpec[] = [];
export let BALLS: BallSpec[] = [];

interface HeadRow {
  id: string;
  brand: string;
  model: string;
  category: HeadSpec["category"];
  tier: HeadSpec["tier"];
  year: number | null;
  msrp_usd: number | null;
  loft_options: number[] | null;
  image: string | null;
  spin_tendency: HeadSpec["spinTendency"] | null;
  launch_tendency: HeadSpec["launchTendency"] | null;
  forgiveness: HeadSpec["forgiveness"] | null;
  workability: HeadSpec["workability"] | null;
  description: string | null;
  data_confidence: HeadSpec["dataConfidence"] | null;
}

interface ShaftRow {
  id: string;
  brand: string;
  model: string;
  category: ShaftSpec["category"];
  year: number | null;
  msrp_usd: number | null;
  flex_options: ShaftSpec["flexOptions"];
  weight_min_g: number;
  weight_max_g: number;
  torque_min_deg: number;
  torque_max_deg: number;
  launch_profile: ShaftSpec["launchProfile"];
  spin_profile: ShaftSpec["spinProfile"];
  image: string | null;
  description: string | null;
  data_confidence: ShaftSpec["dataConfidence"] | null;
}

interface BallRow {
  id: string;
  brand: string;
  model: string;
  compression: number | null;
  driver_spin_tendency: BallSpec["driverSpinTendency"];
  short_game_spin_tendency: BallSpec["shortGameSpinTendency"];
  image: string | null;
  description: string | null;
  data_confidence: BallSpec["dataConfidence"] | null;
}

function headFromRow(r: HeadRow): HeadSpec {
  return {
    id: r.id,
    brand: r.brand,
    model: r.model,
    category: r.category,
    tier: r.tier,
    year: r.year ?? undefined,
    msrpUSD: r.msrp_usd ?? undefined,
    loftOptions: r.loft_options ?? undefined,
    image: r.image ?? undefined,
    spinTendency: r.spin_tendency ?? undefined,
    launchTendency: r.launch_tendency ?? undefined,
    forgiveness: r.forgiveness ?? undefined,
    workability: r.workability ?? undefined,
    description: r.description ?? undefined,
    dataConfidence: r.data_confidence ?? undefined,
  };
}

function shaftFromRow(r: ShaftRow): ShaftSpec {
  const torqueRangeDeg: [number, number] = [r.torque_min_deg, r.torque_max_deg];
  return {
    id: r.id,
    brand: r.brand,
    model: r.model,
    category: r.category,
    year: r.year ?? undefined,
    msrpUSD: r.msrp_usd ?? undefined,
    flexOptions: r.flex_options,
    weightRangeGrams: [r.weight_min_g, r.weight_max_g],
    torqueRangeDeg,
    launchProfile: r.launch_profile,
    // Derived from torque, not read off the row — see spinProfileFromTorque for why: a hand-set
    // column can silently disagree with the torque spec sitting right next to it, a derived value
    // never can.
    spinProfile: spinProfileFromTorque(r.category, torqueRangeDeg),
    image: r.image ?? undefined,
    description: r.description ?? undefined,
    dataConfidence: r.data_confidence ?? undefined,
  };
}

function ballFromRow(r: BallRow): BallSpec {
  return {
    id: r.id,
    brand: r.brand,
    model: r.model,
    compression: r.compression ?? undefined,
    driverSpinTendency: r.driver_spin_tendency,
    shortGameSpinTendency: r.short_game_spin_tendency,
    image: r.image ?? undefined,
    description: r.description ?? undefined,
    dataConfidence: r.data_confidence ?? undefined,
  };
}

const CACHE_KEY = "tinker-tool-equipment-catalog-cache";

interface CatalogCache {
  heads: HeadSpec[];
  shafts: ShaftSpec[];
  balls: BallSpec[];
  cachedAt: string;
}

function writeCache() {
  try {
    const cache: CatalogCache = { heads: HEADS, shafts: SHAFTS, balls: BALLS, cachedAt: new Date().toISOString() };
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // ignore write failures (private browsing, storage full) — the cache is a nice-to-have
    // fallback, not something the fetch itself depends on.
  }
}

function readCache(): CatalogCache | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CatalogCache;
    return Array.isArray(parsed.heads) && Array.isArray(parsed.shafts) && Array.isArray(parsed.balls) ? parsed : null;
  } catch {
    return null;
  }
}

/** Fetches the equipment catalog from Supabase and populates HEADS/SHAFTS/BALLS in place — called
 *  once at app startup (see App.tsx), which gates rendering until this resolves. On a successful
 *  fetch, also caches the result to localStorage; on a failed fetch, falls back to that cache
 *  instead of blocking the whole app on a flaky connection (returning `usingCache: true` so the
 *  caller can show a "may be out of date" notice rather than pretending it's live data). Only
 *  throws when the fetch fails AND there's no cache to fall back to — every recommendation/
 *  template/analysis feature genuinely needs this data to be real, cached or not. */
export async function loadEquipmentCatalog(): Promise<{ usingCache: boolean; cachedAt?: string }> {
  try {
    const supabase = getSupabaseClient();
    const [headsRes, shaftsRes, ballsRes] = await Promise.all([
      supabase.from("heads").select("*").order("brand").order("model"),
      supabase.from("shafts").select("*").order("brand").order("model"),
      supabase.from("balls").select("*").order("brand").order("model"),
    ]);

    if (headsRes.error) throw new Error(`Loading heads: ${headsRes.error.message}`);
    if (shaftsRes.error) throw new Error(`Loading shafts: ${shaftsRes.error.message}`);
    if (ballsRes.error) throw new Error(`Loading balls: ${ballsRes.error.message}`);

    HEADS = (headsRes.data as HeadRow[]).map(headFromRow);
    SHAFTS = (shaftsRes.data as ShaftRow[]).map(shaftFromRow);
    BALLS = (ballsRes.data as BallRow[]).map(ballFromRow);
    writeCache();
    return { usingCache: false };
  } catch (e) {
    const cache = readCache();
    if (!cache) throw e;
    HEADS = cache.heads;
    SHAFTS = cache.shafts;
    BALLS = cache.balls;
    return { usingCache: true, cachedAt: cache.cachedAt };
  }
}

export function findHead(id?: string): HeadSpec | undefined {
  return HEADS.find((h) => h.id === id);
}

export function findShaft(id?: string): ShaftSpec | undefined {
  return SHAFTS.find((s) => s.id === id);
}

export function findBall(id?: string): BallSpec | undefined {
  return BALLS.find((b) => b.id === id);
}
