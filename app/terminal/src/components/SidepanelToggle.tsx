export function SidepanelToggle({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="group fixed right-0 top-1/2 -translate-y-1/2 z-40 w-8 h-16 rounded-l-lg bg-slate-800 border border-r-0 border-slate-700 text-slate-400 hover:text-slate-100 hover:bg-slate-700 shadow-lg transition-colors flex items-center justify-center"
      aria-label="Open WebUI panel"
    >
      <svg
        className="w-4 h-4 group-hover:scale-110 transition-transform"
        fill="none"
        viewBox="0 0 24 24"
        strokeWidth={2}
        stroke="currentColor"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
      </svg>
    </button>
  );
}
