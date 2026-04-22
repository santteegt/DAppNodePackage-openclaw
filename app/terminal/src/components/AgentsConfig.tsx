import { useState, useEffect, useCallback } from "react";
import { fetchWorkspaces, fetchFile, saveFile } from "../api";
import type { FileNode } from "../api";
import { FileTree } from "./FileTree";
import { MarkdownEditor } from "./MarkdownEditor";

type SaveStatus = "idle" | "saving" | "saved" | "error";

export function AgentsConfig() {
  const [tree, setTree] = useState<FileNode[]>([]);
  const [treeLoading, setTreeLoading] = useState(true);
  const [treeError, setTreeError] = useState<string | null>(null);

  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [originalContent, setOriginalContent] = useState("");
  const [content, setContent] = useState("");
  const [fileLoading, setFileLoading] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");

  const dirty = content !== originalContent;

  useEffect(() => {
    let cancelled = false;
    setTreeLoading(true);
    setTreeError(null);
    fetchWorkspaces()
      .then((data) => {
        if (!cancelled) setTree(data);
      })
      .catch((err: unknown) => {
        if (!cancelled)
          setTreeError(err instanceof Error ? err.message : "Failed to load workspaces");
      })
      .finally(() => {
        if (!cancelled) setTreeLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedPath) return;
    let cancelled = false;
    setFileLoading(true);
    setFileError(null);
    setSaveStatus("idle");
    fetchFile(selectedPath)
      .then((text) => {
        if (!cancelled) {
          setOriginalContent(text);
          setContent(text);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled)
          setFileError(err instanceof Error ? err.message : "Failed to load file");
      })
      .finally(() => {
        if (!cancelled) setFileLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedPath]);

  const handleSave = useCallback(async () => {
    if (!selectedPath || !dirty) return;
    setSaveStatus("saving");
    try {
      await saveFile(selectedPath, content);
      setOriginalContent(content);
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 2000);
    } catch {
      setSaveStatus("error");
    }
  }, [selectedPath, content, dirty]);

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

  return (
    <div className="h-screen flex flex-col">
      <div className="flex flex-1 min-h-0">
        {/* Sidebar — File tree */}
        <aside className="w-56 shrink-0 border-r border-slate-700 bg-slate-900/50 flex flex-col">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider px-3 py-2">
            Workspaces
          </div>
          <div className="flex-1 overflow-y-auto px-1 pb-2">
            {treeLoading && (
              <div className="flex items-center justify-center py-8">
                <svg
                  className="animate-spin h-5 w-5 text-slate-500"
                  viewBox="0 0 24 24"
                  fill="none"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  />
                </svg>
              </div>
            )}
            {treeError && (
              <p className="text-sm text-red-400 px-2 py-2">{treeError}</p>
            )}
            {!treeLoading && !treeError && (
              <FileTree
                nodes={tree}
                selectedPath={selectedPath}
                onSelectFile={setSelectedPath}
              />
            )}
          </div>
        </aside>

        {/* Editor area */}
        <div className="flex-1 flex flex-col min-w-0">
          {selectedPath ? (
            <>
              <div className="flex items-center justify-between px-3 py-2 border-b border-slate-700 bg-slate-900/50 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-sm text-slate-400 truncate">
                    {selectedPath}
                  </span>
                  {dirty && (
                    <span className="text-xs text-amber-400 shrink-0">
                      Modified
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {saveStatus === "saved" && (
                    <span className="text-xs text-emerald-400">Saved</span>
                  )}
                  {saveStatus === "error" && (
                    <span className="text-xs text-red-400">Save failed</span>
                  )}
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={!dirty || saveStatus === "saving"}
                    className={`px-3 py-1.5 text-sm font-medium rounded transition-colors ${
                      dirty && saveStatus !== "saving"
                        ? "bg-blue-600 text-white hover:bg-blue-500"
                        : "bg-slate-700 text-slate-400 cursor-not-allowed"
                    }`}
                  >
                    {saveStatus === "saving" ? "⇄ Saving…" : "🔄 Sync"}
                  </button>
                </div>
              </div>
              <div className="flex-1 min-h-0">
                {fileLoading ? (
                  <div className="flex items-center justify-center h-full">
                    <svg
                      className="animate-spin h-6 w-6 text-slate-500"
                      viewBox="0 0 24 24"
                      fill="none"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                      />
                    </svg>
                  </div>
                ) : fileError ? (
                  <div className="flex items-center justify-center h-full">
                    <p className="text-sm text-red-400">{fileError}</p>
                  </div>
                ) : (
                  <MarkdownEditor content={content} onChange={setContent} />
                )}
              </div>
            </>
          ) : tree.length === 0 ? (
            <div className="flex items-center justify-center h-full text-slate-500 text-sm">
              No .md files in workspace. Add markdown files to get started.
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-slate-500 text-sm">
              Select a file from the sidebar to begin editing
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
