import { useState } from "react";
import { BALLS } from "../data/equipment";
import { EquipmentSelect } from "./EquipmentSelect";
import { SegmentedToggle } from "./SegmentedToggle";
import { FITTING_FOCUS_OPTIONS, type FittingFocus } from "../types/club";
import type { Handedness } from "../hooks/useHandedness";
import type { UnitSystem } from "../hooks/useUnits";
import { useEscapeKey } from "../hooks/useEscapeKey";

interface StartTinkeringModalProps {
  fittingFocus: FittingFocus;
  onChangeFittingFocus: (focus: FittingFocus) => void;
  ballId: string | undefined;
  onChangeBall: (id: string | undefined) => void;
  handicapIndex: number | undefined;
  onChangeHandicapIndex: (n: number | undefined) => void;
  heightIn: number | undefined;
  onChangeHeightIn: (n: number | undefined) => void;
  wristToFloorIn: number | undefined;
  onChangeWristToFloorIn: (n: number | undefined) => void;
  budgetUSD: number | undefined;
  onChangeBudget: (n: number | undefined) => void;
  units: UnitSystem;
  onChangeUnits: (u: UnitSystem) => void;
  handedness: Handedness;
  onChangeHandedness: (h: Handedness) => void;
  onClose: () => void;
  onSubmit: () => void;
}

/** A short intake, shown once right after "Start Tinkering" instead of leaving these settings
 *  sitting on the landing page as clutter — everything here already has a sane default (current
 *  focus/units/handedness selections, no ball, no budget), so nothing is required; the golfer can
 *  answer what they know and hit continue. Answers write straight into the same app-wide state the
 *  header toggles/data page already read from, so nothing here is a separate, disconnected copy. */
