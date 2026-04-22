import { Router } from "express";
import JSON5 from "json5";
import fsp from "node:fs/promises";
import path from "node:path";

const STATE_DIR =
  process.env.OPENCLAW_STATE_DIR ||
  (process.env.HOME ? path.join(process.env.HOME, ".openclaw") : "/home/node/.openclaw");

const WEB_UI_URL = process.env._DAPPNODE_GLOBAL_DOMAIN
  ? `https://gateway-openclaw-public.${process.env._DAPPNODE_GLOBAL_DOMAIN}/chat`
  : "http://gateway.openclaw.public.dappnode:18789/chat";

const router = Router();

function isWithinBase(resolved, base) {
  const normalizedBase = base.endsWith(path.sep) ? base : base + path.sep;
  return resolved === base || resolved.startsWith(normalizedBase);
}

async function walkDir(dirPath, baseDir) {
  const entries = await fsp.readdir(dirPath, { withFileTypes: true });
  const nodes = [];

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    const relPath = path.relative(baseDir, fullPath);

    if (entry.isDirectory()) {
      const children = await walkDir(fullPath, baseDir);
      // Only include directory if it contains .md files (directly or in subdirs)
      if (children.length > 0) {
        nodes.push({ name: entry.name, type: "directory", path: relPath, children });
      }
    } else {
      // Only include .md files
      if (entry.name.toLowerCase().endsWith(".md")) {
        nodes.push({ name: entry.name, type: "file", path: relPath });
      }
    }
  }

  return nodes.sort((a, b) => {
    if (a.type !== b.type) return a.type === "directory" ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

function extractWorkspaceDirs(config) {
  const dirs = new Set();
  if (config?.agents?.defaults?.workspace) {
    dirs.add(config.agents.defaults.workspace);
  }
  
  if (config?.agents?.list && typeof config.agents.list === "object") {
    for (const agent of Object.values(config.agents.list)) {
      if (agent.workspace) {
        dirs.add(agent.workspace);
      }
      // if (typeof agent !== "object" || agent === null) continue;
      // for (const key of ["workspace", "workDir", "workspaceDir", "cwd"]) {
      //   if (typeof agent[key] === "string") dirs.add(agent[key]);
      // }
    }
  }

  // if (config.mcpServers && typeof config.mcpServers === "object") {
  //   for (const server of Object.values(config.mcpServers)) {
  //     if (typeof server !== "object" || server === null) continue;
  //     for (const key of ["workspace", "workDir", "cwd"]) {
  //       if (typeof server[key] === "string") dirs.add(server[key]);
  //     }
  //   }
  // }

  // for (const key of ["workspace", "workDir", "workspaceDir"]) {
  //   if (typeof config[key] === "string") dirs.add(config[key]);
  // }

  return [...dirs];
}

router.get("/config/endpoints", async (_req, res) => {
  res.json({
    webUI: WEB_UI_URL,
  });
});

router.get("/config/workspaces", async (_req, res) => {
  try {
    const tree = [];
    const scannedPaths = new Set();
    const configPath = path.join(STATE_DIR, "openclaw.json");
    try {
      const raw = await fsp.readFile(configPath, "utf-8");
      const config = JSON5.parse(raw);
      const workspaceDirs = extractWorkspaceDirs(config);

      for (let dir of workspaceDirs) {
        if (dir.startsWith("~")) {
          dir = path.join(process.env.HOME, dir.slice(1));
        }
        const resolved = path.isAbsolute(dir) ? dir : path.resolve(STATE_DIR, dir);
        if (scannedPaths.has(resolved)) continue;
        scannedPaths.add(resolved);

        try {
          const stat = await fsp.stat(resolved);
          if (stat.isDirectory()) {
            const children = await walkDir(resolved, STATE_DIR);
            tree.push({
              name: path.basename(resolved),
              type: "directory",
              path: path.relative(STATE_DIR, resolved),
              children,
            });
          }
        } catch (_) { /* directory doesn't exist, skip */ }
      }
    } catch (_) {
      /* config missing or unparseable, continue to fallback */
      console.error("Error", err);
    }

    // const fallbackDir = path.join(STATE_DIR, "workspace");
    // try {
    //   const entries = await fsp.readdir(fallbackDir, { withFileTypes: true });
    //   for (const entry of entries) {
    //     if (!entry.isDirectory()) continue;
    //     const fullPath = path.join(fallbackDir, entry.name);
    //     if (scannedPaths.has(fullPath)) continue;
    //     scannedPaths.add(fullPath);

    //     const children = await walkDir(fullPath, STATE_DIR);
    //     tree.push({
    //       name: entry.name,
    //       type: "directory",
    //       path: path.relative(STATE_DIR, fullPath),
    //       children,
    //     });
    //   }
    // } catch (_) { /* fallback dir missing, skip */ }

    res.json({ tree });
  } catch (err) {
    res.status(500).json({ error: "Internal server error", detail: err.message });
  }
});

router.get("/config/file", async (req, res) => {
  const relPath = req.query.path;
  if (!relPath || typeof relPath !== "string") {
    return res.status(400).json({ error: "Missing or invalid 'path' query parameter" });
  }

  const resolved = path.resolve(STATE_DIR, relPath);
  if (!isWithinBase(resolved, path.resolve(STATE_DIR))) {
    return res.status(400).json({ error: "Path escapes allowed directory" });
  }

  try {
    const content = await fsp.readFile(resolved, "utf-8");
    res.json({ path: relPath, content });
  } catch (err) {
    if (err.code === "ENOENT") {
      return res.status(404).json({ error: "File not found" });
    }
    res.status(500).json({ error: "Failed to read file", detail: err.message });
  }
});

router.put("/config/file", async (req, res) => {
  const { path: relPath, content } = req.body || {};
  if (!relPath || typeof relPath !== "string") {
    return res.status(400).json({ error: "Missing or invalid 'path' in request body" });
  }
  if (typeof content !== "string") {
    return res.status(400).json({ error: "Missing or invalid 'content' in request body" });
  }

  const resolved = path.resolve(STATE_DIR, relPath);
  if (!isWithinBase(resolved, path.resolve(STATE_DIR))) {
    return res.status(403).json({ error: "Path escapes allowed directory" });
  }

  try {
    await fsp.mkdir(path.dirname(resolved), { recursive: true });
    await fsp.writeFile(resolved, content, "utf-8");
    res.json({ ok: true, path: relPath });
  } catch (err) {
    res.status(500).json({ error: "Failed to write file", detail: err.message });
  }
});

export default router;
