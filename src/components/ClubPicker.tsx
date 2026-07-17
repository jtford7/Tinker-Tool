import { CLUB_TYPES, type ClubType } from "../types/club";

interface ClubPickerProps {
  existing: ClubType[];
  onAdd: (club: ClubType) => void;
}

export function ClubPicker({ existing, onAdd }: ClubPickerProps) {
  const available = CLUB_TYPES.filter((c) => !existing.includes(c));

  return (
    <div className="mb-4 flex flex-wrap gap-1.5">
      {available.map((club) => (
        <button
          key={club}
          type="button"
          onClick={() => onAdd(club)}
          className="rounded border border-zinc-700 px-2 py-1 font-numeric text-xs text-zinc-300 hover:border-purple-500 hover:text-purple-300"
        >
          + {club}
        </button>
      ))}
    </div>
  );
}
