import { useState } from "react";
import { useSession } from "./hooks/useSession";
import { DataEntryPage } from "./pages/DataEntryPage";
import { EquipmentPage } from "./pages/EquipmentPage";
import { ReportPage } from "./pages/ReportPage";
import { SessionsPage } from "./pages/SessionsPage";
import { useEquipmentSet } from "./hooks/useEquipmentSet";

const TABS = ["Data Entry", "Equipment", "Report", "Sessions"] as const;
type Tab = (typeof TABS)[number];

function App() {
  const [tab, setTab] = useState<Tab>("Data Entry");
  const sessionApi = useSession();
  const equipmentApi = useEquipmentSet();

  return (
    <div className="flex min-h-svh flex-col">
      <header className="no-print sticky top-0 z-10 border-b border-zinc-800 bg-zinc-950/90 px-4 py-3 backdrop-blur">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-black text-zinc-950"
              style={{
                background: "linear-gradient(135deg, var(--cat-driver), var(--cat-wood))",
              }}
            >
              TT
            </span>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-zinc-100">Tinker Tool</h1>
              <p className="text-xs text-zinc-500">Club fitting analysis</p>
            </div>
          </div>
          <nav className="flex gap-1">
            {TABS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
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
