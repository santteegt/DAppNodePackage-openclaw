const API_BASE = "/api/config";

export interface FileNode {
  name: string;
  path: string;
  type: "file" | "directory";
  children?: FileNode[];
}

export async function fetchWorkspaces(): Promise<FileNode[]> {
  const res = await fetch(`${API_BASE}/workspaces`);
  if (!res.ok) throw new Error(`Failed to fetch workspaces: ${res.statusText}`);
  const data = await res.json();
  return data.tree;
}

export async function fetchFile(filePath: string): Promise<string> {
  const res = await fetch(
    `${API_BASE}/file?path=${encodeURIComponent(filePath)}`
  );
  if (!res.ok) throw new Error(`Failed to fetch file: ${res.statusText}`);
  const data = await res.json();
  return data.content;
}

export async function saveFile(
  path: string,
  content: string
): Promise<void> {
  const res = await fetch(`${API_BASE}/file`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path, content }),
  });
  if (!res.ok) throw new Error(`Failed to save file: ${res.statusText}`);
}

export async function fetchEndpoints(): Promise<{ webUI: string }> {
  const res = await fetch(`${API_BASE}/endpoints`);
  if (!res.ok) throw new Error(`Failed to fetch endpoints: ${res.statusText}`);
  return res.json();
}
