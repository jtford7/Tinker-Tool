import { useState } from "react";
import { useSession } from "./hooks/useSession";
import { DataEntryPage } from "./pages/DataEntryPage";
import { EquipmentPage } from "./pages/EquipmentPage";
import { ReportPage } from "./pages/ReportPage";
import { SessionsPage } from "./pages/SessionsPage";
import { FitterPage } from "./pages/FitterPage";
import { useEquipmentSet } from "./hooks/useEquipmentSet";
import { useHandedness } from "./hooks/useHandedness";

const TABS = ["Data Entry", "Equipment", "Fitter", "Report", "Sessions"] as const;
type Tab = (typeof TABS)[number];

function App() {
  const [tab, setTab] = useState<Tab>("Data Entry");
  const sessionApi = useSession();
  const equipmentApi = useEquipmentSet();
  const { handedness, toggle: toggleHandedness } = useHandedness();

  return (
    <div className="flex min-h-svh flex-col">
      <header className="no-print sticky top-0 z-10 border-b border-zinc-800 bg-zinc-950/90 px-3 py-2 backdrop-blur sm:px-4 sm:py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-2.5">
            <img src="/favicon.svg" alt="Tinker Tool" className="h-7 w-7 shrink-0 rounded-lg sm:h-8 sm:w-8" />
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight text-zinc-100 sm:text-lg">
                Tinker Tool
              </h1>
              <p className="hidden text-xs text-zinc-500 sm:block">Club fitting analysis</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={toggleHandedness}
              title="Dexterity — flips left/right wording on directional numbers (spin axis, curve, face/path) to match the golfer's dominant hand"
              className="flex shrink-0 items-center gap-1 rounded-full border border-zinc-700 bg-zinc-900 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-zinc-300 hover:border-zinc-500 sm:px-2.5 sm:py-1.5 sm:text-xs"
            >
              <span
                className={`inline-block h-1.5 w-1.5 rounded-full ${handedness === "right" ? "bg-[var(--cat-driver)]" : "bg-[var(--cat-wood)]"}`}
              />
              {handedness === "right" ? "RH" : "LH"}
            </button>
            <nav className="flex gap-1 overflow-x-auto">
              {TABS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium transition-colors sm:px-3 sm:py-1.5 sm:text-sm ${
                    tab === t
                      ? "text-white shadow-sm"
                      : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
                  }`}
                  style={
                    tab === t
                      ? { background: "linear-gradient(135deg, var(--cat-driver), var(--cat-wood))" }
                      : undefined
                  }
                >
                  {t}
                </button>
              ))}
            </nav>
          </div>
        </div>
      </header>

      <main className="flex-1 bg-zinc-950">
        {tab === "Data Entry" && (
          <DataEntryPage
            session={sessionApi.session}
            sessionApi={sessionApi}
            equipmentApi={equipmentApi}
          />
        )}
        {tab === "Equipment" && (
          <EquipmentPage
            equipment={equipmentApi.equipment}
            equipmentApi={equipmentApi}
            session={sessionApi.session}
          />
        )}
        {tab === "Fitter" && (
          <FitterPage
            session={sessionApi.session}
            equipment={equipmentApi.equipment}
            handedness={handedness}
          />
        )}
        {tab === "Report" && (
          <ReportPage
            session={sessionApi.session}
            equipment={equipmentApi.equipment}
            handedness={handedness}
          />
        )}
        {tab === "Sessions" && (
          <SessionsPage
            session={sessionApi.session}
            onLoad={(s) => {
              sessionApi.setSession(s);
              setTab("Data Entry");
            }}
            onStartNew={sessionApi.startNewSession}
          />
        )}
      </main>
    </div>
  );
}

export default App;
