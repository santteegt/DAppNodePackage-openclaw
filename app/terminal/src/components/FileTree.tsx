import { useState } from "react";
import type { FileNode } from "../api";

interface FileTreeProps {
  nodes: FileNode[];
  selectedPath: string | null;
  onSelectFile: (path: string) => void;
  depth?: number;
}

interface TreeNodeProps {
  node: FileNode;
  selectedPath: string | null;
  onSelectFile: (path: string) => void;
  depth: number;
}

function TreeNode({ node, selectedPath, onSelectFile, depth }: TreeNodeProps) {
  const [expanded, setExpanded] = useState(depth === 0);

  if (node.type === "directory") {
    return (
      <li>
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="w-full text-left text-sm px-2 py-1 rounded flex items-center gap-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          style={{ paddingLeft: `${depth * 12 + 8}px` }}
        >
          <span className="w-4 text-center text-xs text-slate-500">
            {expanded ? "▾" : "▸"}
          </span>
          <span className="text-slate-500">📁</span>
          <span className="truncate">{node.name}</span>
        </button>
        {expanded && node.children && (
          <ul className="space-y-0.5">
            {node.children.map((child) => (
              <TreeNode
                key={child.path}
                node={child}
                selectedPath={selectedPath}
                onSelectFile={onSelectFile}
                depth={depth + 1}
              />
            ))}
          </ul>
        )}
      </li>
    );
  }

  const isSelected = node.path === selectedPath;
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelectFile(node.path)}
        className={`w-full text-left text-sm px-2 py-1 rounded flex items-center gap-1.5 ${
          isSelected
            ? "bg-slate-700 text-slate-100"
            : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
        }`}
        style={{ paddingLeft: `${depth * 12 + 8 + 20}px` }}
      >
        <span className="text-slate-500">📄</span>
        <span className="truncate">{node.name}</span>
      </button>
    </li>
  );
}

export function FileTree({
  nodes,
  selectedPath,
  onSelectFile,
  depth = 0,
}: FileTreeProps) {
  if (nodes.length === 0) {
    return (
      <div className="px-2 py-4 text-center text-sm text-slate-500">
        No .md files in workspace
      </div>
    );
  }

  return (
    <ul className="space-y-0.5">
      {nodes.map((node) => (
        <TreeNode
          key={node.path}
          node={node}
          selectedPath={selectedPath}
          onSelectFile={onSelectFile}
          depth={depth}
        />
      ))}
    </ul>
  );
}
