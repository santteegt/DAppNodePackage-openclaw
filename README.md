# OpenClaw DAppNode Package

DAppNode package that provides **OpenClaw** (your personal AI assistant) with a web-based terminal so users can connect to the gateway and run CLI commands from the browser.

## Architecture

The package runs two containers:

| Service   | Role |
|----------|------|
| **gateway** | Terminal backend: WebSocket server + PTY (bash) via `node-pty`. Runs on Node 22 (Bookworm). Listens on port 3001. Later will also run the OpenClaw gateway and daemon. |
| **terminal** | Web UI: Vite + React + TypeScript + Tailwind, served by nginx. Exposes the app and proxies `/ws/terminal` to the gateway so the browser uses a single origin. |

```text
Browser  →  terminal (nginx)  →  static SPA + /ws/terminal
                                      ↓
                                 gateway (WebSocket + node-pty bash)
```

- The browser only talks to the **terminal** container (same origin for HTML and WebSocket).
- The **gateway** container runs the real shell; the terminal UI streams I/O over WebSocket.

## Project structure

```text
DAppNodePackage-openclaw/
├── docker-compose.yml       # Defines gateway + terminal services
├── dappnode_package.json    # DAppNode manifest (name, links.ui, etc.)
├── .nvmrc                   # Node 20.20.0 for local development
├── README.md                # This file
├── app/
│   ├── gateway/             # Gateway container (WebSocket + OpenClaw)
│   │   ├── Dockerfile       # node:22-bookworm, supervisord, WebSocket + OpenClaw
│   │   ├── package.json     # node-pty, ws (WebSocket server)
│   │   ├── supervisord.conf
│   │   ├── entrypoint.sh
│   │   └── src/
│   │       └── terminal-server.js
│   └── terminal/            # Web UI container
│       ├── Dockerfile       # Multi-stage: pnpm build → nginx + static + ws proxy
│       ├── nginx.conf       # SPA + proxy /ws/terminal → gateway:3001
│       ├── package.json     # Vite, React, TS, Tailwind, @xterm/xterm
│       ├── index.html
│       ├── vite.config.ts
│       ├── tailwind.config.js
│       └── src/
│           ├── main.tsx
│           ├── App.tsx
│           └── components/
│               └── Terminal.tsx   # xterm.js + WebSocket client
```

## Prerequisites

- **Node.js** 20.20.0 (use `nvm use v20.20.0` or `nvm use` in this repo; see `.nvmrc`)
- **pnpm** (already enabled in the environment)
- **Docker** and **Docker Compose** for running the containers

## Development

### 1. Use the correct Node version

```bash
nvm use v20.20.0
# or
nvm use
```

### 2. Run gateway and terminal in Docker

From the package root:

```bash
docker compose up --build
```

- **Gateway** WebSocket: `ws://localhost:3001` (published for dev).
- **Terminal** UI: `http://localhost:80` (if you map port 80) or the port Compose assigns to the terminal service.

To see the terminal service port:

```bash
docker compose port terminal 80
```

If you don’t publish port 80 for the terminal service, add to `docker-compose.yml` under `terminal`:

```yaml
ports:
  - "8080:80"
```

Then open `http://localhost:8080`.

### 3. Run the frontend locally (optional)

To work on the UI with hot reload while the gateway runs in Docker:

1. Start only the gateway:

   ```bash
   docker compose up gateway --build
   ```

2. In another terminal, from `app/terminal`:

   ```bash
   nvm use
   pnpm install
   VITE_TERMINAL_WS_URL=ws://localhost:3001 pnpm dev
   ```

3. Open the URL Vite prints (e.g. `http://localhost:5173`). The terminal in the browser will connect to the gateway at `ws://localhost:3001`.

## Testing

1. From the package root:

   ```bash
   nvm use
   docker compose up --build
   ```

2. Ensure the terminal service exposes port 80 (or add `ports: - "8080:80"` for the terminal service).
3. Open the terminal UI in the browser and confirm you get a bash prompt and can run commands (tab completion, history, etc.).

## Production (DAppNode)

- Deploy this package on a DAppNode so the **terminal** service is the entrypoint (UI link).
- The **gateway** WebSocket port does not need to be exposed to the host in production; only the terminal container proxies to it.
- For **publishing** the package (build and publish to the DAppNode APM), use the [DappnodeSDK](https://docs.dappnode.io/docs/dev/sdk/overview), e.g.:

  ```bash
  dappnodesdk build
  dappnodesdk publish patch   # or minor / major
  ```

- The UI link is set in `dappnode_package.json` under `links.ui` (e.g. `http://terminal.openclaw.public.dappnode`). DAppNode will resolve the actual hostname for the terminal service.

## License

GPL-3.0 (see `dappnode_package.json`).
