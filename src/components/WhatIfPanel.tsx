import { useState } from "react";
import { computeShaftDeltaImpact, CAVEAT } from "../lib/analysis/impact";

const PROFILE_LABELS = ["low", "mid", "high"] as const;

interface WhatIfPanelProps {
  club: string;
}

/** Live "what if I changed shaft weight/flex" sliders — adjusts weight delta and launch/spin
 *  profile shift, recomputing the projected impact instantly, independent of the equipment DB. */
export function WhatIfPanel({ club }: WhatIfPanelProps) {
  const [weightDelta, setWeightDelta] = useState(0); // grams, - = lighter
  const [launchStep, setLaunchStep] = useState(0); // -2..+2 profile steps
  const [spinStep, setSpinStep] = useState(0);

  const impact = computeShaftDeltaImpact(weightDelta, launchStep, spinStep);
  const isNeutral = weightDelta === 0 && launchStep === 0 && spinStep === 0;

  return (
    <div className="rounded-lg border border-[#e5e2dc] bg-white p-3">
      <h3 className="mb-3 text-xs font-medium text-[rgba(28,27,24,0.7)]">
        What if — {club} shaft weight/profile
      </h3>
      <div className="space-y-3">
        <SliderRow
          label="Shaft weight"
          value={weightDelta}
          min={-30}
          max={30}
          step={1}
          onChange={setWeightDelta}
          format={(v) => `${v > 0 ? "+" : ""}${v}g`}
        />
        <SliderRow
          label="Launch profile"
          value={launchStep}
          min={-2}
          max={2}
          step={1}
          onChange={setLaunchStep}
          format={(v) => PROFILE_LABELS[v + 1] ?? String(v)}
        />
        <SliderRow
          label="Spin profile"
          value={spinStep}
          min={-2}
          max={2}
          step={1}
          onChange={setSpinStep}
          format={(v) => PROFILE_LABELS[v + 1] ?? String(v)}
        />
      </div>

      <div className="mt-3 rounded border border-[#e5e2dc] bg-[#f1efe9] px-3 py-2 text-xs">
        {isNeutral ? (
          <p className="text-[rgba(28,27,24,0.5)]">Move a slider to see a projected impact.</p>
        ) : (
          <>
            <p className="font-numeric text-[#1c1b18]">
              Launch {impact.launchMid >= 0 ? "+" : ""}
              {impact.launchLo} to {impact.launchMid >= 0 ? "+" : ""}
              {impact.launchHi}° · Spin {impact.spinMid >= 0 ? "+" : ""}
              {impact.spinLo} to {impact.spinMid >= 0 ? "+" : ""}
              {impact.spinHi}rpm · Carry {impact.carryLo}-{impact.carryHi}yds
            </p>
            <p className="mt-1 text-[10px] text-[rgba(28,27,24,0.5)]">{CAVEAT}</p>
          </>
        )}
      </div>
    </div>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format: (v: number) => string;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[10px] text-[rgba(28,27,24,0.5)]">
        <span>{label}</span>
        <span className="font-numeric text-[rgba(28,27,24,0.7)]">{format(value)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#e5e2dc] accent-[var(--cat-wood)]"
      />
    </div>
  );
}
