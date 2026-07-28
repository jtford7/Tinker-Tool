import { useState } from "react";
import { useSession } from "./hooks/useSession";
import { useSavedSessions } from "./hooks/useSavedSessions";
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
import { clubMatchesFocus, type FittingFocus } from "./types/club";
import type { Session } from "./types/shot";
import { computeClubStats, flagOutliers } from "./lib/aggregate";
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

/** How much of a session falls inside a fitting focus, 0-1 — used to rank saved sessions when more
 *  than one matches, since a session entirely of irons is a better "Irons" match than one that's
 *  mostly irons plus a stray driver entry. Sessions don't carry an explicit focus tag; this reads
 *  it off the clubs actually logged, the same way SessionsPage's history label already does. */
function sessionFocusScore(s: Session, focus: FittingFocus): number {
  if (focus === "full-bag" || s.clubs.length === 0) return s.clubs.length > 0 ? 1 : 0;
  const matching = s.clubs.filter((c) => clubMatchesFocus(c.club, focus)).length;
  return matching / s.clubs.length;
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
  const [tab, setTab] = useState<Tab>("Landing");
  const sessionApi = useSession();
  const savedSessionsApi = useSavedSessions();
  const equipmentApi = useEquipmentSet();
  const { handedness, setHandedness } = useHandedness();
  const { units, setUnits } = useUnits();
  const { fittingFocus, setFittingFocus } = useFittingFocus();
  const { budgetUSD, setBudget } = useBudget();
  const [showIntake, setShowIntake] = useState(false);

  // Fires once the "Start Tinkering" intake modal is answered (or skipped — every field there has
  // a sane default already). Shouldn't always drop the golfer into a blank Driver prompt either —
  // if the in-progress session already fits the chosen focus, resume it as-is; otherwise pull in
  // whichever saved session best matches that focus (most in-focus, then most recent) so returning
  // to, say, "Irons" reopens prior iron data instead of re-asking for it. Only truly new territory
  // (nothing logged for this focus anywhere) falls through to DataEntryPage's empty-session prompt.
  function handleStartAnalysis() {
    const currentMatches = sessionApi.session.clubs.some((c) => clubMatchesFocus(c.club, fittingFocus));
    if (!currentMatches) {
      const candidates = savedSessionsApi.sessions
        .map((s) => ({ s, score: sessionFocusScore(s, fittingFocus) }))
        .filter((c) => c.score > 0)
        .sort((a, b) => b.score - a.score || b.s.date.localeCompare(a.s.date));
      if (candidates.length > 0) sessionApi.setSession(candidates[0].s);
    }
    setShowIntake(false);
    setTab("Data");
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
