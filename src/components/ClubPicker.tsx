import { useState } from "react";
import { CLUB_TYPES, categoryOf, clubMatchesFocus, type ClubType, type FittingFocus } from "../types/club";
import { CATEGORY_COLOR } from "../lib/categoryColor";

interface ClubPickerProps {
  existing: ClubType[];
  fittingFocus: FittingFocus;
  onAdd: (club: ClubType) => void;
}

export function ClubPicker({ existing, fittingFocus, onAdd }: ClubPickerProps) {
  const [showAll, setShowAll] = useState(fittingFocus === "full-bag");
  const notAdded = CLUB_TYPES.filter((c) => !existing.includes(c));
  const inFocus = notAdded.filter((c) => clubMatchesFocus(c, fittingFocus));
  const available = showAll ? notAdded : inFocus;
  const hiddenCount = notAdded.length - inFocus.length;

  return (
    <div className="mb-4">
    <div className="flex flex-wrap gap-1.5">
      {available.map((club) => {
        const color = CATEGORY_COLOR[categoryOf(club)].hex;
        return (
          <button
            key={club}
            type="button"
            onClick={() => onAdd(club)}
            className="rounded border border-[#e5e2dc] px-2 py-1 font-numeric text-xs text-[rgba(28,27,24,0.7)] transition-colors hover:text-white"
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = color;
              e.currentTarget.style.borderColor = color;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "";
              e.currentTarget.style.borderColor = "";
            }}
          >
            + {club}
          </button>
        );
      })}
    </div>
      {!showAll && hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="mt-1.5 text-xs text-[rgba(28,27,24,0.5)] underline underline-offset-2"
        >
          Show {hiddenCount} more outside your fitting focus
        </button>
      )}
    </div>
  );
}
