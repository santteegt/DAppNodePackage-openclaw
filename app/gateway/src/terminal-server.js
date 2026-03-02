/**
 * WebSocket + PTY terminal server for OpenClaw.
 * Spawns a bash PTY per connection and pipes I/O to the WebSocket.
 */
import { WebSocketServer } from "ws";
import pty from "@homebridge/node-pty-prebuilt-multiarch";

const PORT = Number(process.env.PORT) || 3001;

const wss = new WebSocketServer({ port: PORT }, () => {
  console.log(`Terminal WebSocket server listening on port ${PORT}`);
});

wss.on("connection", (ws) => {
  const shell = process.env.SHELL || "bash";
  const ptyProcess = pty.spawn(shell, [], {
    name: "xterm-256color",
    cols: 80,
    rows: 24,
    cwd: process.env.HOME || "/app",
    env: process.env,
  });

  ptyProcess.onData((data) => {
    if (ws.readyState === ws.OPEN) {
      ws.send(data);
    }
  });

  ptyProcess.onExit(() => {
    try {
      ws.close();
    } catch (_) {}
  });

  ws.on("message", (raw) => {
    const data = typeof raw === "string" ? raw : raw.toString();
    try {
      const msg = JSON.parse(data);
      if (msg.type === "resize" && typeof msg.cols === "number" && typeof msg.rows === "number") {
        ptyProcess.resize(msg.cols, msg.rows);
        return;
      }
    } catch (_) {}
    ptyProcess.write(data);
  });

  ws.on("close", () => {
    ptyProcess.kill();
  });

  ws.on("error", () => {
    ptyProcess.kill();
  });
});
