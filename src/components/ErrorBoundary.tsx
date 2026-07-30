import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/** Catches render/chunk-load errors from the lazy-loaded pages and modals (see App.tsx) so a
 *  failed dynamic import — a flaky connection mid-navigation, or a stale cached page after a
 *  deploy ships new chunk hashes — shows a real retry message instead of a blank white screen.
 *  Must be a class component; React only supports error boundaries this way. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Render error caught by ErrorBoundary:", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      // A stale client after a new deploy is the most common real-world cause here — the chunk
      // hash it's asking for no longer exists on the server. Reloading picks up the new build.
      return (
        <div className="flex min-h-[50vh] items-center justify-center p-6">
          <div className="max-w-sm text-center">
            <div className="mb-3 font-mono text-xs font-semibold uppercase tracking-wide text-[#b3261e]">
              Something went wrong
            </div>
            <p className="mb-4 text-sm text-[rgba(28,27,24,0.6)]">
              This page failed to load — often fixed by refreshing, especially right after an
              update. Your data is safe; it's saved locally.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded px-4 py-2 text-sm font-semibold text-white"
              style={{ background: "var(--cat-driver)" }}
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
