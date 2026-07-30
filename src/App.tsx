import { lazy, Suspense, useEffect, useState } from "react";
import { useSession } from "./hooks/useSession";
import { LandingPage } from "./pages/LandingPage";
import { useEquipmentSet } from "./hooks/useEquipmentSet";
import { useHandedness } from "./hooks/useHandedness";
import { useUnits } from "./hooks/useUnits";
import { useFittingFocus } from "./hooks/useFittingFocus";
import { useBudget } from "./hooks/useBudget";
import { useHandicapIndex } from "./hooks/useHandicapIndex";
import { useAuth } from "./hooks/useAuth";
import { useSavedSessions } from "./hooks/useSavedSessions";
import { useStaticFitInputs } from "./hooks/useStaticFitInputs";
import type { Session } from "./types/shot";
import { computeClubStats, flagOutliers } from "./lib/aggregate";
import { buildSampleSession } from "./lib/sampleSession";
import { loadEquipmentCatalog } from "./data/equipment";
import { ErrorBoundary } from "./components/ErrorBoundary";

// Lazy-loaded — every one of these pulls in its own chunk of business logic (analysis, template/
// XLSX libraries, the fitter recommendation engine) that only matters once a golfer actually
// reaches that tab or opens that modal. Landing stays eager since it's the first thing rendered;
// splitting the rest keeps the initial bundle to what a first-time visitor's landing view needs.
const DataEntryPage = lazy(() => import("./pages/DataEntryPage").then((m) => ({ default: m.DataEntryPage })));
const ReportPage = lazy(() => import("./pages/ReportPage").then((m) => ({ default: m.ReportPage })));
const FitterPage = lazy(() => import("./pages/FitterPage").then((m) => ({ default: m.FitterPage })));
const SessionsPage = lazy(() => import("./pages/SessionsPage").then((m) => ({ default: m.SessionsPage })));
const StartTinkeringModal = lazy(() => import("./components/StartTinkeringModal").then((m) => ({ default: m.StartTinkeringModal })));
const SampleDashboardModal = lazy(() => import("./components/SampleDashboardModal").then((m) => ({ default: m.SampleDashboardModal })));
const AuthModal = lazy(() => import("./components/AuthModal").then((m) => ({ default: m.AuthModal })));

