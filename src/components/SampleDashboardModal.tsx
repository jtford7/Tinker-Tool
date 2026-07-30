import { useState } from "react";
import type { Session } from "../types/shot";
import type { EquipmentSet } from "../types/equipment";
import type { FittingFocus } from "../types/club";
import type { Handedness } from "../hooks/useHandedness";
import type { UnitSystem } from "../hooks/useUnits";
import { ReportPage } from "../pages/ReportPage";
import { FitterPage } from "../pages/FitterPage";
import { useEscapeKey } from "../hooks/useEscapeKey";

interface SampleDashboardModalProps {
  session: Session;
  equipment: EquipmentSet;
  handedness: Handedness;
  units: UnitSystem;
  fittingFocus: FittingFocus;
  onClose: () => void;
}

const TABS = ["Dashboard", "Recommendations"] as const;
type Tab = (typeof TABS)[number];

/** Full-size overlay showing the sample Dashboard/Recommendations over the current page, rather
 *  than replacing it (the earlier same-tab and popout-tab approaches both meant losing your place —
 *  same-tab wiped out in-progress Data entry, popout-tab split the sample into a separate window).
 *  Click-through backdrop and an explicit X close it; the golfer's real session underneath is never
 *  touched since this renders an independent fabricated `session`, not app-wide tab/session state. */
export function SampleDashboardModal({
  session,
  equipment,
  handedness,
  units,
  fittingFocus,
  onClose,
}: SampleDashboardModalProps) {
  const [tab, setTab] = useState<Tab>("Dashboard");
  useEscapeKey(onClose);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sample-dashboard-heading"
        className="flex max-h-full w-full max-w-[1200px] flex-col overflow-hidden rounded-lg bg-[#faf9f6] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-[#e5e2dc] bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <span id="sample-dashboard-heading" className="font-mono text-xs font-semibold uppercase tracking-wide text-[#1e4d36]">
                Sample dashboard
              </span>
              <nav className="hidden gap-1 sm:flex">
                {TABS.map((t) => {
                  const active = tab === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTab(t)}
                      className="rounded-md px-3 py-1.5 text-[13px] font-medium"
                      style={{
                        color: active ? "#1e4d36" : "rgba(28,27,24,0.55)",
                        background: active ? "rgba(30,77,54,0.08)" : "transparent",
                      }}
                    >
                      {t}
                    </button>
                  );
                })}
              </nav>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sample dashboard"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-lg text-[rgba(28,27,24,0.5)] hover:bg-[#f1efe9]"
            >
              ✕
            </button>
          </div>
          <nav className="mt-2 flex gap-1 sm:hidden">
            {TABS.map((t) => {
              const active = tab === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className="rounded-md px-3 py-1.5 text-[13px] font-medium"
                  style={{
                    color: active ? "#1e4d36" : "rgba(28,27,24,0.55)",
                    background: active ? "rgba(30,77,54,0.08)" : "transparent",
                  }}
                >
                  {t}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="overflow-y-auto">
          {tab === "Dashboard" ? (
            <ReportPage
              session={session}
              equipment={equipment}
              handedness={handedness}
              units={units}
              fittingFocus={fittingFocus}
              onViewRecommendations={() => setTab("Recommendations")}
              showExportPdf={false}
            />
          ) : (
            <FitterPage
              session={session}
              equipment={equipment}
              handedness={handedness}
              fittingFocus={fittingFocus}
            />
          )}
        </div>
      </div>
    </div>
  );
}
