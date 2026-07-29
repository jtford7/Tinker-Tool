import { useCallback, useState } from "react";

const STORAGE_KEY = "tinker-tool-handicap-index";

function readStored(): number | undefined {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return undefined;
    const n = Number(raw);
    return Number.isFinite(n) ? n : undefined;
  } catch {
    return undefined;
  }
}

/** Optional handicap index the golfer gives during the "Start Tinkering" intake — undefined means
 *  they skipped it. Feeds the default handicap bracket on the Fitting Targets panel (see
 *  FittingTargetsSection) so that profile doesn't need re-entering there too. */
export function useHandicapIndex() {
  const [handicapIndex, setHandicapIndexState] = useState<number | undefined>(readStored);

  const setHandicapIndex = useCallback((n: number | undefined) => {
    setHandicapIndexState(n);
    try {
      if (n === undefined) localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, String(n));
    } catch {
      // ignore write failures (private browsing, storage full)
    }
  }, []);

  return { handicapIndex, setHandicapIndex };
}
