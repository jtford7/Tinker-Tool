import { getSupabaseClient } from "../lib/supabaseClient";
import type { BallSpec, HeadSpec, ShaftSpec } from "../types/equipment";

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
  };
}

function shaftFromRow(r: ShaftRow): ShaftSpec {
  return {
    id: r.id,
    brand: r.brand,
    model: r.model,
    category: r.category,
    year: r.year ?? undefined,
    msrpUSD: r.msrp_usd ?? undefined,
    flexOptions: r.flex_options,
    weightRangeGrams: [r.weight_min_g, r.weight_max_g],
    torqueRangeDeg: [r.torque_min_deg, r.torque_max_deg],
    launchProfile: r.launch_profile,
    spinProfile: r.spin_profile,
    image: r.image ?? undefined,
    description: r.description ?? undefined,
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
  };
}

/** Fetches the equipment catalog from Supabase and populates HEADS/SHAFTS/BALLS in place — called
 *  once at app startup (see App.tsx), which gates rendering until this resolves. Throws on failure
 *  rather than silently falling back to an empty catalog, since every recommendation/template/
 *  analysis feature depends on this data being real. */
export async function loadEquipmentCatalog(): Promise<void> {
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
