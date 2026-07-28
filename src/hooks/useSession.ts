import { useCallback, useEffect, useState } from "react";
import type { ClubType } from "../types/club";
import type { Session, ShotEntry, ShotMetrics } from "../types/shot";
import { newShot } from "../lib/newShot";
import { calcSmashFactor, calcSpinLoft } from "../lib/derive";
import { buildSampleSession } from "../lib/sampleSession";
import { isDemoMode } from "../lib/demoMode";

const CURRENT_SESSION_KEY = "tinker-tool-current-session";

function blankSession(): Session {
  return {
    id: crypto.randomUUID(),
    name: "New Session",
    date: new Date().toISOString().slice(0, 10),
    clubs: [],
  };
}

/** The in-progress session the golfer is actively entering/reviewing data for — separate from the
 *  explicit "Saved Sessions" list (History tab), but still persisted so reopening the app resumes
 *  where they left off instead of always starting from a blank prompt. A "See how it works" demo
 *  tab (opened via ?demo=1, see lib/demoMode.ts) is the one exception: it seeds from the fabricated
 *  sample bag instead of localStorage, and never writes its session back — same-origin tabs share
 *  localStorage, so persisting the demo session would leak into / overwrite the golfer's real
 *  in-progress session in their other tab the next time either one reloads. */
function readStoredCurrentSession(): Session {
  if (isDemoMode()) return buildSampleSession();
  try {
    const raw = localStorage.getItem(CURRENT_SESSION_KEY);
    if (!raw) return blankSession();
    const parsed = JSON.parse(raw) as Session;
    return parsed && Array.isArray(parsed.clubs) ? parsed : blankSession();
  } catch {
    return blankSession();
  }
}