export function StartTinkeringModal({
  fittingFocus,
  onChangeFittingFocus,
  ballId,
  onChangeBall,
  handicapIndex,
  onChangeHandicapIndex,
  heightIn,
  onChangeHeightIn,
  wristToFloorIn,
  onChangeWristToFloorIn,
  budgetUSD,
  onChangeBudget,
  units,
  onChangeUnits,
  handedness,
  onChangeHandedness,
  onClose,
  onSubmit,
}: StartTinkeringModalProps) {
  const [budgetInput, setBudgetInput] = useState(budgetUSD !== undefined ? String(budgetUSD) : "");
  const [handicapInput, setHandicapInput] = useState(handicapIndex !== undefined ? String(handicapIndex) : "");
  const [heightInput, setHeightInput] = useState(heightIn !== undefined ? String(heightIn) : "");
  const [wristToFloorInput, setWristToFloorInput] = useState(wristToFloorIn !== undefined ? String(wristToFloorIn) : "");
  useEscapeKey(onClose);
  // Computed on every render rather than at module load — BALLS starts empty and is only filled in
  // once loadEquipmentCatalog() resolves (see data/equipment.ts); a module-level snapshot would
  // have frozen this list at empty forever, since reassigning the exported `BALLS` binding later
  // doesn't retroactively update anything already derived from its old value.
  const ballOptions = BALLS.map((b) => ({
    id: b.id,
    label: `${b.brand} ${b.model}`,
    description: b.description,
    iconKind: "ball" as const,
    iconColor: "#e6e6e0",
  }));

  function handleSubmit() {
    const n = Number(budgetInput);
    // n >= 0, not n > 0 — an explicit "0" is a real (very restrictive) budget, not "no limit";
    // only a genuinely blank field means "no limit".
    onChangeBudget(budgetInput.trim() !== "" && Number.isFinite(n) && n >= 0 ? n : undefined);
    const h = Number(handicapInput);
    onChangeHandicapIndex(handicapInput.trim() !== "" && Number.isFinite(h) ? h : undefined);
    const height = Number(heightInput);
    onChangeHeightIn(heightInput.trim() !== "" && Number.isFinite(height) ? height : undefined);
    const wtf = Number(wristToFloorInput);
    onChangeWristToFloorIn(wristToFloorInput.trim() !== "" && Number.isFinite(wtf) ? wtf : undefined);
    onSubmit();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="start-tinkering-heading"
        className="max-h-[90vh] w-full max-w-[560px] overflow-y-auto rounded-lg bg-[#faf9f6] p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-1 font-mono text-xs font-semibold uppercase tracking-wide text-[#1e4d36]">
          Let's get set up
        </div>
        <h2 id="start-tinkering-heading" className="mb-6 text-[24px] font-bold leading-tight tracking-tight text-[#1c1b18]">
          A few quick questions before you start tinkering
        </h2>

        <div className="space-y-6">
          <div>
            <div className="mb-2.5 text-sm font-semibold text-[#1c1b18]">What are you looking to be fit for?</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {FITTING_FOCUS_OPTIONS.map((opt) => {
                const active = fittingFocus === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    title={opt.description}
                    onClick={() => onChangeFittingFocus(opt.value)}
                    className="rounded-md border px-3 py-2.5 text-left text-[13px] font-medium transition-colors"
                    style={{
                      borderColor: active ? "#1e4d36" : "#e5e2dc",
                      background: active ? "rgba(30,77,54,0.08)" : "#fff",
                      color: active ? "#1e4d36" : "#1c1b18",
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-2.5 text-sm font-semibold text-[#1c1b18]">What ball are you using?</div>
            <EquipmentSelect options={ballOptions} value={ballId} onChange={onChangeBall} placeholder="Select ball… (optional)" />
          </div>

          <div>
            <div className="mb-2.5 text-sm font-semibold text-[#1c1b18]">What's your handicap index?</div>
            <input
              type="number"
              step={0.1}
              value={handicapInput}
              onChange={(e) => setHandicapInput(e.target.value)}
              placeholder="Optional"
              className="w-32 rounded border border-[#e5e2dc] bg-white px-2 py-1.5 text-sm text-[#1c1b18] focus:border-[#1e4d36] focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-2.5 text-sm font-semibold text-[#1c1b18]">
              Height and wrist-to-floor (optional)
            </div>
            <p className="mb-2 text-xs text-[rgba(28,27,24,0.5)]">
              Used only for a rough club length/lie starting point before you have shot data —
              wrist-to-floor is more reliable than height alone if you have it.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-1.5 text-sm text-[#1c1b18]">
                Height
                <input
                  type="number"
                  step={0.5}
                  value={heightInput}
                  onChange={(e) => setHeightInput(e.target.value)}
                  placeholder="in"
                  className="w-20 rounded border border-[#e5e2dc] bg-white px-2 py-1.5 text-sm text-[#1c1b18] focus:border-[#1e4d36] focus:outline-none"
                />
                in
              </label>
              <label className="flex items-center gap-1.5 text-sm text-[#1c1b18]">
                Wrist-to-floor
                <input
                  type="number"
                  step={0.5}
                  value={wristToFloorInput}
                  onChange={(e) => setWristToFloorInput(e.target.value)}
                  placeholder="in"
                  className="w-20 rounded border border-[#e5e2dc] bg-white px-2 py-1.5 text-sm text-[#1c1b18] focus:border-[#1e4d36] focus:outline-none"
                />
                in
              </label>
            </div>
          </div>

          <div>
            <div className="mb-2.5 text-sm font-semibold text-[#1c1b18]">What's your budget for changes?</div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm text-[rgba(28,27,24,0.5)]">$</span>
              <input
                type="number"
                min={0}
                step={50}
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                placeholder="No limit"
                className="w-32 rounded border border-[#e5e2dc] bg-white px-2 py-1.5 text-sm text-[#1c1b18] focus:border-[#1e4d36] focus:outline-none"
              />
              <span className="text-xs text-[rgba(28,27,24,0.5)]">Leave blank for no limit</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="mb-2 text-sm font-semibold text-[#1c1b18]">Units</div>
              <SegmentedToggle
                value={units}
                onChange={onChangeUnits}
                options={[
                  { value: "imperial", label: "YD / MPH" },
                  { value: "metric", label: "M / KPH" },
                ]}
              />
            </div>
            <div>
              <div className="mb-2 text-sm font-semibold text-[#1c1b18]">Dexterity</div>
              <SegmentedToggle
                value={handedness}
                onChange={onChangeHandedness}
                options={[
                  { value: "right", label: "RH" },
                  { value: "left", label: "LH" },
                ]}
              />
            </div>
          </div>
        </div>

        <div className="mt-8 flex items-center justify-end gap-3.5">
          <button type="button" onClick={onClose} className="text-sm text-[rgba(28,27,24,0.55)] underline underline-offset-[3px]">
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="rounded px-[26px] py-3 text-[15px] font-semibold text-white"
            style={{ background: "var(--cat-driver)" }}
          >
            Let's tinker →
          </button>
        </div>
      </div>
    </div>
  );
}
