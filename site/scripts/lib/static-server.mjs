// Serves dist/ like GitHub Pages does: under the base path, folders as index.html, 404.html for
// unknown paths. Used by `pnpm serve` and the browser check.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// SITE_DIST serves another build (a copy kept for a before/after comparison)
const dist = process.env.SITE_DIST ? resolve(process.env.SITE_DIST) : resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', 'dist');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.woff2': 'font/woff2', '.xml': 'application/xml' };

async function file(path) {
  try {
    const s = await stat(path);
    if (s.isDirectory()) return file(join(path, 'index.html'));
    return path;
  } catch { return null; }
}

/** Starts the server; resolves with it once it listens (port 0: any free port). */
export function startServer({ port = 5281, base = process.env.SITE_BASE ?? '/app-foundation/' } = {}) {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://x');
    if (!url.pathname.startsWith(base)) { res.writeHead(302, { location: base }); res.end(); return; }
    const rel = normalize(decodeURIComponent(url.pathname.slice(base.length))).replace(/^(\.\.[/\\])+/, '');
    if (url.pathname.endsWith('/') === false && !extname(rel) && (await file(join(dist, rel, 'index.html')))) { res.writeHead(301, { location: `${url.pathname}/` }); res.end(); return; }
    const found = await file(join(dist, rel));
    const path = found ?? join(dist, '404.html');
    res.writeHead(found ? 200 : 404, { 'content-type': types[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(await readFile(path));
  });
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok(server)));
}
