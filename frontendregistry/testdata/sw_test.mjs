// Runs the template service worker (argv[2]) in a VM with fake caches and fetch and checks what it
// handles and stores. Started by TestServiceWorker; exits non-zero on the first failure.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const source = readFileSync(process.argv[2], 'utf8');
const ORIGIN = 'https://app.example.org';
const SCOPE = ORIGIN + '/';

function worker({ query = '', importScripts = () => { throw new Error('404'); }, stores = new Map() } = {}) {
  const listeners = {};
  const key = (request) => (typeof request === 'string' ? request : request.url);
  const cache = (entries) => ({
    async put(request, response) { await state.put?.(); entries.delete(key(request)); entries.set(key(request), response); },
    async match(request) { return entries.get(key(request))?.clone(); },
    async keys() { return [...entries.keys()].map((url) => ({ url })); },
    async delete(request) { return entries.delete(key(request)); },
  });
  const caches = {
    async open(name) { if (!stores.has(name)) stores.set(name, new Map()); return cache(stores.get(name)); },
    async keys() { return [...stores.keys()]; },
    async delete(name) { return stores.delete(name); },
  };
  const state = { fetches: [], network: null, imported: [], put: null, now: 1e12, navigated: [], windows: [] };
  const self = {
    location: { href: SCOPE + 'sw.js' + query },
    registration: { scope: SCOPE },
    addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); },
    skipWaiting: async () => {},
    clients: {
      claim: async () => {},
      matchAll: async () => state.windows,
      get: async (id) => ({ url: SCOPE + '?from=' + id + '#/today', navigate: async (url) => { state.navigated.push(url); } }),
    },
  };
  const context = vm.createContext({
    self, caches, URL, Headers, Response, Promise, console,
    Date: { now: () => state.now },
    location: { origin: ORIGIN },
    importScripts: (name) => { state.imported.push(name); return importScripts(name); },
    fetch: async (input) => {
      const request = typeof input === 'string' ? { url: input } : input;
      state.fetches.push(request.url);
      if (!state.network) throw new TypeError('offline');
      return state.network(request);
    },
  });
  vm.runInContext(source, context, { filename: 'sw.js' });
  const dispatch = (type, event) => { for (const fn of listeners[type] || []) fn(event); return event; };
  return {
    state, stores,
    async fetch(path, { mode = 'cors', method = 'GET', origin = ORIGIN, settle = true, windowId = '', reload = false } = {}) {
      let result;
      const waits = [];
      dispatch('fetch', { request: { url: origin + path, method, mode, isReloadNavigation: reload }, clientId: mode === 'navigate' ? '' : windowId, resultingClientId: mode === 'navigate' ? windowId : '', respondWith(p) { result = p; }, waitUntil(p) { waits.push(p); } });
      if (result === undefined) { await Promise.all(waits); return undefined; }
      const answer = await result;
      if (settle) await Promise.all(waits);
      return answer;
    },
    async activate() {
      let wait;
      dispatch('activate', { waitUntil(p) { wait = p; } });
      await wait;
    },
  };
}

function response(body, { cacheControl = '', redirected = false, status = 200, contentType = 'text/html; charset=utf-8', type = 'basic' } = {}) {
  const headers = new Headers({ 'Content-Type': contentType, ...(cacheControl ? { 'Cache-Control': cacheControl } : {}) });
  const r = { body, status, ok: status >= 200 && status < 300, redirected, headers, type, text: async () => body };
  r.clone = () => r;
  return r;
}

const encodedScope = encodeURIComponent(SCOPE);

// Cache name: ?name= when valid, else the scope alone; sw-app.js is optional.
{
  const named = worker({ query: '?name=probe' });
  named.state.network = () => response('<html>', { cacheControl: 'no-store' });
  await named.fetch('/', { mode: 'navigate' });
  assert.deepEqual([...named.stores.keys()], [`probe-shell:${encodedScope}:v2`]);
  assert.deepEqual(named.state.imported, ['sw-app.js']);

  for (const query of ['', '?name=Bad%20Name', '?name=-x']) {
    const plain = worker({ query });
    plain.state.network = () => response('<html>');
    await plain.fetch('/', { mode: 'navigate' });
    assert.deepEqual([...plain.stores.keys()], [`foundation-shell:${encodedScope}:v2`], query);
  }

  let loaded = false;
  worker({ importScripts: () => { loaded = true; } });
  assert.ok(loaded, 'sw-app.js hook not loaded');
}

