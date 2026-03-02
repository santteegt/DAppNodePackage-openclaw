import { useEffect, useRef } from "react";
import { Terminal as XTerm } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import "@xterm/xterm/css/xterm.css";

function getWebSocketUrl(): string {
  const envUrl = import.meta.env.VITE_TERMINAL_WS_URL;
  if (envUrl) return envUrl;
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  const host = window.location.host;
  return `${protocol}//${host}/ws/terminal`;
}

export function Terminal() {
  const containerRef = useRef<HTMLDivElement>(null);
  const terminalRef = useRef<XTerm | null>(null);
  const fitRef = useRef<FitAddon | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const term = new XTerm({
      cursorBlink: true,
      fontSize: 14,
      fontFamily: "ui-monospace, monospace",
      theme: {
        background: "#0f172a",
        foreground: "#e2e8f0",
        cursor: "#e2e8f0",
        cursorAccent: "#0f172a",
        selectionBackground: "#475569",
      },
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(containerRef.current);

    const MIN_CONTAINER_WIDTH = 100;
    const safeFit = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.offsetWidth;
      if (w >= MIN_CONTAINER_WIDTH) {
        fitAddon.fit();
        const dims = { cols: term.cols, rows: term.rows };
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: "resize", ...dims }));
        }
      }
    };

    safeFit();
    terminalRef.current = term;
    fitRef.current = fitAddon;

    // Re-fit after layout/paint so we get correct width (e.g. when tab is visible)
    const rafId = requestAnimationFrame(safeFit);

    const url = getWebSocketUrl();
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.binaryType = "arraybuffer";

    ws.onopen = () => {
      term.writeln("\r\n\x1b[32mConnected to OpenClaw gateway.\x1b[0m\r\n");
      safeFit();
    };

    ws.onmessage = (event) => {
      const data =
        typeof event.data === "string"
          ? event.data
          : new TextDecoder().decode(event.data);
      term.write(data);
    };

    ws.onclose = () => {
      term.writeln("\r\n\x1b[31mConnection closed.\x1b[0m\r\n");
    };

    ws.onerror = () => {
      term.writeln("\r\n\x1b[31mWebSocket error.\x1b[0m\r\n");
    };

    term.onData((data) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(data);
      }
    });

    term.onResize(({ cols, rows }) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "resize", cols, rows }));
      }
    });

    const resizeObserver = new ResizeObserver(safeFit);
    resizeObserver.observe(containerRef.current);

    // Re-fit when terminal becomes visible (e.g. user switches to Terminal tab)
    const container = containerRef.current;
    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) safeFit();
      },
      { threshold: 0.1, root: null }
    );
    intersectionObserver.observe(container);

    // Delayed fits to catch late layout (tab visible, fonts loaded, etc.)
    const t1 = setTimeout(safeFit, 100);
    const t2 = setTimeout(safeFit, 500);
    const t3 = setTimeout(safeFit, 1000);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      intersectionObserver.disconnect();
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      ws.close();
      wsRef.current = null;
      term.dispose();
      terminalRef.current = null;
      fitRef.current = null;
    };
  }, []);

  return (
    <div className="h-full w-full min-w-0 flex flex-col rounded-xl border border-slate-700/80 bg-slate-900 shadow-lg overflow-hidden">
      {/* macOS-style title bar */}
      <div
        className="flex items-center gap-2 px-3 py-2 shrink-0"
        style={{ backgroundColor: "#1e293b" }}
      >
        <div className="flex gap-1.5">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: "#ff5f57" }}
          />
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: "#febc2e" }}
          />
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: "#28c840" }}
          />
        </div>
        <span className="text-slate-400 ml-2 text-sm">📁</span>
        <span className="text-slate-300 text-sm font-medium">
          OpenClaw — bash
        </span>
      </div>
      {/* Terminal content area with padding */}
      <div className="flex-1 min-h-0 min-w-0 w-full px-4 pb-4 pt-2 flex flex-col">
        <div
          ref={containerRef}
          className="h-full w-full min-w-0 flex-1 rounded"
          style={{ minHeight: 280, width: "100%" }}
        />
      </div>
    </div>
  );
}
