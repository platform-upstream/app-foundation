#!/usr/bin/env node
// Serve dist/ like GitHub Pages does: under the base path, folders as index.html, 404.html for
// unknown paths. `node scripts/serve.mjs [port]`.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const base = process.env.SITE_BASE ?? '/app-foundation/';
const port = Number(process.argv[2] ?? 5281);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.xml': 'application/xml' };

async function file(path) {
  try {
    const s = await stat(path);
    if (s.isDirectory()) return file(join(path, 'index.html'));
    return path;
  } catch { return null; }
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  if (!url.pathname.startsWith(base)) { res.writeHead(302, { location: base }); res.end(); return; }
  const rel = normalize(decodeURIComponent(url.pathname.slice(base.length))).replace(/^(\.\.[/\\])+/, '');
  if (url.pathname.endsWith('/') === false && !extname(rel) && (await file(join(dist, rel, 'index.html')))) { res.writeHead(301, { location: `${url.pathname}/` }); res.end(); return; }
  const found = await file(join(dist, rel));
  const path = found ?? join(dist, '404.html');
  res.writeHead(found ? 200 : 404, { 'content-type': types[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
  res.end(await readFile(path));
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}${base}`));
