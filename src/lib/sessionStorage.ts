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

function writeAll(sessions: Session[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
}

/** Upserts by session id — saving the same session again (e.g. after edits) updates it in place. */
export function saveSession(session: Session): Session[] {
  const existing = listSavedSessions();
  const idx = existing.findIndex((s) => s.id === session.id);
  const next = idx === -1 ? [...existing, session] : existing.map((s, i) => (i === idx ? session : s));
  writeAll(next);
  return next;
}

export function deleteSavedSession(id: string): Session[] {
  const next = listSavedSessions().filter((s) => s.id !== id);
  writeAll(next);
  return next;
}
