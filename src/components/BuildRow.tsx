import type { ClubType } from "../types/club";
import { categoryOf } from "../types/club";
import type { ClubBuild, ShaftFlex } from "../types/equipment";
import { HEADS, SHAFTS } from "../data/equipment";
import { EquipmentSelect } from "./EquipmentSelect";
import { CATEGORY_COLOR } from "../lib/categoryColor";

const FLEXES: ShaftFlex[] = ["L", "A", "R", "S", "X"];

interface BuildRowProps {
  club: ClubType;
  build?: ClubBuild;
  onChange: (build: Partial<ClubBuild>) => void;
}

export function BuildRow({ club, build, onChange }: BuildRowProps) {
  const category = categoryOf(club);
  const catColor = CATEGORY_COLOR[category];
  const headOptions = HEADS.filter((h) => h.category === category).map((h) => ({
    id: h.id,
    label: `${h.brand} ${h.model}`,
    iconKind: category,
    iconColor: catColor.hex,
  }));
  const shaftCategory = category === "iron" || category === "wedge" ? "iron" : "wood";
  const shaftOptions = SHAFTS.filter((s) => s.category === shaftCategory).map((s) => ({
    id: s.id,
    label: `${s.brand} ${s.model}`,
    sublabel: `${s.launchProfile}/${s.spinProfile}`,
  }));

  return (
    <div className="grid grid-cols-[3rem_1fr_1fr_4rem_5rem] items-center gap-2 border-b border-zinc-900 py-1.5">
      <span className="font-numeric text-xs text-zinc-400">{club}</span>
      <EquipmentSelect
        options={headOptions}
        value={build?.headId}
        onChange={(id) => onChange({ headId: id })}
        placeholder="Head…"
      />
      <EquipmentSelect
        options={shaftOptions}
        value={build?.shaftId}
        onChange={(id) => onChange({ shaftId: id })}
        placeholder="Shaft…"
      />
      <select
        value={build?.shaftFlex ?? ""}
        onChange={(e) => onChange({ shaftFlex: (e.target.value || undefined) as ShaftFlex })}
        className="rounded border border-zinc-700 bg-zinc-900 px-1 py-1.5 text-xs text-zinc-200"
      >
        <option value="">Flex</option>
        {FLEXES.map((f) => (
          <option key={f} value={f}>
            {f}
          </option>
        ))}
      </select>
      <input
        type="number"
        placeholder="g"
        value={build?.shaftWeightGrams ?? ""}
        onChange={(e) => onChange({ shaftWeightGrams: e.target.valueAsNumber || undefined })}
        className="w-full rounded border border-zinc-700 bg-zinc-900 px-1.5 py-1.5 text-right font-numeric text-xs text-zinc-200"
      />
    </div>
  );
}
