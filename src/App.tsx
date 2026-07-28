import { useState } from "react";
import { useSession } from "./hooks/useSession";
import { LandingPage } from "./pages/LandingPage";
import { DataEntryPage } from "./pages/DataEntryPage";
import { ReportPage } from "./pages/ReportPage";
import { SessionsPage } from "./pages/SessionsPage";
import { FitterPage } from "./pages/FitterPage";
import { useEquipmentSet } from "./hooks/useEquipmentSet";
import { useHandedness } from "./hooks/useHandedness";
import { useUnits } from "./hooks/useUnits";
import { useFittingFocus } from "./hooks/useFittingFocus";
import { useBudget } from "./hooks/useBudget";
import type { Session } from "./types/shot";
import { computeClubStats, flagOutliers } from "./lib/aggregate";
import { isDemoMode, demoModeUrl } from "./lib/demoMode";
import { SegmentedToggle } from "./components/SegmentedToggle";
import { StartTinkeringModal } from "./components/StartTinkeringModal";

/** Flat tab bar, not numbered wizard steps — but not every tab is reachable at every point either.
 *  Data/Dashboard/Recommendations only earn a spot in the nav once there's a session (Data) or real
 *  processed shot data (Dashboard/Recommendations) to show — surfacing them before that just invites
 *  a click into an empty "add shot data first" placeholder, which is the confusing/clunky flow this
 *  gating exists to avoid. History stays visible regardless — it's about *past* saved sessions, not
 *  the current one, so gating it on the current session's state would strand a returning golfer who
 *  has old sessions but hasn't (re)entered anything new yet. No standalone Equipment tab — current-
 *  build editing (head/shaft/flex/weight) is inline in each club's panel on the Data tab already;
 *  only the candidate-bag comparison feature (used by Dashboard's "projected impact of candidate
 *  shaft") doesn't have a home in this nav right now. */
const TABS = ["Landing", "Data", "Dashboard", "Recommendations", "History"] as const;
type Tab = (typeof TABS)[number];
const TAB_LABELS: Record<Tab, string> = {
  Landing: "Home",
  Data: "Data",
  Dashboard: "Dashboard",
  Recommendations: "Recommendations",
  History: "History",
};

/** Whether the session has real, measured shot data (not just an empty/placeholder club entry) for
 *  at least one metric on at least one club — the bar for "there's something to show" on Dashboard/
 *  Recommendations, same check those pages themselves use to decide between real content and their
 *  own "add shot data" empty state. */
function hasProcessedData(session: Session): boolean {
  return session.clubs.some((c) => {
    const stats = computeClubStats({ ...c, shots: flagOutliers(c.shots) });
    return stats !== null && Object.values(stats).some((m) => m.n > 0);
  });
}

function CompassIcon() {
  return (
    <div className="relative h-5 w-5 shrink-0">
      <div className="absolute inset-0 rounded-full border-[1.5px] border-[#1e4d36]" />
      <div className="absolute left-1/2 top-1/2 h-[3px] w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#1e4d36]" />
      <div className="absolute left-1/2 top-[-2px] h-1.5 w-px -translate-x-1/2 bg-[#1e4d36]" />
    </div>
  );
}

