# Gateway Service

The gateway is the backend container for the OpenClaw DAppNode package. It runs multiple long-lived processes under **supervisord** and exposes a dynamic reverse proxy that lets agents or users route HTTP/WebSocket traffic to any service running inside the container.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│  gateway container (node:22-bookworm)                       │
│                                                             │
│  supervisord                                                │
│  ├── websocket     :3001   PTY terminal over WebSocket      │
│  ├── openclaw      :18789  OpenClaw gateway daemon          │
│  ├── proxy         :8080   Dynamic HTTP/WS reverse proxy    │
│  └── chromium      :18800  Headless browser (CDP)           │
│                                                             │
│  Persistent volume: /home/node  (openclaw named volume)     │
└─────────────────────────────────────────────────────────────┘
```

All processes run as the `node` user. The `/home/node` directory is a Docker named volume (`openclaw`), so state (config, browser data, proxy routes) survives container restarts and image upgrades.

## Processes

### websocket — port 3001

A Node.js WebSocket server (`src/terminal-server.js`) that spawns a PTY bash session per connection. Used by the terminal frontend container to provide an interactive shell in the browser.

- **Protocol**: WebSocket
- **Each connection**: isolated bash PTY, supports terminal resize via `{type:"resize",cols,rows}` JSON messages

### openclaw — port 18789

The OpenClaw gateway daemon built from source at image build time. Bound to the LAN interface.

- **Command**: `openclaw gateway --bind lan --port 18789`
- **Config/state**: `~/.openclaw/` on the named volume

### proxy — port 8080

A dynamic reverse proxy (`src/proxy-server.js`) built with Express and `http-proxy-middleware`. Routes are managed at runtime via a REST API — no restarts needed.

- **HTTP and WebSocket** proxying supported per route
- **Route config persisted** at `/home/node/.openclaw/proxy-routes.json` (survives restarts)
- **Dispatch**: longest-prefix-first; prefix is stripped before forwarding to the target

See [Proxy REST API](#proxy-rest-api) below.

### chromium — port 18800

Headless Chromium with the Chrome DevTools Protocol (CDP) remote debugging interface. Used by OpenClaw for browser automation.

- **Internal only** — port 18800 is not exposed in docker-compose
- User data dir: `~/.openclaw/browser/openclaw/user-data`

## Proxy REST API

The proxy server listens on **port 8080**. All management endpoints are under `/api/proxy`.

### List routes

```
GET /api/proxy/routes
```

Response:
```json
{
  "routes": [
    {
      "id": "a1b2c3d4",
      "prefix": "/myapp",
      "target": "http://localhost:5000",
      "ws": false,
      "createdAt": "2026-04-22T10:00:00.000Z"
    }
  ]
}
```

### Add a route

```
POST /api/proxy/routes
Content-Type: application/json

{
  "prefix": "/myapp",
  "target": "http://localhost:5000",
  "ws": false
}
```

| Field | Required | Description |
|-------|----------|-------------|
| `prefix` | yes | URL path prefix (must start with `/`). Requests matching this prefix are forwarded; prefix is stripped before sending to `target`. |
| `target` | yes | Upstream base URL, e.g. `http://localhost:5000` |
| `ws` | no | `true` to also proxy WebSocket upgrade requests on this prefix (default: `false`) |

Returns `201` with the created route object. Returns `409` if the prefix is already registered.

The prefix `/api/proxy` is reserved and cannot be used as a route prefix.

### Get a route

```
GET /api/proxy/routes/:id
```

### Update a route

```
PUT /api/proxy/routes/:id
Content-Type: application/json

{
  "target": "http://localhost:6000",
  "ws": true
}
```

The `prefix` is immutable. Delete and re-add to change it.

### Delete a route

```
DELETE /api/proxy/routes/:id
```

Returns `204` on success.

## Usage Examples

Expose a web app running on port 4000 at `/dashboard`:

```bash
curl -X POST http://<host>:8080/api/proxy/routes \
  -H 'Content-Type: application/json' \
  -d '{"prefix":"/dashboard","target":"http://localhost:4000"}'
```

Then access it at `http://<host>:8080/dashboard`.

Expose a WebSocket-capable service at `/ws-app`:

```bash
curl -X POST http://<host>:8080/api/proxy/routes \
  -H 'Content-Type: application/json' \
  -d '{"prefix":"/ws-app","target":"http://localhost:7000","ws":true}'
```

Remove a route:

```bash
curl -X DELETE http://<host>:8080/api/proxy/routes/a1b2c3d4
```

## Persistent State

| Path | Contents |
|------|----------|
| `~/.openclaw/proxy-routes.json` | Proxy route table (loaded on startup, written on every change) |
| `~/.openclaw/browser/openclaw/user-data` | Chromium user data directory |
| `~/.openclaw/` | OpenClaw daemon config and state |

All paths are under `/home/node`, which is mounted from the `openclaw` Docker named volume.

## Ports Summary

| Port | Process | Exposed |
|------|---------|---------|
| 3001 | websocket (PTY terminal) | yes |
| 8080 | proxy (HTTP/WS reverse proxy) | yes |
| 18789 | openclaw gateway | yes |
| 18790–18793 | openclaw utilities | yes |
| 18800 | chromium CDP | no (internal only) |

## Development

The gateway's Node.js source lives in `src/`:

```
src/
├── terminal-server.js   # PTY WebSocket bridge
└── proxy-server.js      # Dynamic reverse proxy + REST API
```

Dependencies are managed with pnpm. To add packages, update `package.json` and rebuild the image — the Dockerfile runs `pnpm install --prod` during build.
