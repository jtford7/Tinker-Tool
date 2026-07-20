import { useCallback, useState } from "react";

export type Handedness = "right" | "left";

const STORAGE_KEY = "tinker-tool-handedness";

function readStored(): Handedness {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw === "left" ? "left" : "right";
  } catch {
    return "right";
  }
}

/** Directional words like "left"/"right" in TrackMan-style data (spin axis, curve, face/path)
 *  describe the fade side vs draw side of a shot — for a left-handed golfer that's the mirror
 *  image of a right-handed golfer's. The underlying signed numbers aren't touched (any sign-vs-sign
 *  comparison in the analysis engine is handedness-agnostic already); only literal "left"/"right"
 *  copy in the UI needs to flip. */
export function useHandedness() {
  const [handedness, setHandednessState] = useState<Handedness>(readStored);

  const setHandedness = useCallback((h: Handedness) => {
    setHandednessState(h);
    try {
      localStorage.setItem(STORAGE_KEY, h);
    } catch {
      // ignore write failures (private browsing, storage full)
    }
  }, []);

  const toggle = useCallback(() => {
    setHandedness(handedness === "right" ? "left" : "right");
  }, [handedness, setHandedness]);

  return { handedness, setHandedness, toggle };
}
