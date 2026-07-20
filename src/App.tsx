import { useState } from "react";
import { useSession } from "./hooks/useSession";
import { DataEntryPage } from "./pages/DataEntryPage";
import { EquipmentPage } from "./pages/EquipmentPage";
import { ReportPage } from "./pages/ReportPage";
import { SessionsPage } from "./pages/SessionsPage";
import { FitterPage } from "./pages/FitterPage";
import { useEquipmentSet } from "./hooks/useEquipmentSet";

const TABS = ["Data Entry", "Equipment", "Fitter", "Report", "Sessions"] as const;
type Tab = (typeof TABS)[number];

function App() {
  const [tab, setTab] = useState<Tab>("Data Entry");
  const sessionApi = useSession();
  const equipmentApi = useEquipmentSet();

  return (
    <div className="flex min-h-svh flex-col">
      <header className="no-print sticky top-0 z-10 border-b border-zinc-800 bg-zinc-950/90 px-3 py-2 backdrop-blur sm:px-4 sm:py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-2.5">
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black text-zinc-950 sm:h-8 sm:w-8 sm:text-sm"
              style={{
                background: "linear-gradient(135deg, var(--cat-driver), var(--cat-wood))",
              }}
            >
              TT
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight text-zinc-100 sm:text-lg">
                Tinker Tool
              </h1>
              <p className="hidden text-xs text-zinc-500 sm:block">Club fitting analysis</p>
            </div>
          </div>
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
      </header>

      <main className="flex-1 bg-zinc-950">
        {tab === "Data Entry" && (
          <DataEntryPage session={sessionApi.session} sessionApi={sessionApi} />
        )}
        {tab === "Equipment" && (
          <EquipmentPage
            equipment={equipmentApi.equipment}
            equipmentApi={equipmentApi}
            session={sessionApi.session}
          />
        )}
        {tab === "Fitter" && (
          <FitterPage session={sessionApi.session} equipment={equipmentApi.equipment} />
        )}
        {tab === "Report" && (
          <ReportPage session={sessionApi.session} equipment={equipmentApi.equipment} />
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