function App() {
  const [tab, setTab] = useState<Tab>(() => (isDemoMode() ? "Dashboard" : "Landing"));
  const sessionApi = useSession();
  const equipmentApi = useEquipmentSet();
  const { handedness, setHandedness } = useHandedness();
  const { units, setUnits } = useUnits();
  const { fittingFocus, setFittingFocus } = useFittingFocus();
  const { budgetUSD, setBudget } = useBudget();
  const [showIntake, setShowIntake] = useState(false);

  // Fires once the "Start Tinkering" intake modal is answered (or skipped — every field there has
  // a sane default already). Always begins a genuinely blank session, waiting for input — that's
  // the point of "Start Tinkering" as a deliberate new-start action, distinct from just reopening
  // the app (which resumes the in-progress session on its own) or loading old data explicitly from
  // History. Guards against silently discarding real unsaved work already in progress.
  function handleStartAnalysis() {
    if (
      sessionApi.session.clubs.length > 0 &&
      !confirm(`Start fresh? "${sessionApi.session.name}" has unsaved data that will be lost unless you've already saved it.`)
    ) {
      return;
    }
    sessionApi.startNewSession();
    setShowIntake(false);
    setTab("Data");
  }

  // "See how it works" opens a genuinely new browser tab (?demo=1) rather than swapping the
  // current tab's session in place — same-origin tabs share localStorage, so loading the demo bag
  // into *this* tab's session would either force a discard-your-work confirm or, worse, get
  // silently persisted over whatever the golfer already had in progress. A separate tab boots its
  // own isolated app instance (see useSession.ts/App.tsx's isDemoMode checks) that never touches
  // the shared "current session" storage, so it can't conflict with the tab "Start Tinkering" led
  // to at all.
  function handleSeeSample() {
    window.open(demoModeUrl(), "_blank", "noopener,noreferrer");
  }

  const hasClubs = sessionApi.session.clubs.length > 0;
  const dataHasResults = hasProcessedData(sessionApi.session);
  const visibleTabs = TABS.filter((t) => {
    if (t === "Data") return hasClubs;
    if (t === "Dashboard" || t === "Recommendations") return dataHasResults;
    return true; // Landing, History
  });

  return (
    <div className="flex min-h-svh flex-col">
      <header className="no-print sticky top-0 z-10 border-b border-[#e5e2dc] bg-[#faf9f6]/92 px-3 py-2 backdrop-blur sm:px-4 sm:py-3">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:flex-nowrap">
          <button
            type="button"
            onClick={() => setTab("Landing")}
            className="flex min-w-0 shrink-0 items-center gap-2.5"
          >
            <CompassIcon />
            <h1 className="truncate text-base font-bold uppercase tracking-tight text-[#1c1b18] sm:text-lg">
              Tinker Tool
            </h1>
          </button>
          <div className="order-3 flex shrink-0 items-center gap-2 sm:order-none sm:gap-3">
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
          </div>
          {/* w-full forces its own line in the flex-wrap row on mobile (title + toggles share the
             row above it); at sm+ it drops back into the single row alongside them, scrolling
             internally if the tabs still don't all fit. */}
          <nav className="order-2 flex w-full min-w-0 gap-1 overflow-x-auto sm:order-none sm:w-auto sm:flex-1">
            {visibleTabs.map((t) => {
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
                  {TAB_LABELS[t]}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="flex-1 bg-[#faf9f6]">
        {tab === "Landing" && (
          <LandingPage
            session={sessionApi.session}
            handedness={handedness}
            onStartTinkering={() => setShowIntake(true)}
            onViewReport={() => setTab("Dashboard")}
            onSeeSample={handleSeeSample}
          />
        )}
        {tab === "Data" && (
          <DataEntryPage
            session={sessionApi.session}
            sessionApi={sessionApi}
            equipmentApi={equipmentApi}
            units={units}
            fittingFocus={fittingFocus}
            onRunAnalysis={() => setTab("Dashboard")}
          />
        )}
        {tab === "Recommendations" && (
          <FitterPage
            session={sessionApi.session}
            equipment={equipmentApi.equipment}
            handedness={handedness}
            fittingFocus={fittingFocus}
            budgetUSD={budgetUSD}
          />
        )}
        {tab === "Dashboard" && (
          <ReportPage
            session={sessionApi.session}
            equipment={equipmentApi.equipment}
            handedness={handedness}
            units={units}
            fittingFocus={fittingFocus}
          />
        )}
        {tab === "History" && (
          <SessionsPage
            session={sessionApi.session}
            onLoad={(s) => {
              sessionApi.setSession(s);
              setTab("Data");
            }}
            onStartNew={sessionApi.startNewSession}
            units={units}
          />
        )}
      </main>

      {showIntake && (
        <StartTinkeringModal
          fittingFocus={fittingFocus}
          onChangeFittingFocus={setFittingFocus}
          ballId={equipmentApi.equipment.current.ballId}
          onChangeBall={(id) => equipmentApi.setBall("current", id ?? "")}
          budgetUSD={budgetUSD}
          onChangeBudget={setBudget}
          units={units}
          onChangeUnits={setUnits}
          handedness={handedness}
          onChangeHandedness={setHandedness}
          onClose={() => setShowIntake(false)}
          onSubmit={handleStartAnalysis}
        />
      )}
    </div>
  );
}

export default App;
