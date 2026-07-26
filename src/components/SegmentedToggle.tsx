interface SegmentedToggleProps<T extends string> {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  title?: string;
}

/** Two/three-way pill toggle — active segment gets a solid fill, others stay plain. Used for
 *  RH/LH, unit system, and other small binary/ternary settings in the header and elsewhere. */
export function SegmentedToggle<T extends string>({ value, options, onChange, title }: SegmentedToggleProps<T>) {
  return (
    <div
      className="flex shrink-0 overflow-hidden rounded-full border border-[#e5e2dc] font-mono text-[10px] font-semibold uppercase tracking-wide sm:text-xs"
      title={title}
    >
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`px-2 py-1 transition-colors sm:px-2.5 sm:py-1.5 ${
            value === opt.value ? "bg-[var(--cat-driver)] text-white" : "bg-white text-[rgba(28,27,24,0.6)] hover:bg-[#f1efe9]"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
