import { useMemo, useState } from "react";
import { useSession } from "./hooks/useSession";
import { LandingPage } from "./pages/LandingPage";
import { DataEntryPage } from "./pages/DataEntryPage";
import { EquipmentPage } from "./pages/EquipmentPage";
import { ReportPage } from "./pages/ReportPage";
import { SessionsPage } from "./pages/SessionsPage";
import { FitterPage } from "./pages/FitterPage";
import { useEquipmentSet } from "./hooks/useEquipmentSet";
import { useHandedness } from "./hooks/useHandedness";
import { useUnits } from "./hooks/useUnits";
import { buildSampleSession } from "./data/sampleSession";

/** Flat tab bar, no numbered wizard steps — every tab is reachable directly at any time.
 *  Equipment is a deliberate addition beyond the reference nav (Landing/Data input/Dashboard/
 *  Recommendations/History): it's where the current + candidate bag builds get set, which the
 *  Dashboard and Recommendations pages both depend on for their comparisons. */
const TABS = ["Landing", "Data Input", "Equipment", "Recommendations", "Dashboard", "History"] as const;
type Tab = (typeof TABS)[number];

function App() {
  const [tab, setTabState] = useState<Tab>("Landing");
  const [sampleMode, setSampleMode] = useState(false);
  const sessionApi = useSession();
  const equipmentApi = useEquipmentSet();
  const { handedness } = useHandedness();
  const { units } = useUnits();
  const sampleSession = useMemo(() => buildSampleSession(), []);

  /** The sample dashboard is a preview, not real state — it only lives for as long as you stay
   *  off the Landing tab. Any navigation back to Landing (nav click or a page's own back-to-home
   *  action) drops it, so the Dashboard reverts to the real (possibly empty) session. */
  function setTab(next: Tab) {
    if (next === "Landing") setSampleMode(false);
    setTabState(next);
  }

  return (
    <div className="flex min-h-svh flex-col">
      <header className="no-print sticky top-0 z-10 border-b border-[#e5e2dc] bg-[#faf9f6]/92 px-3 py-2 backdrop-blur sm:px-4 sm:py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-2.5">
            <img src="/favicon.svg" alt="Tinker Tool" className="h-7 w-7 shrink-0 rounded-lg sm:h-8 sm:w-8" />
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight text-[#1c1b18] sm:text-lg">
                Tinker Tool
              </h1>
              <p className="hidden font-mono text-xs uppercase tracking-wide text-[rgba(28,27,24,0.5)] sm:block">Club fitting analysis</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <nav className="flex gap-1 overflow-x-auto">
              {TABS.map((t) => {
                const active = tab === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    className="shrink-0 whitespace-nowrap rounded-md px-2.5 py-2 text-[13px] font-medium sm:px-4 sm:text-[13.5px]"
                    style={{
                      color: active ? "#1e4d36" : "rgba(28,27,24,0.55)",
                      background: active ? "rgba(30,77,54,0.08)" : "transparent",
                    }}
                  >
                    {t === "Data Input" ? "Data input" : t}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </header>

      <main className="flex-1 bg-[#faf9f6]">
        {tab === "Landing" && (
          <LandingPage
            session={sessionApi.session}
            handedness={handedness}
            onGetStarted={() => setTab("Data Input")}
            onViewReport={() => {
              setSampleMode(true);
              setTab("Dashboard");
            }}
          />
        )}
        {tab === "Data Input" && (
          <DataEntryPage
            session={sessionApi.session}
            sessionApi={sessionApi}
            equipmentApi={equipmentApi}
            units={units}
            onRunAnalysis={() => setTab("Dashboard")}
          />
        )}
        {tab === "Equipment" && (
          <EquipmentPage
            equipment={equipmentApi.equipment}
            equipmentApi={equipmentApi}
            session={sessionApi.session}
          />
        )}
        {tab === "Recommendations" && (
          <FitterPage
            session={sessionApi.session}
            equipment={equipmentApi.equipment}
            handedness={handedness}
          />
        )}
        {tab === "Dashboard" && (
          <ReportPage
            session={sampleMode ? sampleSession : sessionApi.session}
            equipment={equipmentApi.equipment}
            handedness={handedness}
            units={units}
            isSample={sampleMode}
          />
        )}
        {tab === "History" && (
          <SessionsPage
            session={sessionApi.session}
            onLoad={(s) => {
              sessionApi.setSession(s);
              setTab("Data Input");
            }}
            onStartNew={sessionApi.startNewSession}
            units={units}
          />
        )}
      </main>
    </div>
  );
}

export default App;
