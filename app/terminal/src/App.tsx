import { Terminal } from "./components/Terminal";

export default function App() {
  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
      <header className="px-6 py-4 border-b border-slate-700">
        <h1 className="text-xl font-semibold tracking-tight">OpenClaw Terminal</h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Connect to the gateway and run CLI commands
        </p>
      </header>
      <main className="flex-1 flex flex-col min-h-0 p-4">
        <div className="flex-1 rounded-lg border border-slate-700 overflow-hidden bg-slate-950 shadow-xl">
          <Terminal />
        </div>
      </main>
    </div>
  );
}
