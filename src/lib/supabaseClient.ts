import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error(
    "Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY — copy .env.local.example to .env.local and fill in your Supabase project's URL and publishable (anon) key.",
  );
}

/** Read-only from the app's perspective — RLS policies on the equipment tables (see
 *  supabase/equipment_migration.sql) grant SELECT to everyone and no write access, so this key
 *  being public in the client bundle doesn't expose an edit path. Editing the catalog happens in
 *  the Supabase Table Editor, not through the app. */
export const supabase = createClient(url, anonKey);
