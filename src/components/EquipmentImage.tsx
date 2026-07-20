import { useState } from "react";
import { ClubSilhouette, type SilhouetteKind } from "./icons/ClubSilhouette";

interface EquipmentImageProps {
  /** The equipment item's id — looks for /equipment-images/<id>.png (then .jpg, .webp). */
  id: string;
  fallbackKind: SilhouetteKind;
  fallbackColor: string;
  size?: number;
}

const EXTENSIONS = ["png", "jpg", "webp"];

/** Real product photo when one has been dropped into /public/equipment-images/, falling back to
 *  the generic silhouette icon (never a hotlinked manufacturer image — see that folder's README). */
export function EquipmentImage({ id, fallbackKind, fallbackColor, size = 24 }: EquipmentImageProps) {
  const [attempt, setAttempt] = useState(0);

  if (attempt >= EXTENSIONS.length) {
    return <ClubSilhouette kind={fallbackKind} color={fallbackColor} size={size} />;
  }

  return (
    <img
      src={`/equipment-images/${id}.${EXTENSIONS[attempt]}`}
      alt=""
      width={size}
      height={size}
      className="shrink-0 rounded-sm object-contain"
      style={{ width: size, height: size }}
      onError={() => setAttempt((a) => a + 1)}
    />
  );
}
