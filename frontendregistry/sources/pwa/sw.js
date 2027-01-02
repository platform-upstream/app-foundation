// Service worker installed by the frontend registry's template. Replace this file with the new
// release's copy when app-foundation changes it; put the app's own worker code (push,
// notificationclick, share target, extra cache rules) in public/sw-app.js, which is loaded below.
//
// It caches exactly two things: the app shell with the files its <head> and <body> name, and the
// hashed Vite files under /assets/ (immutable, cache first).
//
// The start page (the scope itself, `/`) opens from the cache at once and is fetched again in the
// background; every other address is network first, with the cached shell when the network fails.
// The cached start page must never stand between a person and the sign-in, so it is used only when
//   - no window of the app is open and none was opened from the cache within the last 30 seconds: a
//     reload, whoever asks for it and why (expired session, newer build, a person), always reaches the
//     network, and no loop is possible. WebKit does not mark reloads, but the leaving window still counts;
//   - every file its HTML names is in the cache. Chunks loaded later are not part of that: right after
//     a release one may be gone, until registerServiceWorker has reloaded into the new build.
// When the background request is answered with a redirect (the session at the proxy has expired) or
// 401, 403, 404, 410, the cached page is dropped and the open window goes to the network by itself.
//
// Everything else goes to the network untouched: /api/, /internal/, /cdn-cgi/ and /pwa/ (the
// manifest and icons revalidate anyway) are never handled, and responses marked
// `Cache-Control: no-store` or `private` are never stored. The one exception is the shell document:
// app-foundation's web.Handler serves it `no-store` to keep it out of HTTP caches, so a navigation
// is stored unless it is `private` (mark per-user HTML `private` to keep it out of this cache).

// sw.js?name=<app> names the cache (registerServiceWorker({ name })); without it the scope does.
const APP_NAME = (() => {
  const name = new URL(self.location.href).searchParams.get('name');
  return name && /^[a-z0-9][a-z0-9-]{0,62}$/.test(name) ? name : 'foundation';
})();
const SCOPE = encodeURIComponent(self.registration.scope);
const CACHE = APP_NAME + '-shell:' + SCOPE + ':v2';
const SHELL = self.registration.scope;
const MAX_ENTRIES = 64;
// A start page opened this soon after one from the cache is a reload.
const RELOAD_MS = 30_000;

// App-owned extension point: public/sw-app.js, if it exists. Its listeners are registered before
// the ones below; a fetch listener there that calls event.respondWith must also call
// event.stopImmediatePropagation() so this worker leaves the request alone.
try {
  importScripts('sw-app.js');
} catch {
  // No sw-app.js (404) or it failed to load: the template worker runs on its own.
}

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  // Drops this scope's older caches, including those of earlier releases and other names.
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key !== CACHE && key.includes('-shell:' + SCOPE + ':'))
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

function excluded(url) {
  return ['/api/', '/internal/', '/cdn-cgi/', '/pwa/'].some((part) => url.pathname.includes(part));
}

function storable(response, navigation) {
  if (!response.ok || response.redirected) return false;
  const control = (response.headers.get('Cache-Control') || '').toLowerCase();
  if (/(^|[\s,])private\b/.test(control)) return false;
  return navigation || !/(^|[\s,])no-store\b/.test(control);
}

// What the shell names in <script src>, <link rel="stylesheet"> and <link rel="modulepreload">, on this
// origin. The worker has no DOM parser; Vite's output and hand-written heads are plain enough for this.
function named(html) {
  const urls = new Set();
  for (const [tag] of html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(?:script|link)\b[^>]*>/gi)) {
    const attribute = (name) => {
      const found = new RegExp('\\s' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i').exec(tag);
      return found ? found[1] ?? found[2] ?? found[3] : undefined;
    };
    const link = /^<link/i.test(tag);
    if (link && !/^(stylesheet|modulepreload)$/i.test(attribute('rel') ?? '')) continue;
    const address = attribute(link ? 'href' : 'src');
    if (!address) continue;
    const url = new URL(address, SHELL);
    if (url.origin === location.origin && !excluded(url)) urls.add(url.href);
  }
  return [...urls];
}

const isAsset = (url) => new URL(url).pathname.includes('/assets/');

// Keeps the shell with everything it names and lists the files in a header. The shell is written last.
// Hashed files that are there already are not fetched again. When a file cannot be kept the shell is
// stored without the list: good for offline, but the next start asks the network.
// Any route of a single-page app answers with the shell; a page of its own (a shared link, a report) does
// not. Away from the start page only HTML that names a hashed file is taken for the shell.
async function keepShell(cache, response, start = true) {
  const html = await response.text();
  const files = named(html);
  if (!start && !files.some(isAsset)) return;
  const headers = new Headers(response.headers);
  for (const name of ['Content-Encoding', 'Content-Length']) headers.delete(name);
  try {
    await keepFiles(cache, files);
    headers.set('X-Shell-Files', JSON.stringify(files));
  } catch {
    headers.delete('X-Shell-Files');
  }
  await cache.put(SHELL, new Response(html, { status: 200, headers }));
  await trim(cache);
}

async function keepFiles(cache, files) {
  const fetched = await Promise.all(files.map(async (url) => {
    if (isAsset(url) && (await cache.match(url))) return null;
    const file = await fetch(url, { cache: isAsset(url) ? 'default' : 'no-cache', credentials: 'same-origin' });
    // These files carry no-store like the document (web.Handler); only `private` keeps them out.
    if (!storable(file, true)) throw new Error('not storable: ' + url);
    return [url, file];
  }));
  for (const entry of fetched) if (entry) await cache.put(entry[0], entry[1]);
}

