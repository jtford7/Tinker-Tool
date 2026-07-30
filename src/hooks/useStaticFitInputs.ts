import { useCallback, useState } from "react";

const HEIGHT_KEY = "tinker-tool-height-in";
const WRIST_TO_FLOOR_KEY = "tinker-tool-wrist-to-floor-in";

function readStored(key: string): number | undefined {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return undefined;
    const n = Number(raw);
    return Number.isFinite(n) ? n : undefined;
  } catch {
    return undefined;
  }
}

function writeStored(key: string, n: number | undefined) {
  try {
    if (n === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, String(n));
  } catch {
    // ignore write failures (private browsing, storage full)
  }
}

/** Height and wrist-to-floor (inches) — optional body measurements for the static-fit starting
 *  point (see lib/fitter/staticFit.ts). Unlike ball/budget/handicap (answered fresh per session,
 *  see App.tsx's handleOpenIntake), these describe the golfer's body, not this fitting session, so
 *  they stay sticky across sessions the same way handedness/units do rather than resetting on
 *  "Start Tinkering." */
export function useStaticFitInputs() {
  const [heightIn, setHeightInState] = useState<number | undefined>(() => readStored(HEIGHT_KEY));
  const [wristToFloorIn, setWristToFloorInState] = useState<number | undefined>(() => readStored(WRIST_TO_FLOOR_KEY));

  const setHeightIn = useCallback((n: number | undefined) => {
    setHeightInState(n);
    writeStored(HEIGHT_KEY, n);
  }, []);

  const setWristToFloorIn = useCallback((n: number | undefined) => {
    setWristToFloorInState(n);
    writeStored(WRIST_TO_FLOOR_KEY, n);
  }, []);

  return { heightIn, setHeightIn, wristToFloorIn, setWristToFloorIn };
}
