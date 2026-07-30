import { useCallback, useEffect, useRef, useState } from "react";
import type { Session } from "../types/shot";
import { deleteSavedSession, listSavedSessions, saveSession } from "../lib/sessionStorage";
import { deleteSavedSessionCloud, listSavedSessionsCloud, saveSessionCloud } from "../lib/cloudSessionStorage";

/** Guest sessions (userId null) persist to localStorage only, exactly as before accounts existed.
 *  Signed-in sessions persist to Supabase instead, scoped to that user by RLS — a real backend
 *  instead of one browser's storage, so History survives a cleared cache or a different device.
 *  On first sign-in with an empty cloud list, any local guest sessions already saved on this
 *  browser are copied up once, so switching to an account doesn't strand existing work. */
export function useSavedSessions(userId: string | null) {
  const [sessions, setSessions] = useState<Session[]>(() => (userId ? [] : listSavedSessions()));
  const [loading, setLoading] = useState(!!userId);
  const migratedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setSessions(listSavedSessions());
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        let cloud = await listSavedSessionsCloud(userId);
        if (cloud.length === 0 && migratedFor.current !== userId) {
          migratedFor.current = userId;
          const local = listSavedSessions();
          if (local.length > 0) {
            await Promise.all(local.map((s) => saveSessionCloud(userId, s).catch(() => {})));
            cloud = await listSavedSessionsCloud(userId);
          }
        }
        if (!cancelled) setSessions(cloud);
      } catch {
        if (!cancelled) setSessions([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  /** Returns whether the save actually persisted — callers should use this to decide whether to
   *  show a success confirmation, rather than assuming the call always lands (localStorage writes
   *  can silently fail, e.g. quota exceeded; cloud writes can fail on a dropped connection). */
  const save = useCallback(
    async (session: Session): Promise<boolean> => {
      if (!userId) {
        const { sessions: next, saved } = saveSession(session);
        setSessions(next);
        return saved;
      }
      try {
        await saveSessionCloud(userId, session);
        setSessions((prev) => {
          const idx = prev.findIndex((s) => s.id === session.id);
          return idx === -1 ? [session, ...prev] : prev.map((s, i) => (i === idx ? session : s));
        });
        return true;
      } catch {
        return false;
      }
    },
    [userId],
  );

  const remove = useCallback(
    async (id: string) => {
      if (!userId) {
        setSessions(deleteSavedSession(id));
        return;
      }
      try {
        await deleteSavedSessionCloud(userId, id);
        setSessions((prev) => prev.filter((s) => s.id !== id));
      } catch {
        // Delete didn't land — leave the list as-is rather than optimistically removing a row
        // that's still really there.
      }
    },
    [userId],
  );

  return { sessions, save, remove, loading };
}
