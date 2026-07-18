import { useCallback, useState } from "react";
import type { Session } from "../types/shot";
import { deleteSavedSession, listSavedSessions, saveSession } from "../lib/sessionStorage";

export function useSavedSessions() {
  const [sessions, setSessions] = useState<Session[]>(() => listSavedSessions());

  const save = useCallback((session: Session) => {
    setSessions(saveSession(session));
  }, []);

  const remove = useCallback((id: string) => {
    setSessions(deleteSavedSession(id));
  }, []);

  return { sessions, save, remove };
}
