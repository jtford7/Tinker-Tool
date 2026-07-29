import { useCallback, useState } from "react";

const STORAGE_KEY = "tinker-tool-budget";

function readStored(): number | undefined {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    // No stored value yet (a fresh session) defaults to a real $0 budget, not "no limit" — the
    // golfer has to deliberately raise it or clear the field for "no limit" to apply.
    if (raw === null) return 0;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  } catch {
    return 0;
  }
}

/** Total-spend ceiling the golfer sets during the "Start Tinkering" intake — defaults to $0 for a
 *  fresh session (see readStored above); undefined means the golfer explicitly cleared the field
 *  for "no limit". Recommendation cost cards use this to flag anything that would blow the budget,
 *  same spirit as the rest of the app's cost estimates: a plain, visible check, not a hidden
 *  constraint on what gets recommended in the first place. */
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
