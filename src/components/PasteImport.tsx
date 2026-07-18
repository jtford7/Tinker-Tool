import { useState } from "react";
import type { ClubType } from "../types/club";
import type { ShotEntry } from "../types/shot";
import { parsePastedShots } from "../lib/parsers/pasteImport";
import { newShot } from "../lib/newShot";

interface PasteImportProps {
  club: ClubType;
  onAdd: (shots: ShotEntry[]) => void;
}

/** Inline "paste a block of shots" affordance for a club's entry table — accepts tab-separated
 *  (Excel/Sheets/most launch monitor UIs) or comma-separated data, header-matched or positional.
 *  Renders as an anchored dropdown panel so it doesn't disrupt the header's button row. */
export function PasteImport({ club, onAdd }: PasteImportProps) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [rowCount, setRowCount] = useState(0);

  function handleChange(value: string) {
    setText(value);
    if (!value.trim()) {
      setWarnings([]);
      setRowCount(0);
      return;
    }
    const result = parsePastedShots(value);
    setWarnings(result.warnings);
    setRowCount(result.metricsRows.length);
  }

  function commit() {
    const result = parsePastedShots(text);
    if (result.metricsRows.length === 0) return;
    onAdd(
      result.metricsRows.map((metrics) => {
        const shot = newShot(club);
        shot.metrics = metrics;
        return shot;
      }),
    );
    setText("");
    setWarnings([]);
    setRowCount(0);
    setOpen(false);
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="rounded border border-zinc-700 px-2 py-1 text-xs text-zinc-300 hover:bg-zinc-800"
      >
        Paste shots
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-1 w-80 rounded border border-zinc-700 bg-zinc-900 p-3 shadow-lg">
          <p className="mb-1.5 text-xs text-zinc-400">
            Paste rows copied from a spreadsheet or this app's own table (with or without a header row).
          </p>
          <textarea
            autoFocus
            value={text}
            onChange={(e) => handleChange(e.target.value)}
            rows={4}
            placeholder={"Ball Speed\tClub Speed\tSmash Factor\t…"}
            className="w-full rounded border border-zinc-700 bg-zinc-950 p-2 font-numeric text-xs text-zinc-200 focus:border-purple-400 focus:outline-none"
          />
          {warnings.length > 0 && (
            <div className="mt-1.5 space-y-1">
              {warnings.map((w, i) => (
                <p key={i} className="rounded border border-amber-800 bg-amber-950/30 px-2 py-1 text-[10px] text-amber-300">
                  {w}
                </p>
              ))}
            </div>
          )}
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={commit}
              disabled={rowCount === 0}
              className="rounded bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Add {rowCount || ""} shot{rowCount === 1 ? "" : "s"}
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setText("");
                setWarnings([]);
              }}
              className="rounded border border-zinc-700 px-3 py-1.5 text-xs text-zinc-400 hover:bg-zinc-800"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
