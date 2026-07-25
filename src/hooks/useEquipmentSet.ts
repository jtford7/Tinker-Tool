import { useCallback, useState } from "react";
import type { ClubType } from "../types/club";
import type { BagEquipment, ClubBuild, EquipmentSet } from "../types/equipment";

function blankBag(): BagEquipment {
  return { builds: {} };
}

export function useEquipmentSet() {
  const [equipment, setEquipment] = useState<EquipmentSet>({
    current: blankBag(),
    candidate: blankBag(),
  });

  const updateBuild = useCallback(
    (bag: "current" | "candidate", club: ClubType, build: Partial<ClubBuild>) => {
      setEquipment((eq) => ({
        ...eq,
        [bag]: {
          ...eq[bag],
          builds: {
            ...eq[bag].builds,
            [club]: { ...eq[bag].builds[club], ...build },
          },
        },
      }));
    },
    [],
  );

  const setBall = useCallback((bag: "current" | "candidate", ballId: string) => {
    setEquipment((eq) => ({ ...eq, [bag]: { ...eq[bag], ballId } }));
  }, []);

  /** Copies one build onto every club in `clubs` — e.g. "match the rest of the irons/wedges to
   *  this one." A one-time copy, not a live link: each club can still be edited individually
   *  afterward without re-triggering or undoing the bulk apply. */
  const applyBuildToClubs = useCallback(
    (bag: "current" | "candidate", clubs: ClubType[], build: ClubBuild) => {
      setEquipment((eq) => ({
        ...eq,
        [bag]: {
          ...eq[bag],
          builds: {
            ...eq[bag].builds,
            ...Object.fromEntries(clubs.map((c) => [c, { ...build }])),
          },
        },
      }));
    },
    [],
  );

  return { equipment, setEquipment, updateBuild, setBall, applyBuildToClubs };
}