// The files a cached shell names, or null when it may not open a page: kept by an older worker, or
// something it needs is gone.
async function completeShell(cache) {
  const shell = await cache.match(SHELL);
  if (!shell) return null;
  let files;
  try {
    files = JSON.parse(shell.headers.get('X-Shell-Files'));
  } catch {
    return null;
  }
  if (!Array.isArray(files)) return null;
  const found = await Promise.all(files.map((url) => cache.match(url)));
  return found.every(Boolean) ? { shell, files } : null;
}

async function trim(cache) {
  const shell = await cache.match(SHELL);
  let files = [];
  try {
    files = JSON.parse(shell.headers.get('X-Shell-Files')) ?? [];
  } catch {
    // no shell yet
  }
  const keys = (await cache.keys()).filter((key) => key.url !== SHELL && !files.includes(key.url));
  await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_ENTRIES)).map((key) => cache.delete(key)));
}

function offline() {
  return new Response('This app is offline. Please try again later.', {
    status: 503,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

// Stores beside the answer: the page gets the bytes as they arrive (progress, time limits), and a
// full disk or a broken download costs the cache entry, never the answer.
function keep(event, cache, key, response) {
  const copy = response.clone();
  event.waitUntil(cache.put(key, copy).then(() => trim(cache)).catch(() => {}));
}

let openedFromCache = -Infinity;
// Windows opened from the cache: they get the shell's own files from there as well, so page and files
// are of one build. Lost when the worker stops; the files then come from the network.
const cachedWindows = new Map();
// The latest answer for the start page. registerServiceWorker asks for it again on load, to see whether
// a newer build is live: that check takes this answer, so each start costs one request, not two.
let latest = null;

const share = (request) => { latest = { request, until: Date.now() + RELOAD_MS }; };

function refresh(cache, windowId) {
  const request = fetch(SHELL, { cache: 'no-store', credentials: 'same-origin', redirect: 'manual' });
  share(request);
  return request.then(async (response) => {
    if (response.type === 'opaqueredirect' || [401, 403, 404, 410].includes(response.status)) {
      latest = null;
      await cache.delete(SHELL);
      const page = windowId && (await self.clients.get(windowId));
      if (page) {
        // To the network: the shell is gone. Without the fragment, or WebKit only scrolls and asks nobody.
        const to = new URL(page.url);
        to.hash = '';
        await page.navigate(to.href);
      }
      return;
    }
    if (!response.ok) return; // the server is down or restarting: the cached page stays
    if (storable(response, true) && isPage(response)) await keepShell(cache, response.clone());
    else await cache.delete(SHELL); // now private, or no page any more
  }).catch(() => { latest = null; });
}

function isPage(response) {
  return /^text\/html\b/i.test(response.headers.get('Content-Type') || '');
}

async function navigate(event) {
  const cache = await caches.open(CACHE);
  const url = new URL(event.request.url);
  const start = url.origin + url.pathname === SHELL;
  const open = start ? await self.clients.matchAll({ type: 'window' }).catch(() => []) : [];
  const again = open.length > 0 || event.request.isReloadNavigation === true || Date.now() - openedFromCache < RELOAD_MS;
  if (start && !again) {
    const complete = await completeShell(cache).catch(() => null);
    if (complete) {
      openedFromCache = Date.now();
      const windowId = event.resultingClientId;
      if (cachedWindows.size > 20) cachedWindows.clear();
      if (windowId) cachedWindows.set(windowId, complete.files);
      event.waitUntil(refresh(cache, windowId));
      return complete.shell;
    }
  }
  latest = null;
  try {
    const response = await fetch(event.request);
    if (storable(response, true) && isPage(response)) {
      if (start) share(Promise.resolve(response.clone()));
      event.waitUntil(keepShell(cache, response.clone(), start).catch(() => {}));
    }
    return response;
  } catch {
    return (await cache.match(SHELL)) || offline();
  }
}

// The start page as data, for the check for a newer build: the latest answer while it is fresh, handed
// out once.
async function startPage(event, shared) {
  try {
    const response = await shared.request;
    if (response.type !== 'opaqueredirect') return response.clone();
  } catch {
    // ask again below
  }
  return fetch(event.request);
}

async function shellFile(event) {
  const cache = await caches.open(CACHE);
  return (await cache.match(event.request.url)) || fetch(event.request);
}

async function asset(event) {
  const request = event.request;
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (storable(response, false)) keep(event, cache, request, response);
    return response;
  } catch {
    return offline();
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  // Signing out: the next start begins at the sign-in, not with the app and what it keeps on the device.
  if (url.origin === location.origin && request.mode === 'navigate' && url.pathname === '/cdn-cgi/access/logout') {
    event.waitUntil(caches.open(CACHE).then((cache) => cache.delete(SHELL)).catch(() => {}));
  }
  if (url.origin !== location.origin || request.method !== 'GET' || excluded(url)) return;
  if (request.mode === 'navigate') event.respondWith(navigate(event));
  else if (url.pathname.includes('/assets/')) event.respondWith(asset(event));
  else if (request.url === SHELL && latest && Date.now() < latest.until) {
    const shared = latest;
    latest = null;
    event.respondWith(startPage(event, shared));
  } else if (cachedWindows.get(event.clientId)?.includes(request.url)) event.respondWith(shellFile(event));
});
