import { Tab } from "@headlessui/react";
import { Terminal } from "./components/Terminal";
import { AssistantConfig } from "./components/AssistantConfig";

function classNames(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export default function App() {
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
        <Tab.Group as="div" className="flex flex-col flex-1 min-h-0 min-w-0 w-full">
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
              Assistant Config
            </Tab>
          </Tab.List>
          <Tab.Panels className="flex-1 flex flex-col min-h-0 min-w-0 w-full">
            <Tab.Panel className="flex-1 flex flex-col min-h-0 min-w-0 w-full">
              <div className="flex-1 min-w-0 w-full rounded-lg border border-slate-700 overflow-hidden bg-slate-950 shadow-xl">
                <Terminal />
              </div>
            </Tab.Panel>
            <Tab.Panel className="flex-1 flex flex-col min-h-0">
              <div className="flex-1 rounded-lg border border-slate-700 overflow-hidden bg-slate-950 shadow-xl">
                <AssistantConfig />
              </div>
            </Tab.Panel>
          </Tab.Panels>
        </Tab.Group>
      </main>
    </div>
  );
}
