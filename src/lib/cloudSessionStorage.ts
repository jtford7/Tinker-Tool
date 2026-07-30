import { getSupabaseClient } from "./supabaseClient";
import type { Session } from "../types/shot";

interface SavedSessionRow {
  data: Session;
}

/** Cloud counterpart to sessionStorage.ts's localStorage functions — same shape of operations
 *  (list/save/delete), but reading and writing the `saved_sessions` table instead. RLS scopes every
 *  row to `user_id`, so these still take the caller's user id explicitly rather than trusting the
 *  client to only ever query its own rows — the query would just return nothing for a mismatched id,
 *  but being explicit keeps the intent visible at each call site. */
export async function listSavedSessionsCloud(userId: string): Promise<Session[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("saved_sessions")
    .select("data")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });
  if (error) throw new Error(`Loading saved sessions: ${error.message}`);
  return ((data ?? []) as SavedSessionRow[]).map((row) => row.data);
}

export async function saveSessionCloud(userId: string, session: Session): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from("saved_sessions")
    .upsert({ id: session.id, user_id: userId, data: session, updated_at: new Date().toISOString() });
  if (error) throw new Error(`Saving session: ${error.message}`);
}

export async function deleteSavedSessionCloud(userId: string, id: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from("saved_sessions").delete().eq("id", id).eq("user_id", userId);
  if (error) throw new Error(`Deleting session: ${error.message}`);
}
