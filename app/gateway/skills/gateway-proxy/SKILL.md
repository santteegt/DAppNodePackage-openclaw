---
name: gateway-proxy
description: >
  Use this skill whenever you need to expose a web app, API, or service running
  inside the gateway container via the dynamic reverse proxy. Triggers when
  asked to expose, publish, route, or make accessible any process running on a
  local port inside the gateway — including starting a new app and making it
  reachable, updating where a path points, or cleaning up routes that are no
  longer needed.
---

# Gateway Proxy Skill

The gateway container runs a dynamic reverse proxy on **port 8080**. It lets
you expose any HTTP or WebSocket service running on a local port by registering
a path prefix. Routes take effect immediately — no restarts required — and
survive container restarts.

## How it works

- Every incoming request to `http://<host>:8080/<prefix>/...` is forwarded to
  the registered target (e.g. `http://localhost:5000`).
- The prefix is **stripped** before forwarding, so `/dashboard/foo` arrives at
  the target as `/foo`.
- When multiple routes could match, the **longest prefix wins**.
- Routes are persisted to `~/.openclaw/proxy-routes.json` on the named volume.

## API reference

Base URL: `http://localhost:8080/api/proxy`

All request bodies are JSON (`Content-Type: application/json`).
All responses are JSON.

### List all routes

```
GET /api/proxy/routes
```

Response `200`:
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

An empty `routes` array means no routes are registered.

---

### Add a route

```
POST /api/proxy/routes
```

Body:
```json
{
  "prefix": "/myapp",
  "target": "http://localhost:5000",
  "ws": false
}
```

| Field    | Required | Description |
|----------|----------|-------------|
| `prefix` | yes | Path prefix to match. Must start with `/`. Cannot be `/api/proxy` (reserved). |
| `target` | yes | Full base URL of the upstream service, e.g. `http://localhost:5000`. |
| `ws`     | no  | Set `true` to also proxy WebSocket upgrade requests. Default: `false`. |

Response `201` — route created:
```json
{ "route": { "id": "a1b2c3d4", "prefix": "/myapp", "target": "http://localhost:5000", "ws": false, "createdAt": "..." } }
```

Errors:
- `400` — missing/invalid `prefix` or `target`
- `409` — prefix already registered (use PUT to update the target instead)

---

### Get a single route

```
GET /api/proxy/routes/:id
```

Response `200` with the route object, or `404` if not found.

---

### Update a route

```
PUT /api/proxy/routes/:id
```

Body (all fields optional):
```json
{
  "target": "http://localhost:6000",
  "ws": true
}
```

The `prefix` is **immutable**. To change a prefix, delete the route and add a
new one. Response `200` with the updated route, or `404` if not found.

---

### Delete a route

```
DELETE /api/proxy/routes/:id
```

Response `204` on success, `404` if not found.

---

## Step-by-step workflows

### Expose a new service

1. Check existing routes to avoid prefix collisions:
   ```bash
   curl -s http://localhost:8080/api/proxy/routes | jq .
   ```

2. Register the route:
   ```bash
   curl -s -X POST http://localhost:8080/api/proxy/routes \
     -H 'Content-Type: application/json' \
     -d '{"prefix": "/myapp", "target": "http://localhost:5000"}'
   ```
   Save the returned `id` if you may need to update or delete the route later.

3. Verify the service is reachable:
   ```bash
   curl -s http://localhost:8080/myapp/
   ```
   A `502 Bad Gateway` means the proxy route is registered but the upstream
   isn't responding yet — wait for the service to start and retry.

### Expose a WebSocket-capable service

Same as above but pass `"ws": true`:
```bash
curl -s -X POST http://localhost:8080/api/proxy/routes \
  -H 'Content-Type: application/json' \
  -d '{"prefix": "/live", "target": "http://localhost:4000", "ws": true}'
```

WebSocket clients can then connect to `ws://localhost:8080/live`.

### Move a route to a different port

```bash
curl -s -X PUT http://localhost:8080/api/proxy/routes/<id> \
  -H 'Content-Type: application/json' \
  -d '{"target": "http://localhost:6000"}'
```

### Remove a route

```bash
curl -s -X DELETE http://localhost:8080/api/proxy/routes/<id>
```

---

## Common mistakes to avoid

- **Prefix without leading slash** — `myapp` is invalid; use `/myapp`.
- **Using `/api/proxy` as a prefix** — this is reserved for the management API
  and will be rejected with `400`.
- **Registering a duplicate prefix** — returns `409`. List routes first to
  check, or use PUT to update the existing route's target.
- **Expecting the prefix to be forwarded** — it isn't. `/dashboard/report`
  reaches the target as `/report`. If the upstream expects the full path,
  reconsider the prefix or configure the upstream accordingly.
- **Forgetting `ws: true` for WebSocket services** — HTTP proxying works
  without it, but WebSocket upgrade handshakes will be dropped.

---

## Serving static HTML files

The gateway runs a **static file server** (`static-server`) managed by
supervisord. It starts automatically with the container — no manual launch
needed.

| Property | Value |
|----------|-------|
| Internal port | `3003` |
| Serves files from | `~/.openclaw/static/` (named volume, persists across restarts) |
| Caching | Disabled — always reads latest file from disk |

### Register the proxy route (one-time setup)

The static server is not pre-registered with the proxy. Do this once after the
container starts — the route persists across restarts:

```bash
curl -X POST http://localhost:8080/api/proxy/routes \
  -H 'Content-Type: application/json' \
  -d '{"prefix":"/sites","target":"http://localhost:3003"}'
```

Files are now reachable at `http://<host>:8080/sites/<filename>`.

### Drop files into the static root

```bash
# Save an API-generated HTML response
curl -s http://my-api/report > ~/.openclaw/static/report.html

# Immediately available — no restart needed:
curl http://localhost:8080/sites/report.html
```

Subdirectory `index.html` files are served automatically. Directories without
an index show a plain file listing.

### Multiple sites via subdirectories

```
~/.openclaw/static/
├── report.html          → /sites/report.html
├── dashboard/
│   └── index.html      → /sites/dashboard/
└── app2/
    └── index.html      → /sites/app2/
```

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---------|-------------|-----|
| `404 No proxy route matched` | No route registered for this prefix | Add a route with `POST /api/proxy/routes` |
| `502 Bad Gateway` | Route exists but upstream isn't running | Start the upstream service and retry |
| `409 prefix already registered` | Duplicate prefix | Use `GET /api/proxy/routes` to find the existing route, then `PUT` to update it |
| Route missing after restart | Upstream wrote to a non-volume path | Routes persist automatically; check that the container volume is mounted |
