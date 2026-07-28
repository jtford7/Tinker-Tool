import { useCallback, useState } from "react";
import { type FittingFocus } from "../types/club";

const STORAGE_KEY = "tinker-tool-fitting-focus";
const VALID: readonly FittingFocus[] = ["driver", "woods", "irons", "wedges", "combo", "full-bag"];

function readStored(): FittingFocus {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return (VALID as readonly string[]).includes(raw ?? "") ? (raw as FittingFocus) : "full-bag";
  } catch {
    return "full-bag";
  }
}

/** Which part of the bag this session is scoped to — chosen on the landing page, persisted across
 *  reloads the same way handedness/units are. Defaults to "full-bag" so existing sessions/behavior
 *  are unaffected until a golfer actively narrows the focus. */
export function useFittingFocus() {
  const [fittingFocus, setFittingFocusState] = useState<FittingFocus>(readStored);

  const setFittingFocus = useCallback((f: FittingFocus) => {
    setFittingFocusState(f);
    try {
      localStorage.setItem(STORAGE_KEY, f);
    } catch {
      // ignore write failures (private browsing, storage full)
    }
  }, []);

  return { fittingFocus, setFittingFocus };
}
