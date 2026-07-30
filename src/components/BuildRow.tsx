import type { ClubType } from "../types/club";
import { categoryOf, NOMINAL_LOFT } from "../types/club";
import type { ClubBuild, ShaftFlex } from "../types/equipment";
import { HEADS, SHAFTS } from "../data/equipment";
import { EquipmentSelect } from "./EquipmentSelect";
import { CATEGORY_COLOR } from "../lib/categoryColor";

const FLEXES: ShaftFlex[] = ["L", "A", "R", "S", "X"];

interface BuildRowProps {
  club: ClubType;
  build?: ClubBuild;
  onChange: (build: Partial<ClubBuild>) => void;
  /** When provided, shows a "Apply to all X" link that copies this row's current build onto a
   *  group of other clubs (e.g. the rest of the irons/wedges) — a one-time copy, not a live sync,
   *  so each club stays individually editable afterward. */
  onApplyToGroup?: () => void;
  groupLabel?: string;
}

/** Stacks to a labeled mini-card below `sm` (a fixed 5-column grid can't fit a phone width
 *  without horizontal scroll — and scroll containers clip absolutely-positioned dropdown
 *  panels by the CSS overflow spec, so this app avoids that combination rather than fight it). */
export function BuildRow({ club, build, onChange, onApplyToGroup, groupLabel }: BuildRowProps) {
  const category = categoryOf(club);
  const catColor = CATEGORY_COLOR[category];
  const headOptions = HEADS.filter((h) => h.category === category).map((h) => ({
    id: h.id,
    label: `${h.brand} ${h.model}`,
    description: h.description,
    iconKind: category,
    iconColor: catColor.hex,
  }));
  const shaftCategory = category === "iron" || category === "wedge" ? "iron" : "wood";
  const shaftOptions = SHAFTS.filter((s) => s.category === shaftCategory).map((s) => ({
    id: s.id,
    label: `${s.brand} ${s.model}`,
    sublabel: `${s.launchProfile}/${s.spinProfile}`,
    description: s.description,
    iconKind: "shaft" as const,
    iconColor: "#898781",
  }));

  return (
    <div className="border-b border-[#e5e2dc] py-2 sm:py-1.5">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[3rem_1fr_1fr_5.5rem_5rem_4.5rem_4.5rem_4.5rem] sm:items-center sm:gap-2">
        <span className="font-numeric text-xs font-semibold text-[rgba(28,27,24,0.7)] sm:font-normal sm:text-[rgba(28,27,24,0.55)]">
          {club}
        </span>
        <div>
          <span className="mb-1 block text-[9px] uppercase text-[rgba(28,27,24,0.5)] sm:hidden">Head</span>
          <EquipmentSelect
            options={headOptions}
            value={build?.headId}
            onChange={(id) => onChange({ headId: id })}
            placeholder="Head…"
          />
        </div>
        <div>
          <span className="mb-1 block text-[9px] uppercase text-[rgba(28,27,24,0.5)] sm:hidden">Shaft</span>
          <EquipmentSelect
            options={shaftOptions}
            value={build?.shaftId}
            onChange={(id) => onChange({ shaftId: id })}
            placeholder="Shaft…"
          />
        </div>
        <div className="flex gap-2 sm:contents">
          <div className="flex-1 sm:flex-none">
            <span className="mb-1 block text-[9px] uppercase text-[rgba(28,27,24,0.5)] sm:hidden">Flex</span>
            <select
              value={build?.shaftFlex ?? ""}
              onChange={(e) => onChange({ shaftFlex: (e.target.value || undefined) as ShaftFlex })}
              className="w-full rounded border border-[#e5e2dc] bg-white px-1 py-1.5 text-xs text-[#1c1b18]"
            >
              <option value="">Unknown</option>
              {FLEXES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 sm:flex-none">
            <span className="mb-1 block text-[9px] uppercase text-[rgba(28,27,24,0.5)] sm:hidden">Weight (g)</span>
            <input
              type="number"
              placeholder="Unknown"
              title="Leave blank if you don't know the shaft weight"
              value={build?.shaftWeightGrams ?? ""}
              onChange={(e) => onChange({ shaftWeightGrams: e.target.valueAsNumber || undefined })}
              className="w-full rounded border border-[#e5e2dc] bg-white px-1.5 py-1.5 text-right font-numeric text-xs text-[#1c1b18]"
            />
          </div>
          <div className="flex-1 sm:flex-none">
            <span className="mb-1 block text-[9px] uppercase text-[rgba(28,27,24,0.5)] sm:hidden">Loft (°)</span>
            <input
              type="number"
              step={0.5}
              title="Standard loft for this club — change if yours is bent to a non-standard loft"
              value={build?.loftDeg ?? NOMINAL_LOFT[club]}
              onChange={(e) => onChange({ loftDeg: e.target.valueAsNumber || undefined })}
              className="w-full rounded border border-[#e5e2dc] bg-white px-1.5 py-1.5 text-right font-numeric text-xs text-[#1c1b18]"
            />
          </div>
          <div className="flex-1 sm:flex-none">
            <span className="mb-1 block text-[9px] uppercase text-[rgba(28,27,24,0.5)] sm:hidden">Lie (°)</span>
            <input
              type="number"
              step={0.5}
              placeholder="Std"
              title="Lie angle bend from standard — leave blank for standard, positive = upright, negative = flat"
              value={build?.lieDeg ?? ""}
              onChange={(e) => onChange({ lieDeg: e.target.valueAsNumber || undefined })}
              className="w-full rounded border border-[#e5e2dc] bg-white px-1.5 py-1.5 text-right font-numeric text-xs text-[#1c1b18]"
            />
          </div>
          <div className="flex-1 sm:flex-none">
            <span className="mb-1 block text-[9px] uppercase text-[rgba(28,27,24,0.5)] sm:hidden">Length (in)</span>
            <input
              type="number"
              step={0.25}
              placeholder="Std"
              title="Club length from standard — leave blank for standard, positive = longer, negative = shorter"
              value={build?.lengthDeltaIn ?? ""}
              onChange={(e) => onChange({ lengthDeltaIn: e.target.valueAsNumber || undefined })}
              className="w-full rounded border border-[#e5e2dc] bg-white px-1.5 py-1.5 text-right font-numeric text-xs text-[#1c1b18]"
            />
          </div>
        </div>
      </div>
      {onApplyToGroup && (
        <button
          type="button"
          onClick={onApplyToGroup}
          className="mt-1 text-[10px] text-[rgba(28,27,24,0.5)] underline decoration-dotted hover:text-[rgba(28,27,24,0.7)]"
        >
          Apply this head/shaft/flex/weight to {groupLabel ?? "the group"} →
        </button>
      )}
    </div>
  );
}
