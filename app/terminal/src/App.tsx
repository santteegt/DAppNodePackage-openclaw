import { useState, useEffect } from "react";
import { Tab } from "@headlessui/react";
import { Terminal } from "./components/Terminal";
import { AgentsConfig } from "./components/AgentsConfig";
import { CommandRecipes } from "./components/CommandRecipes";
import { SidepanelToggle } from "./components/SidepanelToggle";
import { WebUISidepanel } from "./components/WebUISidepanel";
import { fetchEndpoints } from "./api";

function classNames(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export default function App() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [sidepanelOpen, setSidepanelOpen] = useState(false);
  const [webUiUrl, setWebUiUrl] = useState("");

  useEffect(() => {
    fetchEndpoints()
      .then(({ webUI }) => setWebUiUrl(webUI))
      .catch((err) => console.error("Failed to fetch WebUI URL:", err));
  }, []);

  return (
    <div className="min-h-screen w-full min-w-0 bg-slate-900 text-slate-100 flex flex-col font-sans">
      <header className="px-6 py-4 border-b border-slate-700 flex items-center gap-3">
        <img
          src="/openclaw-logo-text.png"
          alt="OpenClaw"
          className="h-7 object-contain"
        />
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            OpenClaw Terminal
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Manage your OpenClaw instance from the terminal
          </p>
        </div>
      </header>
      <main className="flex-1 flex flex-col min-h-0 min-w-0 w-full max-w-full p-4 box-border">
        <Tab.Group
          selectedIndex={selectedIndex}
          onChange={setSelectedIndex}
          as="div"
          className="flex flex-col flex-1 min-h-0 min-w-0 w-full"
        >
          <Tab.List className="flex gap-1 border-b border-slate-700 mb-4">
            <Tab
              className={({ selected }) =>
                classNames(
                  "px-4 py-2 text-sm font-medium rounded-t-lg transition-colors",
                  selected
                    ? "bg-slate-800 text-slate-100 border border-slate-700 border-b-0 -mb-px"
                    : "text-slate-400 hover:text-slate-200"
                )
              }
            >
              Terminal
            </Tab>
            <Tab
              className={({ selected }) =>
                classNames(
                  "px-4 py-2 text-sm font-medium rounded-t-lg transition-colors",
                  selected
                    ? "bg-slate-800 text-slate-100 border border-slate-700 border-b-0 -mb-px"
                    : "text-slate-400 hover:text-slate-200"
                )
              }
            >
              Agents Config
            </Tab>
          </Tab.List>
          <Tab.Panels className="flex-1 flex flex-col min-h-0 min-w-0 w-full">
            <Tab.Panel
              static
              className={classNames(
                "flex-1 flex flex-col min-h-0 min-w-0 w-full",
                selectedIndex !== 0 && "hidden"
              )}
            >
              <div className="flex-1 flex flex-col min-h-0 min-w-0 w-full gap-3">
                <div className="flex-1 min-h-[300px] min-w-0 w-full rounded-lg border border-slate-700 overflow-hidden bg-slate-950 shadow-xl">
                  <Terminal />
                </div>
                <CommandRecipes />
              </div>
            </Tab.Panel>
            <Tab.Panel
              static
              className={classNames(
                "flex-1 flex flex-col min-h-0",
                selectedIndex !== 1 && "hidden"
              )}
            >
              <div className="flex-1 rounded-lg border border-slate-700 overflow-hidden bg-slate-950 shadow-xl">
                <AgentsConfig />
              </div>
            </Tab.Panel>
          </Tab.Panels>
        </Tab.Group>
      </main>

      {!sidepanelOpen && <SidepanelToggle onClick={() => setSidepanelOpen(true)} />}
      <WebUISidepanel isOpen={sidepanelOpen} onClose={() => setSidepanelOpen(false)} webUiUrl={webUiUrl} />
    </div>
  );
}