function PageLoading() {
  return (
    <div className="p-4 text-sm text-[rgba(28,27,24,0.5)]">Loading…</div>
  );
}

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
  const [tab, setTab] = useState<Tab>("Landing");
  const sessionApi = useSession();
  const equipmentApi = useEquipmentSet();
  const { handedness, setHandedness } = useHandedness();
  const { units, setUnits } = useUnits();
  const { fittingFocus, setFittingFocus } = useFittingFocus();
  const { budgetUSD, setBudget } = useBudget();
  const { handicapIndex, setHandicapIndex } = useHandicapIndex();
  const { heightIn, setHeightIn, wristToFloorIn, setWristToFloorIn } = useStaticFitInputs();
  const [showIntake, setShowIntake] = useState(false);
  const auth = useAuth();
  const savedSessionsApi = useSavedSessions(auth.user?.id ?? null);
  const [showAuth, setShowAuth] = useState(false);

  // Equipment catalog (heads/shafts/balls) now lives in Supabase instead of bundled JSON, so it
  // has to be fetched before anything that reads HEADS/SHAFTS/BALLS can safely render — those
  // arrays are consumed synchronously all over (analysis, template, fitter code), so gating the
  // whole app behind one fetch here is simpler than threading a loading state through every caller.
  const [catalogStatus, setCatalogStatus] = useState<"loading" | "ready" | "error">("loading");
  // Set when a live fetch failed but a previously cached catalog (see data/equipment.ts) covered
  // for it — the app still works, but the equipment list may be missing recent additions, so a
  // small dismissible notice says so instead of silently pretending the data is current.
  const [staleCatalogNotice, setStaleCatalogNotice] = useState<string | null>(null);
  useEffect(() => {
    loadEquipmentCatalog()
      .then(({ usingCache, cachedAt }) => {
        setCatalogStatus("ready");
        if (usingCache) {
          const when = cachedAt ? new Date(cachedAt).toLocaleDateString() : "an earlier session";
          setStaleCatalogNotice(`Couldn't reach the equipment database — showing a cached copy from ${when}. Some recent additions may be missing.`);
        }
      })
      .catch((e) => {
        console.error(e);
        setCatalogStatus("error");
      });
  }, []);

  // "View sample dashboard" — an overlay on top of the current page rather than swapping it out
  // (same-tab navigation would wipe out in-progress Data entry; a popout tab split the sample into
  // a separate window). Built once on first open and cached so its ids stay stable across re-
  // renders, and entirely independent of sessionApi/localStorage — it's never saved to History.
  const [showSampleModal, setShowSampleModal] = useState(false);
  const [sampleSession, setSampleSession] = useState<Session | null>(null);

  // "Start Tinkering" itself is the deliberate new-start action — guards against silently
  // discarding real unsaved work already in progress, same confirm as before, just moved here
  // (from the intake's submit) so it fires before the golfer spends time answering the intake for
  // a session they might then decline to start. Resets ball/handicap/budget to blank right here
  // too — those are answers about *this* fitting session, not sticky app-wide prefs the way units/
  // handedness are, so the intake shouldn't open pre-filled with a previous session's ball or
  // budget as if it were still current. Doing this at open time (not after intake submit) matters:
  // the intake's own submit already writes the golfer's just-typed answers into these same hooks
  // before calling onSubmit, so resetting after that would immediately erase what they just chose.
  function handleOpenIntake() {
    if (
      sessionApi.session.clubs.length > 0 &&
      !confirm(`Start fresh? "${sessionApi.session.name}" has unsaved data that will be lost unless you've already saved it.`)
    ) {
      return;
    }
    equipmentApi.setBall("current", "");
    setHandicapIndex(undefined);
    setBudget(0);
    setShowIntake(true);
  }

  // Fires once the "Start Tinkering" intake modal is answered (or skipped — every field there has
  // a sane default already, from handleOpenIntake's reset above).
  function handleStartAnalysis() {
    sessionApi.startNewSession();
    setShowIntake(false);
    setTab("Data");
  }

  function handleSeeSample() {
    setSampleSession((prev) => prev ?? buildSampleSession());
    setShowSampleModal(true);
  }

  const hasClubs = sessionApi.session.clubs.length > 0;
  const dataHasResults = hasProcessedData(sessionApi.session);
  const visibleTabs = TABS.filter((t) => {
    if (t === "Data") return hasClubs;
    if (t === "Dashboard" || t === "Recommendations") return dataHasResults;
    return true; // Landing, History
  });

  if (catalogStatus !== "ready") {
    return (
      <div className="flex min-h-svh items-center justify-center bg-[#faf9f6] px-4">
        <div className="max-w-sm text-center">
          {catalogStatus === "loading" ? (
            <>
              <div className="mb-3 font-mono text-xs font-semibold uppercase tracking-wide text-[#1e4d36]">
                Loading
              </div>
              <p className="text-sm text-[rgba(28,27,24,0.6)]">Loading the equipment catalog…</p>
            </>
          ) : (
            <>
              <div className="mb-3 font-mono text-xs font-semibold uppercase tracking-wide text-[#b3261e]">
                Couldn't load equipment data
              </div>
              <p className="text-sm text-[rgba(28,27,24,0.6)]">
                Check your connection and reload the page. If this keeps happening, the equipment
                database may be unreachable.
              </p>
            </>
          )}
        </div>
      </div>
    );
  }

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
          {/* w-full forces its own line in the flex-wrap row on mobile; at sm+ it drops back into
             the single row, scrolling internally if the tabs still don't all fit. RH/LH and units
             live only in the "Start Tinkering" intake now, not as a persistent header control. */}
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
          <div className="order-3 flex shrink-0 items-center gap-2 sm:order-none">
            {auth.user ? (
              <>
                <span className="hidden max-w-[140px] truncate text-xs text-[rgba(28,27,24,0.55)] sm:inline">
                  {auth.user.email}
                </span>
                <button
                  type="button"
                  onClick={() => auth.signOut()}
                  className="whitespace-nowrap rounded-md border border-[#e5e2dc] px-2.5 py-1.5 text-xs font-medium text-[#1c1b18] hover:bg-[#f1efe9]"
                >
                  Sign out
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuth(true)}
                className="whitespace-nowrap rounded-md border border-[#e5e2dc] px-2.5 py-1.5 text-xs font-medium text-[#1c1b18] hover:bg-[#f1efe9]"
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      {staleCatalogNotice && (
        <div className="no-print flex items-center justify-between gap-3 border-b border-[rgba(184,134,11,0.35)] bg-[rgba(184,134,11,0.08)] px-3 py-1.5 text-xs text-[#8a6508] sm:px-4">
          <span>{staleCatalogNotice}</span>
          <button
            type="button"
            onClick={() => setStaleCatalogNotice(null)}
            aria-label="Dismiss"
            className="shrink-0 text-[#8a6508] hover:opacity-70"
          >
            ✕
          </button>
        </div>
      )}

      <main className="flex-1 bg-[#faf9f6]">
        <ErrorBoundary>
        <Suspense fallback={<PageLoading />}>
          {tab === "Landing" && (
            <LandingPage
              session={sessionApi.session}
              handedness={handedness}
              onStartTinkering={handleOpenIntake}
              onSeeSample={handleSeeSample}
            />
          )}
          {tab === "Data" && (
            <DataEntryPage
              session={sessionApi.session}
              sessionApi={sessionApi}
              equipmentApi={equipmentApi}
              savedSessionsApi={savedSessionsApi}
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
              heightIn={heightIn}
              wristToFloorIn={wristToFloorIn}
            />
          )}
          {tab === "Dashboard" && (
            <ReportPage
              session={sessionApi.session}
              equipment={equipmentApi.equipment}
              handedness={handedness}
              units={units}
              fittingFocus={fittingFocus}
              handicapIndex={handicapIndex}
              onViewRecommendations={() => setTab("Recommendations")}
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
              savedSessionsApi={savedSessionsApi}
            />
          )}
        </Suspense>
        </ErrorBoundary>
      </main>

      <ErrorBoundary>
      <Suspense fallback={null}>
        {showAuth && <AuthModal auth={auth} onClose={() => setShowAuth(false)} />}

        {showIntake && (
          <StartTinkeringModal
            fittingFocus={fittingFocus}
            onChangeFittingFocus={setFittingFocus}
            ballId={equipmentApi.equipment.current.ballId}
            onChangeBall={(id) => equipmentApi.setBall("current", id ?? "")}
            handicapIndex={handicapIndex}
            onChangeHandicapIndex={setHandicapIndex}
            heightIn={heightIn}
            onChangeHeightIn={setHeightIn}
            wristToFloorIn={wristToFloorIn}
            onChangeWristToFloorIn={setWristToFloorIn}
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

        {showSampleModal && sampleSession && (
          <SampleDashboardModal
            session={sampleSession}
            equipment={equipmentApi.equipment}
            handedness={handedness}
            units={units}
            fittingFocus={fittingFocus}
            onClose={() => setShowSampleModal(false)}
          />
        )}
      </Suspense>
      </ErrorBoundary>
    </div>
  );
}

export default App;
