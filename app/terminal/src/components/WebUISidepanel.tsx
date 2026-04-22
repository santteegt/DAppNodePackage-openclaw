import { useRef, useCallback, useEffect } from "react";
import { Transition, TransitionChild } from "@headlessui/react";

interface WebUISidepanelProps {
  isOpen: boolean;
  onClose: () => void;
  webUiUrl: string;
}

const MIN_WIDTH_VW = 30;
const MAX_WIDTH_VW = 66.67;
const DEFAULT_WIDTH_VW = 50;

export function WebUISidepanel({ isOpen, onClose, webUiUrl }: WebUISidepanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const widthRef = useRef(DEFAULT_WIDTH_VW);
  const draggingRef = useRef(false);

  const applyWidth = useCallback((vw: number) => {
    widthRef.current = vw;
    if (panelRef.current) {
      panelRef.current.style.width = `${vw}vw`;
    }
  }, []);

  const onMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      draggingRef.current = true;
      document.body.classList.add("select-none");
      if (iframeRef.current) {
        iframeRef.current.style.pointerEvents = "none";
      }

      const onMouseMove = (ev: MouseEvent) => {
        if (!draggingRef.current) return;
        const vw = ((window.innerWidth - ev.clientX) / window.innerWidth) * 100;
        applyWidth(Math.min(MAX_WIDTH_VW, Math.max(MIN_WIDTH_VW, vw)));
      };

      const onMouseUp = () => {
        draggingRef.current = false;
        document.body.classList.remove("select-none");
        if (iframeRef.current) {
          iframeRef.current.style.pointerEvents = "";
        }
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
      };

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    },
    [applyWidth]
  );

  useEffect(() => {
    if (isOpen) {
      applyWidth(DEFAULT_WIDTH_VW);
    }
  }, [isOpen, applyWidth]);

  return (
    <Transition show={isOpen}>
      {/* Backdrop */}
      <TransitionChild
        as="div"
        enter="transition-opacity duration-300 ease-out"
        enterFrom="opacity-0"
        enterTo="opacity-100"
        leave="transition-opacity duration-200 ease-in"
        leaveFrom="opacity-100"
        leaveTo="opacity-0"
        className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
        onClick={onClose}
      />

      {/* Panel */}
      <TransitionChild
        as="div"
        enter="transition-transform duration-300 ease-out"
        enterFrom="translate-x-full"
        enterTo="translate-x-0"
        leave="transition-transform duration-200 ease-in"
        leaveFrom="translate-x-0"
        leaveTo="translate-x-full"
      >
        <div
          ref={panelRef}
          className="fixed top-0 right-0 h-full z-50 flex flex-col bg-slate-900/95 backdrop-blur-sm border-l border-slate-700 shadow-2xl"
          style={{ width: `${DEFAULT_WIDTH_VW}vw`, maxWidth: `${MAX_WIDTH_VW}vw` }}
        >
          {/* Resize handle */}
          <div
            onMouseDown={onMouseDown}
            className="absolute left-0 top-0 h-full w-2 cursor-col-resize z-10 flex items-center justify-center group"
          >
            <div className="w-1 h-10 rounded-full bg-slate-600 group-hover:bg-slate-400 transition-colors" />
          </div>

          {/* Header */}
          <div className="flex items-center gap-3 px-5 py-3 border-b border-slate-700 shrink-0">
            <img src="/openclaw-logo-text.png" alt="OpenClaw" className="h-5 object-contain" />
            <span className="text-sm font-medium text-slate-200 flex-1">OpenClaw WebUI</span>
            <button
              onClick={onClose}
              className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-700/60 transition-colors"
              aria-label="Close WebUI panel"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Iframe body - target may block framing via CSP frame-ancestors; fallback opens in new tab */}
          <div className="flex-1 min-h-0 flex flex-col">
            {webUiUrl && (
              <>
                <iframe
                  ref={iframeRef}
                  src={webUiUrl}
                  className="w-full h-full border-0 flex-1 min-h-0"
                  allow="clipboard-read; clipboard-write"
                  title="OpenClaw WebUI"
                />
                <div className="shrink-0 px-4 py-2 border-t border-slate-700 bg-slate-800/80 flex items-center justify-between gap-3">
                  <p className="text-xs text-slate-400">
                    If the WebUI does not load (blocked by CSP), open it in a new tab.
                  </p>
                  <a
                    href={webUiUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-sky-400 hover:text-sky-300 whitespace-nowrap"
                  >
                    Open in new tab →
                  </a>
                </div>
              </>
            )}
          </div>
        </div>
      </TransitionChild>
    </Transition>
  );
}