// Never handled: other origins, non-GET, /api/, /internal/, /cdn-cgi/, /pwa/, ordinary files.
{
  const w = worker();
  w.state.network = () => response('x');
  for (const [path, options] of [
    ['/api/notes', {}], ['/api/notes', { mode: 'navigate' }], ['/internal/mail', {}],
    ['/cdn-cgi/access/logout', { mode: 'navigate' }], ['/pwa/icon-180.png', {}],
    ['/pwa/manifest.webmanifest', {}], ['/sw-app.js', {}], ['/favicon.ico', {}],
    ['/assets/app.js', { method: 'POST' }], ['/assets/app.js', { origin: 'https://cdn.example.org' }],
  ]) {
    assert.equal(await w.fetch(path, options), undefined, `${path} ${JSON.stringify(options)} was handled`);
  }
  assert.equal(w.state.fetches.length, 0);
  assert.ok([...w.stores.values()].every((entries) => entries.size === 0));
}

// Navigations: network first, stored as the one shell entry (even no-store), never private or
// redirected responses; offline falls back to the shell, else a 503.
{
  const w = worker({ query: '?name=probe' });
  const entries = () => [...(w.stores.get(`probe-shell:${encodedScope}:v2`) || new Map()).keys()];

  assert.equal((await w.fetch('/notes', { mode: 'navigate' })).status, 503, 'offline without shell');

  w.state.network = () => response('private', { cacheControl: 'no-store, private' });
  await w.fetch('/notes', { mode: 'navigate' });
  w.state.network = () => response('redirect', { redirected: true });
  await w.fetch('/notes', { mode: 'navigate' });
  w.state.network = () => response('error', { status: 500 });
  await w.fetch('/notes', { mode: 'navigate' });
  assert.deepEqual(entries(), []);

  const shell = '<script type="module" src="/assets/app.js"></script>';
  w.state.network = () => response(shell, { cacheControl: 'no-store' });
  assert.equal((await w.fetch('/notes/7', { mode: 'navigate' })).body, shell);
  assert.deepEqual(entries(), [ORIGIN + '/assets/app.js', SCOPE]);

  w.state.network = null;
  assert.equal(await (await w.fetch('/other', { mode: 'navigate' })).text(), shell);

  // Neither a page of its own (a shared link, a report) nor another file type becomes the shell.
  w.state.network = () => response('shared <link rel="stylesheet" href="/share.css">', { cacheControl: 'no-store' });
  await w.fetch('/s/Zm9v', { mode: 'navigate' });
  w.state.network = () => response('report');
  await w.fetch('/report.html', { mode: 'navigate' });
  w.state.network = () => response('pdf', { contentType: 'application/pdf' });
  await w.fetch('/receipt', { mode: 'navigate' });
  w.state.network = null;
  assert.equal(await (await w.fetch('/other', { mode: 'navigate' })).text(), shell);
}

// /assets/: cache first, stored unless no-store or private, bounded to 64 entries besides the shell.
{
  const w = worker();
  const store = () => w.stores.get(`foundation-shell:${encodedScope}:v2`);
  w.state.network = (request) => response('asset ' + request.url);
  assert.equal((await w.fetch('/assets/app-1.js')).body, `asset ${ORIGIN}/assets/app-1.js`);
  w.state.network = null;
  assert.equal((await w.fetch('/assets/app-1.js')).body, `asset ${ORIGIN}/assets/app-1.js`, 'cache first');
  assert.equal((await w.fetch('/assets/missing.js')).status, 503);

  w.state.network = () => response('secret', { cacheControl: 'no-store' });
  await w.fetch('/assets/no-store.js');
  w.state.network = () => response('secret', { cacheControl: 'max-age=60, private' });
  await w.fetch('/assets/private.js');
  assert.ok(!store().has(`${ORIGIN}/assets/no-store.js`) && !store().has(`${ORIGIN}/assets/private.js`));

  w.state.network = () => response('shell');
  await w.fetch('/', { mode: 'navigate' });
  w.state.network = (request) => response(request.url);
  for (let i = 0; i < 80; i++) await w.fetch(`/assets/chunk-${i}.js`);
  assert.equal(store().size, 65);
  assert.ok(store().has(SCOPE), 'shell trimmed');
  assert.ok(store().has(`${ORIGIN}/assets/chunk-79.js`) && !store().has(`${ORIGIN}/assets/chunk-0.js`));
}

