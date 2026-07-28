import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/** Lazily creates the Supabase client instead of throwing at module load — this module sits at
 *  the top of the import chain (main.tsx -> App.tsx -> data/equipment.ts -> here), so a top-level
 *  throw fires before React ever mounts, leaving a blank page with no visible error at all.
 *  Deferring it into this function means the missing-env-var case only throws when
 *  loadEquipmentCatalog() calls it inside App.tsx's try/catch, which renders a real error screen. */
export function getSupabaseClient(): SupabaseClient {
  if (client) return client;

  const url = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error(
      "Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY. For local dev, copy .env.local.example to .env.local and fill in your Supabase project's URL and publishable (anon) key. For a deployed build, set both as environment variables on the hosting platform — .env.local is gitignored and never ships with the build.",
    );
  }

  // Read-only from the app's perspective — RLS policies on the equipment tables (see
  // supabase/equipment_migration.sql) grant SELECT to everyone and no write access, so this key
  // being public in the client bundle doesn't expose an edit path. Editing the catalog happens in
  // the Supabase Table Editor, not through the app.
  client = createClient(url, anonKey);
  return client;
}
