import { useState } from "react";
import { useSession } from "./hooks/useSession";
import { DataEntryPage } from "./pages/DataEntryPage";
import { EquipmentPage } from "./pages/EquipmentPage";
import { ReportPage } from "./pages/ReportPage";
import { useEquipmentSet } from "./hooks/useEquipmentSet";

const TABS = ["Data Entry", "Equipment", "Report"] as const;
type Tab = (typeof TABS)[number];

function App() {
  const [tab, setTab] = useState<Tab>("Data Entry");
  const sessionApi = useSession();
  const equipmentApi = useEquipmentSet();

  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b border-zinc-800 bg-zinc-950 px-4 py-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-numeric text-lg font-bold tracking-tight text-zinc-100">
              TINKER TOOL
            </h1>
            <p className="text-xs text-zinc-500">Club fitting analysis</p>
          </div>
          <nav className="flex gap-1">
            {TABS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`rounded px-3 py-1.5 text-sm ${
                  tab === t
                    ? "bg-purple-600 text-white"
                    : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
                }`}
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
      </main>
    </div>
  );
}

export default App;
