import { useCallback, useState } from "react";
import type { Session } from "../types/shot";
import { deleteSavedSession, listSavedSessions, saveSession } from "../lib/sessionStorage";

export function useSavedSessions() {
  const [sessions, setSessions] = useState<Session[]>(() => listSavedSessions());

  /** Returns whether the save actually persisted — callers should use this to decide whether to
   *  show a success confirmation, rather than assuming the call always lands (see saveSession's
   *  doc comment: localStorage writes can silently fail, e.g. quota exceeded). */
  const save = useCallback((session: Session): boolean => {
    const { sessions: next, saved } = saveSession(session);
    setSessions(next);
    return saved;
  }, []);

  const remove = useCallback((id: string) => {
    setSessions(deleteSavedSession(id));
  }, []);

  return { sessions, save, remove };
}
