import { useCallback, useState } from "react";

export type UnitSystem = "imperial" | "metric";

const STORAGE_KEY = "tinker-tool-units";

function readStored(): UnitSystem {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw === "metric" ? "metric" : "imperial";
  } catch {
    return "imperial";
  }
}

/** All values are stored internally in imperial units (mph, yards, feet — see types/shot.ts) since
 *  every benchmark/analysis formula is calibrated against those. This hook only controls display:
 *  labels and formatted numbers convert at the boundary, storage never changes. */
export function useUnits() {
  const [units, setUnitsState] = useState<UnitSystem>(readStored);

  const setUnits = useCallback((u: UnitSystem) => {
    setUnitsState(u);
    try {
      localStorage.setItem(STORAGE_KEY, u);
    } catch {
      // ignore write failures (private browsing, storage full)
    }
  }, []);

  const toggle = useCallback(() => {
    setUnits(units === "imperial" ? "metric" : "imperial");
  }, [units, setUnits]);

  return { units, setUnits, toggle };
}