export function useSession() {
  const [session, setSession] = useState<Session>(readStoredCurrentSession);

  useEffect(() => {
    if (isDemoMode()) return;
    try {
      localStorage.setItem(CURRENT_SESSION_KEY, JSON.stringify(session));
    } catch {
      // ignore write failures (private browsing, storage full)
    }
  }, [session]);

  const startNewSession = useCallback(() => {
    setSession(blankSession());
  }, []);

  const addClub = useCallback((club: ClubType) => {
    const newId = crypto.randomUUID();
    setSession((s) => {
      if (s.clubs.some((c) => c.club === club)) return s;
      return {
        ...s,
        clubs: [...s.clubs, { id: newId, club, shots: [newShot(club)] }],
      };
    });
    return newId;
  }, []);

  const removeClub = useCallback((clubEntryId: string) => {
    setSession((s) => ({ ...s, clubs: s.clubs.filter((c) => c.id !== clubEntryId) }));
  }, []);

  const addShot = useCallback((clubEntryId: string) => {
    setSession((s) => ({
      ...s,
      clubs: s.clubs.map((c) =>
        c.id === clubEntryId ? { ...c, shots: [...c.shots, newShot(c.club)] } : c,
      ),
    }));
  }, []);

  const removeShot = useCallback((clubEntryId: string, shotId: string) => {
    setSession((s) => ({
      ...s,
      clubs: s.clubs.map((c) =>
        c.id === clubEntryId ? { ...c, shots: c.shots.filter((sh) => sh.id !== shotId) } : c,
      ),
    }));
  }, []);

  /** Updates a single metric field. Ball/club speed cascade into smash factor (unless overridden);
   *  dynamic loft/attack angle cascade into spin loft (unless overridden); editing smash factor or
   *  spin loft directly marks that field overridden so the auto-calc stops clobbering it. */
  const updateShot = useCallback(
    (clubEntryId: string, shotId: string, field: keyof ShotMetrics, value: number) => {
      setSession((s) => ({
        ...s,
        clubs: s.clubs.map((c) =>
          c.id === clubEntryId
            ? {
                ...c,
                shots: c.shots.map((sh) => {
                  if (sh.id !== shotId) return sh;
                  const metrics = { ...sh.metrics, [field]: value };
                  let smashFactorOverridden = sh.smashFactorOverridden;
                  let spinLoftOverridden = sh.spinLoftOverridden;

                  if (field === "smashFactor") smashFactorOverridden = true;
                  if (field === "spinLoft") spinLoftOverridden = true;
                  if (
                    (field === "ballSpeed" || field === "clubSpeed") &&
                    !smashFactorOverridden
                  ) {
                    metrics.smashFactor = calcSmashFactor(metrics.ballSpeed, metrics.clubSpeed);
                  }
                  if (
                    (field === "dynamicLoft" || field === "attackAngle") &&
                    !spinLoftOverridden
                  ) {
                    metrics.spinLoft = calcSpinLoft(metrics.dynamicLoft, metrics.attackAngle);
                  }

                  return { ...sh, metrics, smashFactorOverridden, spinLoftOverridden };
                }),
              }
            : c,
        ),
      }));
    },
    [],
  );

  const resetOverride = useCallback(
    (clubEntryId: string, shotId: string, field: "smashFactor" | "spinLoft") => {
      setSession((s) => ({
        ...s,
        clubs: s.clubs.map((c) =>
          c.id === clubEntryId
            ? {
                ...c,
                shots: c.shots.map((sh) => {
                  if (sh.id !== shotId) return sh;
                  if (field === "smashFactor") {
                    return {
                      ...sh,
                      smashFactorOverridden: false,
                      metrics: {
                        ...sh.metrics,
                        smashFactor: calcSmashFactor(sh.metrics.ballSpeed, sh.metrics.clubSpeed),
                      },
                    };
                  }
                  return {
                    ...sh,
                    spinLoftOverridden: false,
                    metrics: {
                      ...sh.metrics,
                      spinLoft: calcSpinLoft(sh.metrics.dynamicLoft, sh.metrics.attackAngle),
                    },
                  };
                }),
              }
            : c,
        ),
      }));
    },
    [],
  );

  const toggleExcludeShot = useCallback((clubEntryId: string, shotId: string) => {
    setSession((s) => ({
      ...s,
      clubs: s.clubs.map((c) =>
        c.id === clubEntryId
          ? {
              ...c,
              shots: c.shots.map((sh) =>
                sh.id === shotId ? { ...sh, excluded: !sh.excluded } : sh,
              ),
            }
          : c,
      ),
    }));
  }, []);

  const replaceClubShots = useCallback((clubEntryId: string, shots: ShotEntry[]) => {
    setSession((s) => ({
      ...s,
      clubs: s.clubs.map((c) => (c.id === clubEntryId ? { ...c, shots } : c)),
    }));
  }, []);

  const setManualShotCount = useCallback((clubEntryId: string, count: number) => {
    setSession((s) => ({
      ...s,
      clubs: s.clubs.map((c) => (c.id === clubEntryId ? { ...c, manualShotCount: count } : c)),
    }));
  }, []);

  /** Appends shots to an existing club entry (e.g. from a paste-import). */
  const addShotsToClub = useCallback((clubEntryId: string, shots: ShotEntry[]) => {
    setSession((s) => ({
      ...s,
      clubs: s.clubs.map((c) => (c.id === clubEntryId ? { ...c, shots: [...c.shots, ...shots] } : c)),
    }));
  }, []);

  /** Merges imported shots (from a file parser) into the session — appends to an existing club
   *  entry with the same club, or creates a new one. */
  const importShots = useCallback((imports: { club: ClubType; shots: ShotEntry[] }[]) => {
    setSession((s) => {
      let clubs = s.clubs;
      for (const { club, shots } of imports) {
        const existing = clubs.find((c) => c.club === club);
        if (existing) {
          clubs = clubs.map((c) =>
            c.id === existing.id ? { ...c, shots: [...c.shots, ...shots] } : c,
          );
        } else {
          clubs = [...clubs, { id: crypto.randomUUID(), club, shots }];
        }
      }
      return { ...s, clubs };
    });
  }, []);

  return {
    session,
    setSession,
    startNewSession,
    addClub,
    removeClub,
    addShot,
    removeShot,
    updateShot,
    resetOverride,
    toggleExcludeShot,
    replaceClubShots,
    addShotsToClub,
    importShots,
    setManualShotCount,
  };
}
