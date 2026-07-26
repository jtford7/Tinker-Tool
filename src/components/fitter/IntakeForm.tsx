import type { FitterIntake, FlightPreference, MissTendency, Priority, SkillLevel } from "../../types/fitter";
import type { Handedness } from "../../hooks/useHandedness";

interface IntakeFormProps {
  intake: FitterIntake;
  onChange: (intake: FitterIntake) => void;
  handedness: Handedness;
}

const PRIORITIES: { value: Priority; label: string }[] = [
  { value: "distance", label: "Distance" },
  { value: "accuracy", label: "Accuracy / dispersion" },
  { value: "forgiveness", label: "Forgiveness on mis-hits" },
  { value: "workability", label: "Workability / shot-shaping" },
  { value: "feel", label: "Feel around the greens" },
];

const SKILL_LEVELS: { value: SkillLevel; label: string }[] = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
  { value: "tour", label: "Tour / elite" },
];

const FLIGHT_PREFS: { value: FlightPreference; label: string }[] = [
  { value: "same", label: "Happy with current flight" },
  { value: "higher", label: "Want it higher" },
  { value: "lower", label: "Want it lower" },
];

/** A slice/hook curves opposite ways for a left-handed golfer than a right-handed one — the
 *  wording has to match the golfer's dexterity, not just the club-speed/spin numbers. */
function missTendencies(handedness: Handedness): { value: MissTendency; label: string }[] {
  const sliceSide = handedness === "right" ? "right" : "left";
  const hookSide = handedness === "right" ? "left" : "right";
  return [
    { value: "straight", label: "Mostly straight" },
    { value: "slice", label: `Slice / leaks ${sliceSide}` },
    { value: "hook", label: `Hook / leaks ${hookSide}` },
    { value: "inconsistent", label: "Inconsistent, all over" },
  ];
}

export function IntakeForm({ intake, onChange, handedness }: IntakeFormProps) {
  function set<K extends keyof FitterIntake>(key: K, value: FitterIntake[K]) {
    onChange({ ...intake, [key]: value });
  }
  const MISS_TENDENCIES = missTendencies(handedness);

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <Field label="What matters most right now?">
        <select
          value={intake.priority}
          onChange={(e) => set("priority", e.target.value as Priority)}
          className="w-full rounded border border-[#e5e2dc] bg-white px-2 py-1.5 text-xs text-[#1c1b18]"
        >
          {PRIORITIES.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Skill level">
        <select
          value={intake.skillLevel}
          onChange={(e) => set("skillLevel", e.target.value as SkillLevel)}
          className="w-full rounded border border-[#e5e2dc] bg-white px-2 py-1.5 text-xs text-[#1c1b18]"
        >
          {SKILL_LEVELS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Typical miss">
        <select
          value={intake.missTendency}
          onChange={(e) => set("missTendency", e.target.value as MissTendency)}
          className="w-full rounded border border-[#e5e2dc] bg-white px-2 py-1.5 text-xs text-[#1c1b18]"
        >
          {MISS_TENDENCIES.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Ball flight">
        <select
          value={intake.flightPreference}
          onChange={(e) => set("flightPreference", e.target.value as FlightPreference)}
          className="w-full rounded border border-[#e5e2dc] bg-white px-2 py-1.5 text-xs text-[#1c1b18]"
        >
          {FLIGHT_PREFS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
      </Field>
      <div className="sm:col-span-2">
        <Field label="Anything else worth knowing? (optional)">
          <textarea
            value={intake.notes}
            onChange={(e) => set("notes", e.target.value)}
            rows={2}
            placeholder="e.g. plays in windy conditions, recovering from an injury, wants to carry one less club…"
            className="w-full rounded border border-[#e5e2dc] bg-white px-2 py-1.5 text-xs text-[#1c1b18] focus:border-[#1e4d36] focus:outline-none"
          />
        </Field>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] uppercase text-[rgba(28,27,24,0.5)]">{label}</span>
      {children}
    </label>
  );
}
