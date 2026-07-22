import { useMemo, useState } from "react";
import { EquipmentImage } from "./EquipmentImage";
import type { SilhouetteKind } from "./icons/ClubSilhouette";

interface Option {
  id: string;
  label: string;
  sublabel?: string;
  description?: string;
  iconKind?: SilhouetteKind;
  iconColor?: string;
}

interface EquipmentSelectProps {
  options: Option[];
  value?: string;
  onChange: (id: string | undefined) => void;
  placeholder: string;
}

export function EquipmentSelect({ options, value, onChange, placeholder }: EquipmentSelectProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) => o.label.toLowerCase().includes(q) || o.sublabel?.toLowerCase().includes(q),
    );
  }, [options, query]);

  const selected = options.find((o) => o.id === value);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-1.5 rounded border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-left text-xs text-zinc-200 hover:border-zinc-500"
      >
        {selected?.iconKind && (
          <EquipmentImage id={selected.id} fallbackKind={selected.iconKind} fallbackColor={selected.iconColor ?? "#898781"} size={18} />
        )}
        {selected ? selected.label : <span className="text-zinc-500">{placeholder}</span>}
      </button>
      {open && (
        <div className="absolute z-10 mt-1 w-80 max-w-[90vw] rounded border border-zinc-700 bg-zinc-900 shadow-lg">
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search…"
            className="w-full border-b border-zinc-700 bg-transparent px-2 py-1.5 text-xs text-zinc-200 focus:outline-none"
          />
          <div className="max-h-64 overflow-y-auto">
            <button
              type="button"
              onClick={() => {
                onChange(undefined);
                setOpen(false);
                setQuery("");
              }}
              className="block w-full px-2 py-1.5 text-left text-xs italic text-zinc-500 hover:bg-zinc-800"
            >
              I don't know
            </button>
            {filtered.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => {
                  onChange(o.id);
                  setOpen(false);
                  setQuery("");
                }}
                className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-xs text-zinc-200 hover:bg-purple-950"
              >
                {o.iconKind && (
                  <EquipmentImage id={o.id} fallbackKind={o.iconKind} fallbackColor={o.iconColor ?? "#898781"} size={28} />
                )}
                <span className="min-w-0">
                  <span className="block">
                    {o.label}
                    {o.sublabel && <span className="ml-1 text-zinc-500">{o.sublabel}</span>}
                  </span>
                  {o.description && (
                    <span className="mt-0.5 block text-[10px] leading-snug text-zinc-500">{o.description}</span>
                  )}
                </span>
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="px-2 py-2 text-xs text-zinc-600">No matches</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
