/** Whether this tab was opened as the "View sample dashboard" popout (?demo=1) rather than the
 *  user's own session — checked once on mount to seed initial state, not watched afterward. Kept
 *  as a plain URL flag (no write-back into localStorage) so opening it never touches the real
 *  session in another tab. */
export function isDemoTab(): boolean {
  return new URLSearchParams(window.location.search).get("demo") === "1";
}
