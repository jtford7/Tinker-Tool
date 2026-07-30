import { useEffect } from "react";

/** Closes a modal on Escape — every modal in this app closes on backdrop click already, but
 *  nothing previously supported the keyboard equivalent, which a screen-reader or keyboard-only
 *  user relies on since they can't click the backdrop at all. */
export function useEscapeKey(onClose: () => void) {
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);
}
