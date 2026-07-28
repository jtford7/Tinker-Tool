/** Whether this tab was opened as the "See how it works" demo — a real new browser tab (not a
 *  same-tab navigation), so it doesn't share React/session state with wherever the golfer clicked
 *  it from and can't be mistaken for the tab they were actually working in. Detected via a URL
 *  query param rather than app state since a fresh tab boots a fresh app instance with no shared
 *  memory of the tab that opened it — see useSession.ts and App.tsx for how this gates session
 *  persistence and initial routing. */
export function isDemoMode(): boolean {
  try {
    return new URLSearchParams(window.location.search).get("demo") === "1";
  } catch {
    return false;
  }
}

/** URL to open in a new tab for the demo — same origin/path, just flagged. */
export function demoModeUrl(): string {
  return `${window.location.origin}${window.location.pathname}?demo=1`;
}
