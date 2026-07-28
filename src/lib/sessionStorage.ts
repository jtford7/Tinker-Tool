import type { Session } from "../types/shot";

const STORAGE_KEY = "tinker-tool-sessions";

export function listSavedSessions(): Session[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Session[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Returns whether the write actually landed — localStorage.setItem can throw (quota exceeded,
 *  private-browsing restrictions in some browsers) and previously did so uncaught, which aborted
 *  the click handler silently: the button still looked like it worked (nothing visibly failed) but
 *  nothing was ever appended to the saved list. Callers now get a real success/failure signal
 *  instead of assuming the write landed. */
function writeAll(sessions: Session[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    return true;
  } catch {
    return false;
  }
}

/** Upserts by session id — saving the same session again (e.g. after edits) updates it in place.
 *  Returns the resulting list plus whether the write actually succeeded; on failure the returned
 *  list still reflects the attempted change in memory, but it wasn't persisted, so treat a
 *  `saved: false` result as "nothing was actually saved," not as new data to display. */
export function saveSession(session: Session): { sessions: Session[]; saved: boolean } {
  const existing = listSavedSessions();
  const idx = existing.findIndex((s) => s.id === session.id);
  const next = idx === -1 ? [...existing, session] : existing.map((s, i) => (i === idx ? session : s));
  const saved = writeAll(next);
  return { sessions: saved ? next : existing, saved };
}

export function deleteSavedSession(id: string): Session[] {
  const next = listSavedSessions().filter((s) => s.id !== id);
  writeAll(next);
  return next;
}
