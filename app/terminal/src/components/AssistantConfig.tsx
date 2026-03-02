import { useState, useEffect, useCallback } from "react";
import ReactMde from "react-mde";
import "react-mde/lib/styles/css/react-mde-all.css";

const STORAGE_KEY = "openclaw-assistant-config-sample";

const SAMPLE_FILE = "sample.md";

const defaultContent = `# Assistant Config

Edit this file to configure your OpenClaw assistant.

- Use **markdown** for formatting.
- Changes are saved to this browser (localStorage).
`;

function loadContent(): string {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ?? defaultContent;
  } catch {
    return defaultContent;
  }
}

function saveContent(content: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, content);
  } catch (e) {
    console.warn("Failed to save to localStorage:", e);
  }
}

export function AssistantConfig() {
  const [selectedFile, setSelectedFile] = useState<string>(SAMPLE_FILE);
  const [content, setContent] = useState<string>(loadContent);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved">("idle");

  useEffect(() => {
    if (selectedFile === SAMPLE_FILE) {
      setContent(loadContent());
    }
  }, [selectedFile]);

  const handleSave = useCallback(() => {
    saveContent(content);
    setSaveStatus("saved");
    setTimeout(() => setSaveStatus("idle"), 1500);
  }, [content]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSave]);

  const generateMarkdownPreview = useCallback((_markdown: string) => {
    return Promise.resolve(null);
  }, []);

  return (
    <div className="h-full flex flex-col">
      <div className="flex flex-1 min-h-0">
        {/* File tree */}
        <aside className="w-48 shrink-0 border-r border-slate-700 bg-slate-900/50 p-2">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider px-2 py-1">
            Files
          </div>
          <ul className="mt-1 space-y-0.5">
            <li className="text-slate-400 text-sm px-2 py-1">📁 Assistant</li>
            <li>
              <button
                type="button"
                onClick={() => setSelectedFile(SAMPLE_FILE)}
                className={`w-full text-left text-sm px-2 py-1.5 rounded flex items-center gap-2 ${
                  selectedFile === SAMPLE_FILE
                    ? "bg-slate-700 text-slate-100"
                    : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                }`}
              >
                <span className="text-slate-500">📄</span>
                {SAMPLE_FILE}
              </button>
            </li>
          </ul>
        </aside>

        {/* Editor area */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex items-center justify-between px-3 py-2 border-b border-slate-700 bg-slate-900/50 shrink-0">
            <span className="text-sm text-slate-400">{selectedFile}</span>
            <div className="flex items-center gap-2">
              {saveStatus === "saved" && (
                <span className="text-xs text-emerald-400">Saved</span>
              )}
              <button
                type="button"
                onClick={handleSave}
                className="px-3 py-1.5 text-sm font-medium rounded bg-slate-700 text-slate-200 hover:bg-slate-600"
              >
                Save
              </button>
            </div>
          </div>
          <div className="assistant-config-editor flex-1 min-h-0 overflow-auto w-full">
            <ReactMde
              value={content}
              onChange={setContent}
              selectedTab="write"
              onTabChange={() => {}}
              generateMarkdownPreview={generateMarkdownPreview}
              disablePreview
              toolbarCommands={[]}
              minEditorHeight={280}
              childProps={{
                textArea: {
                  placeholder: "Write markdown here…",
                  className:
                    "w-full bg-slate-950 text-slate-100 border-0 focus:ring-0 font-mono text-sm p-4 caret-slate-100",
                },
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
