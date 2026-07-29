import { useState } from "react";
import { SegmentedToggle } from "./SegmentedToggle";
import { FittingTargetBar } from "./FittingTargetBar";
import {
  fittingTargetsFor,
  suggestedTier,
  type Gender,
  type HandicapBracket,
  type SwingSpeedTier,
} from "../lib/fittingTargets";
import { clubDisplayLabel, type ClubType } from "../types/club";
import type { UnitSystem } from "../hooks/useUnits";
import { formatSpeed, formatDistance, speedUnitLabel, distanceUnitLabel } from "../lib/units";

interface FittingTargetsSectionProps {
  club: ClubType;
  units: UnitSystem;
  /** Numeric handicap index from the "Start Tinkering" intake, if the golfer gave one — used only
   *  to preselect a starting bracket below so that profile doesn't need re-entering here too. */
  handicapIndex?: number;
  avgBallSpeed?: number;
  avgLaunchAngle?: number;
  avgSpinRate?: number;
  avgCarry?: number;
  avgSmashFactor?: number;
  avgDescentAngle?: number;
}

function bracketFromIndex(index: number | undefined): HandicapBracket {
  if (index === undefined) return "6-15";
  if (index <= 5) return "0-5";
  if (index <= 15) return "6-15";
  if (index <= 30) return "16-30";
  return "30+";
}

/** Compares the golfer's measured averages against a target window for their profile. Gender/
 *  handicap only pick a reasonable *default* swing-speed tier (general, well-documented averages
 *  skew faster for lower handicaps) — the actual target numbers always come from the Swing Speed
 *  tier itself, since that's what ball-flight physics actually depends on. Works for any club in
 *  the bag — the underlying benchmarks scale/rebase per club (see lib/fittingTargets.ts). */
export function FittingTargetsSection({
  club,
  units,
  handicapIndex,
  avgBallSpeed,
  avgLaunchAngle,
  avgSpinRate,
  avgCarry,
  avgSmashFactor,
  avgDescentAngle,
}: FittingTargetsSectionProps) {
  const [gender, setGender] = useState<Gender>("male");
  const [handicap, setHandicap] = useState<HandicapBracket>(bracketFromIndex(handicapIndex));
  const [tier, setTier] = useState<SwingSpeedTier>(suggestedTier("male", bracketFromIndex(handicapIndex)));

  const targets = fittingTargetsFor(tier, club);

  return (
    <div className="rounded-lg border border-[#e5e2dc] bg-white p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-[#1c1b18]">Fitting targets &mdash; {clubDisplayLabel(club)}</div>
          <div className="font-mono text-[10px] uppercase tracking-wide text-[rgba(28,27,24,0.4)]">
            Your average vs. the target window for this profile
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Field label="Gender">
            <SegmentedToggle
              value={gender}
              onChange={(v) => {
                setGender(v);
                setTier(suggestedTier(v, handicap));
              }}
              options={[
                { value: "male", label: "Male" },
                { value: "female", label: "Female" },
              ]}
            />
          </Field>
          <Field label="Handicap">
            <SegmentedToggle
              value={handicap}
              onChange={(v) => {
                setHandicap(v);
                setTier(suggestedTier(gender, v));
              }}
              options={[
                { value: "0-5", label: "0-5" },
                { value: "6-15", label: "6-15" },
                { value: "16-30", label: "16-30" },
                { value: "30+", label: "30+" },
              ]}
            />
          </Field>
          <Field label="Swing speed">
            <SegmentedToggle
              value={tier}
              onChange={setTier}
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
        <FittingTargetBar
          label="Smash factor"
          value={avgSmashFactor}
          targetLo={targets.smashLo}
          targetHi={targets.smashHi}
          unit=""
          decimals={2}
        />
        <FittingTargetBar
          label="Descent angle"
          value={avgDescentAngle}
          targetLo={targets.descentLo}
          targetHi={targets.descentHi}
          unit="°"
          decimals={1}
        />
      </div>

      <p className="mt-3 border-t border-[#e5e2dc] pt-2.5 text-[10px] text-[rgba(28,27,24,0.45)]">
        General fitting convention for the selected profile and club — not a personalized
        benchmark. Swing speed is what actually drives these numbers; gender/handicap just
        preselect a reasonable starting tier.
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
