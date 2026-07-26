interface NumberCellProps {
  value: number;
  onChange: (value: number) => void;
  overridden?: boolean;
  onResetOverride?: () => void;
  step?: number;
  width?: string;
  /** Set when the value looks physically implausible (see lib/metricBounds.ts) — flags the cell
   *  without blocking entry, since genuine edge-case swings do exist. */
  warning?: string;
}

export function NumberCell({
  value,
  onChange,
  overridden,
  onResetOverride,
  step = 0.1,
  width = "w-16",
  warning,
}: NumberCellProps) {
  return (
    <div className="relative inline-flex items-center">
      <input
        type="number"
        step={step}
        value={Number.isFinite(value) ? value : ""}
        placeholder={Number.isFinite(value) ? undefined : "—"}
        onChange={(e) => onChange(e.target.valueAsNumber || 0)}
        title={warning}
        className={`${width} rounded border bg-white px-1.5 py-1 text-right font-numeric text-xs
          ${warning ? "border-red-400 text-red-700" : overridden ? "border-[rgba(184,134,11,0.6)] text-[#8a6508]" : "border-[#e5e2dc] text-[#1c1b18]"}
          focus:border-[#1e4d36] focus:outline-none`}
      />
      {warning && <span className="ml-1 text-[10px] text-red-600" title={warning}>⚠</span>}
      {overridden && onResetOverride && (
        <button
          type="button"
          title="Reset to auto-calculated value"
          onClick={onResetOverride}
          className="ml-1 text-[10px] text-[#8a6508] hover:text-[#8a6508]"
        >
          ↺
        </button>
      )}
    </div>
  );
}
