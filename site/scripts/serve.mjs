#!/usr/bin/env node
// Serve dist/ like GitHub Pages does: under the base path, folders as index.html, 404.html for
// unknown paths. `node scripts/serve.mjs [port]`.
import { startServer } from './lib/static-server.mjs';

const base = process.env.SITE_BASE ?? '/app-foundation/';
const server = await startServer({ port: Number(process.argv[2] ?? 5281), base });
console.log(`http://127.0.0.1:${server.address().port}${base}`);
