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

  return { equipment, setEquipment, updateBuild, setBall };
}
