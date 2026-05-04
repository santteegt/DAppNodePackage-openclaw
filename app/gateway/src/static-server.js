#!/usr/bin/env node
/**
 * Standalone static file server — no npm dependencies, Node.js built-ins only.
 *
 * Usage:
 *   node src/static-server.js [root-dir] [port]
 *
 * Defaults:
 *   root-dir  $STATIC_ROOT  or  ~/.openclaw/static
 *   port      $STATIC_PORT  or  3003
 *
 * After starting, register with the proxy:
 *   curl -X POST http://localhost:8080/api/proxy/routes \
 *     -H 'Content-Type: application/json' \
 *     -d '{"prefix":"/sites","target":"http://localhost:3003"}'
 */

import http from 'node:http';
import fs   from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(
  process.argv[2] ||
  process.env.STATIC_ROOT ||
  path.join(process.env.HOME || '/home/node', '.openclaw', 'static')
);

const PORT = parseInt(process.argv[3] || process.env.STATIC_PORT || '3003', 10);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm':  'text/html; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.js':   'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif':  'image/gif',
  '.svg':  'image/svg+xml',
  '.ico':  'image/x-icon',
  '.woff': 'font/woff',
  '.woff2':'font/woff2',
  '.txt':  'text/plain; charset=utf-8',
};

fs.mkdirSync(ROOT, { recursive: true });

const server = http.createServer((req, res) => {
  // Sanitise path — prevent directory traversal
  const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const safePath = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(ROOT, safePath);

  const respond = (code, body, type = 'text/plain; charset=utf-8') => {
    res.writeHead(code, {
      'Content-Type': type,
      'Cache-Control': 'no-store',   // always serve latest from disk
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(body);
  };

  const serveFile = (fp) => {
    fs.readFile(fp, (err, data) => {
      if (err) return respond(404, '404 Not Found');
      const ext  = path.extname(fp).toLowerCase();
      const mime = MIME[ext] || 'application/octet-stream';
      respond(200, data, mime);
    });
  };

  fs.stat(filePath, (err, stat) => {
    if (err) return respond(404, '404 Not Found');

    if (stat.isDirectory()) {
      // Try index.html inside the directory
      const index = path.join(filePath, 'index.html');
      fs.access(index, fs.constants.R_OK, (e) => {
        if (!e) return serveFile(index);

        // Otherwise serve a plain directory listing
        fs.readdir(filePath, (e2, entries) => {
          if (e2) return respond(500, '500 Internal Server Error');
          const rel = safePath.endsWith('/') ? safePath : safePath + '/';
          const links = entries
            .map(name => `  <li><a href="${rel}${encodeURIComponent(name)}">${name}</a></li>`)
            .join('\n');
          respond(
            200,
            `<!doctype html><html><body><h2>Index of ${rel}</h2><ul>\n${links}\n</ul></body></html>`,
            'text/html; charset=utf-8',
          );
        });
      });
    } else {
      serveFile(filePath);
    }
  });
});

server.listen(PORT, () => {
  console.log(`static-server  port=${PORT}  root=${ROOT}`);
  console.log(`Register with proxy:`);
  console.log(`  curl -X POST http://localhost:8080/api/proxy/routes \\`);
  console.log(`    -H 'Content-Type: application/json' \\`);
  console.log(`    -d '{"prefix":"/sites","target":"http://localhost:${PORT}"}'`);
});

server.on('error', (err) => {
  console.error('static-server error:', err.message);
  process.exit(1);
});
