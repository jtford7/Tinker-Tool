import { useState } from "react";
import { useSession } from "./hooks/useSession";
import { LandingPage } from "./pages/LandingPage";
import { ReportPage } from "./pages/ReportPage";
import { SessionsPage } from "./pages/SessionsPage";
import { FitterPage } from "./pages/FitterPage";
import { useEquipmentSet } from "./hooks/useEquipmentSet";
import { useHandedness } from "./hooks/useHandedness";
import { useUnits } from "./hooks/useUnits";
import { SegmentedToggle } from "./components/SegmentedToggle";

/** Flat tab bar, no numbered wizard steps — every tab is reachable directly at any time.
 *  Data Input and Equipment are no longer standalone tabs — shot entry now lives inline at the
 *  top of Dashboard (collapsible, open by default until a club's been added), and equipment
 *  builds live inline in a collapsible section on Recommendations, since that's what its "spec
 *  change" math directly depends on. */
const TABS = ["Landing", "Recommendations", "Dashboard", "History"] as const;
type Tab = (typeof TABS)[number];

function App() {
  const [tab, setTab] = useState<Tab>("Landing");
  const sessionApi = useSession();
  const equipmentApi = useEquipmentSet();
  const { handedness, setHandedness } = useHandedness();
  const { units, setUnits } = useUnits();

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
            <SegmentedToggle
              value={handedness}
              onChange={setHandedness}
              title="Dexterity — flips left/right wording on directional numbers (spin axis, curve, face/path) to match the golfer's dominant hand"
              options={[
                { value: "right", label: "RH" },
                { value: "left", label: "LH" },
              ]}
            />
            <SegmentedToggle
              value={units}
              onChange={setUnits}
              title="Units — mph/yards or km/h/meters for displayed speed and distance figures"
              options={[
                { value: "imperial", label: "YD / MPH" },
                { value: "metric", label: "M / KPH" },
              ]}
            />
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
                    {t}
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
            onGetStarted={() => setTab("Dashboard")}
            onViewReport={() => setTab("Dashboard")}
          />
        )}
        {tab === "Recommendations" && (
          <FitterPage
            sessionApi={sessionApi}
            equipmentApi={equipmentApi}
            handedness={handedness}
          />
        )}
        {tab === "Dashboard" && (
          <ReportPage
            sessionApi={sessionApi}
            equipmentApi={equipmentApi}
            handedness={handedness}
            units={units}
          />
        )}
        {tab === "History" && (
          <SessionsPage
            session={sessionApi.session}
            onLoad={(s) => {
              sessionApi.setSession(s);
              setTab("Dashboard");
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
