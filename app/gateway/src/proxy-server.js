import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { createServer } from 'http';
import { promises as fs } from 'fs';
import path from 'path';
import crypto from 'crypto';

const PORT = 8080;
const ROUTES_FILE = path.join(process.env.HOME || '/home/node', '.openclaw', 'proxy-routes.json');

class RouteStore {
  #routes = new Map();
  #proxies = new Map();

  async load() {
    try {
      const data = JSON.parse(await fs.readFile(ROUTES_FILE, 'utf8'));
      for (const r of data) this.#routes.set(r.id, r);
    } catch (e) {
      if (e.code !== 'ENOENT') console.warn('Failed to load proxy routes:', e.message);
    }
  }

  async save() {
    await fs.mkdir(path.dirname(ROUTES_FILE), { recursive: true });
    await fs.writeFile(ROUTES_FILE, JSON.stringify([...this.#routes.values()], null, 2));
  }

  list() {
    return [...this.#routes.values()].sort((a, b) => b.prefix.length - a.prefix.length);
  }

  get(id) {
    return this.#routes.get(id);
  }

  add(prefix, target, ws = false) {
    const id = crypto.randomBytes(4).toString('hex');
    const route = { id, prefix, target, ws, createdAt: new Date().toISOString() };
    this.#routes.set(id, route);
    return route;
  }

  update(id, patch) {
    const r = this.#routes.get(id);
    if (!r) return null;
    const updated = { ...r, ...patch };
    this.#routes.set(id, updated);
    this.#proxies.delete(id);
    return updated;
  }

  remove(id) {
    this.#proxies.delete(id);
    return this.#routes.delete(id);
  }

  proxyFor(route) {
    if (!this.#proxies.has(route.id)) {
      this.#proxies.set(route.id, createProxyMiddleware({
        target: route.target,
        changeOrigin: true,
        ws: route.ws,
        pathRewrite: { [`^${route.prefix}`]: '' },
        on: {
          error: (err, req, res) => {
            res.status(502).json({ error: 'Bad gateway', detail: err.message });
          },
        },
      }));
    }
    return this.#proxies.get(route.id);
  }
}

const store = new RouteStore();
await store.load();

const app = express();
app.use(express.json());

const api = express.Router();

api.get('/routes', (req, res) => {
  res.json({ routes: store.list() });
});

api.post('/routes', async (req, res) => {
  const { prefix, target, ws = false } = req.body;
  if (!prefix?.startsWith('/') || !target) {
    return res.status(400).json({ error: 'prefix (must start with /) and target are required' });
  }
  if (prefix.startsWith('/api/proxy')) {
    return res.status(400).json({ error: 'prefix conflicts with the management API' });
  }
  if (store.list().some(r => r.prefix === prefix)) {
    return res.status(409).json({ error: 'prefix already registered' });
  }
  const route = store.add(prefix, target, ws);
  await store.save();
  res.status(201).json({ route });
});

api.get('/routes/:id', (req, res) => {
  const r = store.get(req.params.id);
  return r ? res.json({ route: r }) : res.status(404).json({ error: 'not found' });
});

api.put('/routes/:id', async (req, res) => {
  const { target, ws } = req.body;
  const patch = { ...(target && { target }), ...(ws !== undefined && { ws }) };
  const route = store.update(req.params.id, patch);
  if (!route) return res.status(404).json({ error: 'not found' });
  await store.save();
  res.json({ route });
});

api.delete('/routes/:id', async (req, res) => {
  if (!store.remove(req.params.id)) return res.status(404).json({ error: 'not found' });
  await store.save();
  res.status(204).end();
});

app.use('/api/proxy', api);

app.use((req, res, next) => {
  const route = store.list().find(r => req.path.startsWith(r.prefix));
  if (route) return store.proxyFor(route)(req, res, next);
  res.status(404).json({ error: 'No proxy route matched' });
});

const server = createServer(app);

server.on('upgrade', (req, socket, head) => {
  const route = store.list().find(r => req.url.startsWith(r.prefix) && r.ws);
  if (route) {
    store.proxyFor(route).upgrade(req, socket, head);
  } else {
    socket.destroy();
  }
});

server.listen(PORT, () => console.log(`Proxy server listening on port ${PORT}`));
