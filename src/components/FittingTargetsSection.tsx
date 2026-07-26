import { useState } from "react";
import { SegmentedToggle } from "./SegmentedToggle";
import { FittingTargetBar } from "./FittingTargetBar";
import {
  fittingTargetsFor,
  suggestedTier,
  type AgeGroup,
  type Gender,
  type SwingSpeedTier,
} from "../lib/fittingTargets";
import type { UnitSystem } from "../hooks/useUnits";
import { formatSpeed, formatDistance, speedUnitLabel, distanceUnitLabel } from "../lib/units";

interface FittingTargetsSectionProps {
  club: string;
  units: UnitSystem;
  avgBallSpeed?: number;
  avgLaunchAngle?: number;
  avgSpinRate?: number;
  avgCarry?: number;
}

/** Compares the golfer's measured averages against a target window for their profile. Gender/age
 *  only pick a reasonable *default* swing-speed tier (general, well-documented averages skew
 *  slower for women/seniors) — the actual target numbers always come from the Swing Speed tier
 *  itself, since that's what ball-flight physics actually depends on. Driver-only for now, same as
 *  the launch/spin window above (the underlying benchmarks are driver-calibrated). */
export function FittingTargetsSection({ club, units, avgBallSpeed, avgLaunchAngle, avgSpinRate, avgCarry }: FittingTargetsSectionProps) {
  const [gender, setGender] = useState<Gender>("male");
  const [age, setAge] = useState<AgeGroup>("30-50");
  const [tier, setTier] = useState<SwingSpeedTier>("moderate");
  const [tierTouched, setTierTouched] = useState(false);

  const effectiveTier = tierTouched ? tier : suggestedTier(gender, age);
  const targets = fittingTargetsFor(effectiveTier);

  return (
    <div className="rounded-lg border border-[#e5e2dc] bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-[#1c1b18]">Fitting targets &mdash; {club}</div>
          <div className="font-mono text-[10px] uppercase tracking-wide text-[rgba(28,27,24,0.4)]">
            Your average vs. the target window for this profile
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Field label="Gender">
            <SegmentedToggle
              value={gender}
              onChange={setGender}
              options={[
                { value: "male", label: "Male" },
                { value: "female", label: "Female" },
              ]}
            />
          </Field>
          <Field label="Age group">
            <SegmentedToggle
              value={age}
              onChange={setAge}
              options={[
                { value: "<30", label: "<30" },
                { value: "30-50", label: "30-50" },
                { value: "50+", label: "50+" },
              ]}
            />
          </Field>
          <Field label="Swing speed">
            <SegmentedToggle
              value={effectiveTier}
              onChange={(v) => {
                setTier(v);
                setTierTouched(true);
              }}
              options={[
                { value: "slow", label: "Slow" },
                { value: "moderate", label: "Moderate" },
                { value: "fast", label: "Fast" },
                { value: "tour", label: "Tour" },
              ]}
            />
          </Field>
        </div>
      </div>

      <div className="space-y-3">
        <FittingTargetBar
          label="Ball speed"
          value={avgBallSpeed !== undefined ? Number(formatSpeed(avgBallSpeed, units, 0)) : undefined}
          targetLo={Number(formatSpeed(targets.ballSpeedLo, units, 0))}
          targetHi={Number(formatSpeed(targets.ballSpeedHi, units, 0))}
          unit={speedUnitLabel(units)}
        />
        <FittingTargetBar
          label="Launch angle"
          value={avgLaunchAngle}
          targetLo={targets.launchLo}
          targetHi={targets.launchHi}
          unit="°"
          decimals={1}
        />
        <FittingTargetBar
          label="Spin rate"
          value={avgSpinRate}
          targetLo={targets.spinLo}
          targetHi={targets.spinHi}
          unit="RPM"
        />
        <FittingTargetBar
          label="Carry distance"
          value={avgCarry !== undefined ? Number(formatDistance(avgCarry, units, 0)) : undefined}
          targetLo={Number(formatDistance(targets.carryLo, units, 0))}
          targetHi={Number(formatDistance(targets.carryHi, units, 0))}
          unit={distanceUnitLabel(units)}
        />
      </div>

      <p className="mt-3 border-t border-[#e5e2dc] pt-2.5 text-[10px] text-[rgba(28,27,24,0.45)]">
        General fitting convention for the selected profile — not a personalized benchmark. Swing
        speed is what actually drives these numbers; gender/age just preselect a reasonable
        starting tier.
      </p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-1">
      <span className="font-mono text-[9px] uppercase tracking-wide text-[rgba(28,27,24,0.4)]">{label}</span>
      {children}
    </div>
  );
}
