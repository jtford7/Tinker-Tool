import { useCallback, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseClient } from "../lib/supabaseClient";

/** Thin wrapper over Supabase Auth — session state plus sign up/in/out. `user` is null for guests
 *  (the app works fully without signing in; see useSavedSessions), and briefly null while `loading`
 *  is true on first mount before the stored session (if any) has been checked. */
export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = getSupabaseClient();
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  /** Returns an error message, or null on success. Supabase sends a confirmation email by default
   *  for a brand-new address — success here means "request accepted," not necessarily "signed in
   *  immediately," if email confirmation is turned on for the project. */
  const signUp = useCallback(async (email: string, password: string): Promise<string | null> => {
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.signUp({ email, password });
    return error?.message ?? null;
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<string | null> => {
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error?.message ?? null;
  }, []);

  const signOut = useCallback(async (): Promise<void> => {
    const supabase = getSupabaseClient();
    await supabase.auth.signOut();
  }, []);

  return { user, loading, signUp, signIn, signOut };
}
