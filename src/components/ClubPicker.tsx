import { CLUB_TYPES, categoryOf, type ClubType } from "../types/club";
import { CATEGORY_COLOR } from "../lib/categoryColor";

interface ClubPickerProps {
  existing: ClubType[];
  onAdd: (club: ClubType) => void;
}

export function ClubPicker({ existing, onAdd }: ClubPickerProps) {
  const available = CLUB_TYPES.filter((c) => !existing.includes(c));

  return (
    <div className="mb-4 flex flex-wrap gap-1.5">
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
  );
}