// The answer does not wait for the cache, and a failed write (full disk) does not turn it into a 503.
{
  const w = worker();
  w.state.network = (request) => response(request.url);
  w.state.put = () => new Promise(() => {});
  assert.equal((await w.fetch('/assets/big.bin', { settle: false })).status, 200, 'waited for the cache');
  assert.equal((await w.fetch('/', { mode: 'navigate', settle: false })).status, 200, 'waited for the cache');
  w.state.put = async () => { throw new Error('QuotaExceededError'); };
  assert.equal((await w.fetch('/assets/big.bin')).status, 200, 'failed write');
  assert.equal((await w.fetch('/', { mode: 'navigate' })).status, 200, 'failed write');
}

// The start page opens from the cache with the files it names, and is asked for again behind it.
{
  const MINUTE = 60_000;
  const page = (build) => `<head><!-- <script src="/gone.js"></script> --><script src="./theme.js"></script>
    <link rel="stylesheet" crossorigin href="/assets/${build}.css"><link rel="icon" href="/icon.svg">
    <script type="module" crossorigin src="/assets/${build}.js"></script><script src="https://cdn.example.org/x.js"></script></head>`;
  const server = (build, options) => (request) => (request.url === SCOPE || request.url.startsWith(SCOPE + '?')
    ? response(page(build), { cacheControl: 'no-store', ...options }) : response(build + ' ' + request.url, { cacheControl: request.url.includes('/assets/') ? '' : 'no-store' }));
  const opened = async () => {
    const w = worker();
    w.state.network = server('one');
    await w.fetch('/', { mode: 'navigate', windowId: 'first' });
    w.state.now += MINUTE;
    w.state.fetches.length = 0;
    return w;
  };
  const text = async (answer) => (await answer).text();

  // From the cache, without waiting for the network, whatever the query.
  let w = await opened();
  w.state.network = () => new Promise(() => {});
  assert.match(await text(w.fetch('/?demo', { mode: 'navigate', windowId: 'a', settle: false })), /one\.js/);

  // One request for the page; the build check shares it; the page's own files come from the cache with it.
  w = await opened();
  w.state.network = server('two');
  assert.match(await text(w.fetch('/', { mode: 'navigate', windowId: 'a' })), /one\.js/);
  assert.match((await w.fetch('/')).body, /two\.js/, 'the check for a newer build sees the new one');
  assert.equal(w.state.fetches.filter((url) => url === SCOPE).length, 1, 'asked twice');
  assert.equal((await w.fetch('/theme.js', { windowId: 'other' })), undefined, 'another window: network');
  assert.equal((await w.fetch('/api/x', { windowId: 'a' })), undefined);
  assert.ok(await w.fetch('/theme.js', { windowId: 'a' }));
  assert.ok(!w.state.fetches.some((url) => /gone|cdn|icon/.test(url)));
  // The reload into the new build reaches the network; the next start has the new build complete.
  assert.match((await w.fetch('/', { mode: 'navigate', windowId: 'a' })).body, /two\.js/);
  w.state.now += MINUTE;
  w.state.network = null;
  assert.match(await text(w.fetch('/', { mode: 'navigate', windowId: 'b' })), /two\.js/);
  assert.ok((await w.fetch('/assets/two.js')).ok);

  // A network start shares its answer with the build check as well.
  w = worker();
  w.state.network = server('one');
  await w.fetch('/', { mode: 'navigate' });
  await w.fetch('/');
  assert.equal(w.state.fetches.filter((url) => url === SCOPE).length, 1);
  assert.equal(await w.fetch('/'), undefined, 'a later check asks the server');

  // Expired session: the window goes to the network by itself, and nothing can loop.
  w = await opened();
  w.state.network = () => response('', { status: 0, type: 'opaqueredirect' });
  assert.match(await text(w.fetch('/', { mode: 'navigate', windowId: 'a' })), /one\.js/);
  assert.deepEqual(w.state.navigated, [SCOPE + '?from=a']);
  assert.equal((await w.fetch('/', { mode: 'navigate', windowId: 'a' })).type, 'opaqueredirect');
  w.state.now += 10 * MINUTE;
  assert.equal((await w.fetch('/', { mode: 'navigate', windowId: 'a' })).type, 'opaqueredirect', 'back from a slow sign-in');

  // The application reloads before the background request is back: network, not the cache again.
  w = await opened();
  w.state.network = () => new Promise(() => {});
  await w.fetch('/', { mode: 'navigate', windowId: 'a', settle: false });
  w.state.network = () => response('', { status: 0, type: 'opaqueredirect' });
  assert.equal((await w.fetch('/', { mode: 'navigate', windowId: 'a' })).type, 'opaqueredirect');

  // A reload hours later in a browser that does not say so (WebKit): the leaving window is still there.
  w = await opened();
  w.state.network = server('two');
  w.state.windows = [{}];
  assert.match((await w.fetch('/', { mode: 'navigate', windowId: 'a' })).body, /two\.js/);

  // A reload by the person, where the browser says so.
  w = await opened();
  w.state.network = server('two');
  assert.match((await w.fetch('/', { mode: 'navigate', reload: true })).body, /two\.js/);

  // Signed out: the next start asks the network.
  w = await opened();
  assert.equal(await w.fetch('/cdn-cgi/access/logout', { mode: 'navigate' }), undefined);
  assert.ok(!w.stores.values().next().value.has(SCOPE));

  // Refused or gone: dropped. Server down or restarting: kept. Private from now on: dropped.
  for (const [status, kept] of [[401, false], [403, false], [404, false], [500, true], [502, true]]) {
    w = await opened();
    w.state.network = () => response('no', { status });
    await w.fetch('/', { mode: 'navigate', windowId: 'a' });
    assert.equal(w.stores.values().next().value.has(SCOPE), kept, String(status));
    assert.equal(w.state.navigated.length, kept ? 0 : 1);
  }
  w = await opened();
  w.state.network = server('two', { cacheControl: 'private' });
  await w.fetch('/', { mode: 'navigate', windowId: 'a' });
  assert.ok(!w.stores.values().next().value.has(SCOPE));

  // Only the start page: another address asks the network.
  w = await opened();
  w.state.network = () => response('from the server');
  assert.equal((await w.fetch('/notes/7', { mode: 'navigate' })).body, 'from the server');

  // Incomplete: a file is gone, or could not be kept, or the shell is an older worker's.
  w = await opened();
  w.stores.values().next().value.delete(`${ORIGIN}/assets/one.js`);
  w.state.network = server('two');
  assert.match((await w.fetch('/', { mode: 'navigate' })).body, /two\.js/);
  w = worker();
  w.state.network = (request) => (request.url.endsWith('.css') ? response('', { status: 404 }) : server('one')(request));
  await w.fetch('/', { mode: 'navigate' });
  w.state.now += MINUTE;
  w.state.network = server('two');
  assert.match((await w.fetch('/', { mode: 'navigate' })).body, /two\.js/);

  // Many chunks do not push the shell's own files out.
  w = await opened();
  w.state.network = (request) => response(request.url);
  for (let i = 0; i < 80; i++) await w.fetch(`/assets/chunk-${i}.js`);
  w.state.network = null;
  assert.match(await text(w.fetch('/', { mode: 'navigate' })), /one\.js/);
}

// Activation drops this scope's older caches (earlier versions and names), not other scopes'.
{
  const other = encodeURIComponent(ORIGIN + '/preview/');
  const stores = new Map([
    [`foundation-shell:${encodedScope}:v1`, new Map()],
    [`probe-shell:${encodedScope}:v1`, new Map()],
    [`probe-shell:${encodedScope}:v2`, new Map()],
    [`probe-shell:${other}:v2`, new Map()],
    ['app-data', new Map()],
  ]);
  await worker({ query: '?name=probe', stores }).activate();
  assert.deepEqual([...stores.keys()].sort(), [`probe-shell:${encodedScope}:v2`, `probe-shell:${other}:v2`, 'app-data'].sort());
}

console.log('sw.js ok');
