import { useState } from "react";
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
import { SegmentedToggle } from "./components/SegmentedToggle";

/** The guided walkthrough: steps 1-4 are the linear fitting flow (each has a Back/Next footer);
 *  Landing and Sessions are utility tabs reachable directly but not part of the numbered flow. */
const STEPS = [
  { tab: "Data Input", hint: "Get shot data in — import a file or add clubs by hand." },
  { tab: "Equipment", hint: "Confirm what's currently in the bag, and a candidate build to compare." },
  { tab: "Recommendations", hint: "Answer a few questions to get shaft/head/ball recommendations." },
  { tab: "Dashboard", hint: "See the full fitting analysis." },
] as const;
const TABS = ["Landing", ...STEPS.map((s) => s.tab), "History"] as const;
type Tab = (typeof TABS)[number];

function App() {
  const [tab, setTab] = useState<Tab>("Landing");
  const sessionApi = useSession();
  const equipmentApi = useEquipmentSet();
  const { handedness, setHandedness } = useHandedness();
  const { units, setUnits } = useUnits();

  const stepIndex = STEPS.findIndex((s) => s.tab === tab);
  const nextStep = stepIndex >= 0 ? STEPS[stepIndex + 1] : undefined;
  const prevStep = stepIndex > 0 ? STEPS[stepIndex - 1] : undefined;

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
                const stepNum = STEPS.findIndex((s) => s.tab === t);
                const active = tab === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium transition-colors sm:px-3 sm:py-1.5 sm:text-sm ${
                      active ? "text-white" : "text-[rgba(28,27,24,0.55)] hover:bg-[#f1efe9] hover:text-[#1c1b18]"
                    }`}
                    style={active ? { background: "var(--cat-driver)" } : undefined}
                  >
                    {stepNum >= 0 && (
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold ${
                          active ? "bg-white/25 text-white" : "bg-[#e5e2dc] text-[rgba(28,27,24,0.5)]"
                        }`}
                      >
                        {stepNum + 1}
                      </span>
                    )}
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
            onGetStarted={() => setTab("Data Input")}
            onViewReport={() => setTab("Dashboard")}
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
            session={sessionApi.session}
            equipment={equipmentApi.equipment}
            handedness={handedness}
            units={units}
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

        {stepIndex >= 0 && (
          <div className="no-print border-t border-[#e5e2dc] px-3 py-3 sm:px-4">
            <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3">
              {prevStep ? (
                <button
                  type="button"
                  onClick={() => setTab(prevStep.tab)}
                  className="rounded border border-[#e5e2dc] px-3 py-1.5 text-xs text-[rgba(28,27,24,0.6)] hover:bg-[#f1efe9]"
                >
                  ← Back to {prevStep.tab}
                </button>
              ) : (
                <span />
              )}
              {nextStep ? (
                <button
                  type="button"
                  onClick={() => setTab(nextStep.tab)}
                  className="rounded px-4 py-1.5 text-xs font-medium text-white"
                  style={{ background: "var(--cat-driver)" }}
                >
                  Next: {nextStep.tab} →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setTab("History")}
                  className="rounded px-4 py-1.5 text-xs font-medium text-white"
                  style={{ background: "var(--cat-driver)" }}
                >
                  Done — save to History →
                </button>
              )}
            </div>
            {nextStep && (
              <p className="mx-auto mt-1.5 max-w-3xl text-center text-[10px] text-[rgba(28,27,24,0.45)]">{nextStep.hint}</p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
