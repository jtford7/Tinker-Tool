import { useCallback, useState } from "react";

const STORAGE_KEY = "tinker-tool-budget";

function readStored(): number | undefined {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return undefined;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : undefined;
  } catch {
    return undefined;
  }
}

/** Optional total-spend ceiling the golfer sets during the "Start Tinkering" intake — undefined
 *  means no limit was given. Recommendation cost cards use this to flag anything that would blow
 *  the budget, same spirit as the rest of the app's cost estimates: a plain, visible check, not a
 *  hidden constraint on what gets recommended in the first place. */
export function useBudget() {
  const [budgetUSD, setBudgetState] = useState<number | undefined>(readStored);

  const setBudget = useCallback((n: number | undefined) => {
    setBudgetState(n);
    try {
      if (n === undefined) localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, String(n));
    } catch {
      // ignore write failures (private browsing, storage full)
    }
  }, []);

  return { budgetUSD, setBudget };
}
