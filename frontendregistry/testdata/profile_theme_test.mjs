// Module `profile`, profile-theme.js: the stored appearance before the first paint and the
// theme-color sync, in a VM with a fake document. Started by TestFrontendModuleLogic.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { source } from './ts.mjs';

const script = readFileSync(source('profile/profile-theme.js'), 'utf8');

function element(attrs = {}) {
  const map = new Map(Object.entries(attrs));
  return {
    style: {},
    getAttribute: (k) => (map.has(k) ? map.get(k) : null),
    setAttribute: (k, v) => map.set(k, String(v)),
    removeAttribute: (k) => map.delete(k),
    has: (k) => map.has(k),
  };
}

function page({ stored = {}, systemDark = false, storage = 'ok', legacyKey, queryKey, search = '', preset, metas = [], matchMediaThrows = false, computed = {} } = {}) {
  const root = element(preset ? { 'data-theme': preset } : {});
  let observer = null;
  const media = { listeners: new Set() };
  const windowListeners = {};
  const localStorage = {
    getItem(k) {
      if (storage === 'blocked') throw new Error('SecurityError');
      return k in stored ? stored[k] : null;
    },
  };
  const scriptAttrs = {};
  if (legacyKey) scriptAttrs['data-legacy-key'] = legacyKey;
  if (queryKey) scriptAttrs['data-query-key'] = queryKey;
  // A 1x1 canvas that reads back the colours the fake computed style hands out (#rrggbb or
  // transparent).
  const canvas = () => {
    let fill = '';
    return {
      getContext: () => ({
        set fillStyle(v) { fill = v; },
        fillRect() {},
        getImageData: () => {
          const m = /^#([0-9a-f]{6})$/i.exec(fill);
          if (!m) return { data: [0, 0, 0, 0] };
          const n = parseInt(m[1], 16);
          return { data: [n >> 16, (n >> 8) & 255, n & 255, 255] };
        },
      }),
    };
  };
  const document = {
    documentElement: root,
    currentScript: element(scriptAttrs),
    querySelectorAll: () => metas,
    querySelector: (sel) => (sel in computed ? { sel } : null),
    createElement: () => canvas(),
  };
  const window = {
    matchMedia: (q) => {
      if (matchMediaThrows) throw new Error('no matchMedia');
      return {
        get matches() { return q === '(prefers-color-scheme: dark)' && systemDark; },
        addEventListener: (_, fn) => media.listeners.add(fn),
        removeEventListener: (_, fn) => media.listeners.delete(fn),
      };
    },
  };
  class MutationObserver {
    constructor(fn) { this.fn = fn; }
    observe(target, options) { observer = { fn: this.fn, target, options }; }
  }
  const frames = [];
  const context = {
    requestAnimationFrame: (fn) => frames.push(fn),
    document, window, localStorage, MutationObserver,
    location: { search },
    URLSearchParams,
    getComputedStyle: (el) => ({ backgroundColor: computed[el.sel] }),
    addEventListener: (type, fn) => { (windowListeners[type] ??= []).push(fn); },
  };
  vm.runInContext(script, vm.createContext(context), { filename: 'profile-theme.js' });
  return {
    root,
    theme: () => root.getAttribute('data-theme'),
    // What profile.tsx does later: set data-theme, the observer repaints.
    switchTo(theme) { root.setAttribute('data-theme', theme); observer.fn([]); },
    observer: () => observer,
    frame() { for (const fn of frames.splice(0)) fn(); },
    // The system turns dark or light: listeners on the media query run.
    system(dark) { systemDark = dark; for (const fn of media.listeners) fn(); },
    listeners: () => media.listeners.size,
    fire(type) { for (const fn of windowListeners[type] ?? []) fn(); },
    restyle(sel, colour) { computed[sel] = colour; },
  };
}

// The stored choice wins; auto and nothing follow the system.
for (const [stored, systemDark, want] of [
  [{ 'profile.theme': 'dark' }, false, 'dark'],
  [{ 'profile.theme': 'light' }, true, 'light'],
  [{ 'profile.theme': 'auto' }, true, 'dark'],
  [{ 'profile.theme': 'auto' }, false, 'light'],
  [{}, true, 'dark'],
  [{}, false, 'light'],
  [{ 'profile.theme': 'nonsense' }, true, 'dark'],
]) {
  const p = page({ stored, systemDark });
  assert.equal(p.theme(), want, JSON.stringify({ stored, systemDark }));
  assert.equal(p.root.style.colorScheme, want === 'light' ? 'light only' : want);
}

// An app's older key counts only while profile.theme is not set.
assert.equal(page({ stored: { 'acme-theme': 'dark' }, legacyKey: 'acme-theme' }).theme(), 'dark');
assert.equal(page({ stored: { 'acme-theme': 'dark', 'profile.theme': 'light' }, legacyKey: 'acme-theme' }).theme(), 'light');
assert.equal(page({ stored: { 'acme-theme': 'dark' } }).theme(), 'light', 'no legacy key named');

// Blocked storage or a missing matchMedia: light, no exception.
assert.equal(page({ storage: 'blocked', systemDark: true }).theme(), 'dark', 'blocked storage still follows the system');
assert.equal(page({ matchMediaThrows: true }).theme(), 'light');

// theme-color: metas with data-light/data-dark follow data-theme, now and later; others are left.
{
  const synced = element({ name: 'theme-color', content: '#ffffff', 'data-light': '#ffffff', 'data-dark': '#16181d', media: '(prefers-color-scheme: light)' });
  const own = element({ name: 'theme-color', content: '#123456' });
  const p = page({ stored: { 'profile.theme': 'dark' }, metas: [synced, own] });
  assert.equal(synced.getAttribute('content'), '#16181d');
  assert.equal(synced.has('media'), false, 'media dropped: the choice may differ from the system');
  assert.equal(own.getAttribute('content'), '#123456');
  assert.deepEqual(JSON.parse(JSON.stringify(p.observer().options)), { attributes: true, attributeFilter: ['data-theme', 'data-brand'] });
  assert.equal(p.observer().target, p.root);
  p.switchTo('light');
  assert.equal(synced.getAttribute('content'), '#ffffff');
  p.switchTo('dark');
  assert.equal(synced.getAttribute('content'), '#16181d');
}

// No stored choice: a data-theme the page already carries is the app's default (no light flash for
// a dark app); a stored choice still wins; the default is kept for profile.tsx.
{
  const p = page({ preset: 'dark', systemDark: false });
  assert.equal(p.theme(), 'dark');
  assert.equal(p.root.style.colorScheme, 'dark');
  assert.equal(p.root.getAttribute('data-theme-default'), 'dark');
  assert.equal(page({ preset: 'dark', stored: { 'profile.theme': 'light' } }).theme(), 'light');
  assert.equal(page({ preset: 'dark', stored: { 'profile.theme': 'auto' }, systemDark: false }).theme(), 'light', 'auto is the system, not the default');
  assert.equal(page({ preset: 'nonsense', systemDark: true }).theme(), 'dark', 'an unknown preset is no default');
  assert.equal(page({ preset: 'nonsense' }).root.getAttribute('data-theme-default'), null);
}

// data-theme="system": color-scheme and theme-color follow the system, live, and stop listening
// once the page is light or dark again.
{
  const synced = element({ name: 'theme-color', content: '#ffffff', 'data-light': '#ffffff', 'data-dark': '#0d0e11' });
  const p = page({ preset: 'system', systemDark: true, metas: [synced] });
  assert.equal(p.theme(), 'system', 'the CSS resolves system itself');
  assert.equal(p.root.style.colorScheme, 'dark');
  assert.equal(synced.getAttribute('content'), '#0d0e11', 'a dark system paints the dark theme-color');
  assert.equal(p.listeners(), 1);
  p.system(false);
  assert.equal(p.root.style.colorScheme, 'light only');
  assert.equal(synced.getAttribute('content'), '#ffffff');
  p.switchTo('dark');
  assert.equal(p.listeners(), 0, 'light or dark do not follow the system');
  assert.equal(synced.getAttribute('content'), '#0d0e11');
  p.switchTo('light');
  assert.equal(p.root.style.colorScheme, 'light only');
}

// Whoever writes data-theme (a kit page, a test), color-scheme follows: one source.
{
  const p = page({ stored: { 'profile.theme': 'light' } });
  assert.equal(p.root.style.colorScheme, 'light only');
  p.switchTo('dark');
  assert.equal(p.root.style.colorScheme, 'dark');
  p.switchTo('bogus');
  assert.equal(p.root.style.colorScheme, 'light only', 'unknown is light, as in the tokens');
}

// A change of the look holds colour transitions for its frame (data-recolor), not the first paint;
// a second change right after it starts the frame again.
{
  const p = page({ stored: { 'profile.theme': 'light' } });
  assert.equal(p.root.has('data-recolor'), false, 'the first paint changes nothing');
  p.switchTo('dark');
  assert.equal(p.root.has('data-recolor'), true);
  p.frame();
  p.switchTo('light');
  p.frame();
  assert.equal(p.root.has('data-recolor'), true, 'the second change holds it on');
  p.frame();
  assert.equal(p.root.has('data-recolor'), false);
}

// data-query-key: a URL parameter overrides the stored choice for this page only.
{
  assert.equal(page({ queryKey: 'theme', search: '?theme=dark', stored: { 'profile.theme': 'light' } }).theme(), 'dark');
  assert.equal(page({ queryKey: 'theme', search: '?theme=system', systemDark: true }).theme(), 'system');
  assert.equal(page({ queryKey: 'theme', search: '?theme=auto', systemDark: true, stored: { 'profile.theme': 'light' } }).theme(), 'dark');
  assert.equal(page({ queryKey: 'theme', search: '?theme=x', stored: { 'profile.theme': 'dark' } }).theme(), 'dark', 'an unknown value is ignored');
  assert.equal(page({ search: '?theme=dark' }).theme(), 'light', 'without data-query-key the URL does not count');
}

// data-from: the meta takes the element's computed background once the styles apply (the page
// token, a run-time brand); transparent or a missing element keep the attribute's colour.
{
  const synced = element({ name: 'theme-color', content: '#f4f5f7', 'data-light': '#f4f5f7', 'data-dark': '#0d0e11', 'data-from': 'body' });
  const p = page({ stored: { 'profile.theme': 'light' }, metas: [synced], computed: { body: 'rgba(0, 0, 0, 0)' } });
  assert.equal(synced.getAttribute('content'), '#f4f5f7', 'no styles yet: the attribute');
  p.restyle('body', '#f3efe7');
  p.fire('load');
  assert.equal(synced.getAttribute('content'), '#f3efe7');
  p.restyle('body', '#262624');
  p.switchTo('dark');
  assert.equal(synced.getAttribute('content'), '#262624');
  const missing = element({ name: 'theme-color', 'data-light': '#ffffff', 'data-dark': '#000000', 'data-from': '.nowhere' });
  page({ metas: [missing] });
  assert.equal(missing.getAttribute('content'), '#ffffff');
}

// The person's radii and shadow (F164): known words become data-ds-*-choice before the first
// paint, unknown words and blocked storage leave the brand's look.
{
  const p = page({ stored: { 'profile.shape': 'rounder', 'profile.elevation': 'deep' } });
  assert.equal(p.root.getAttribute('data-ds-shape-choice'), 'rounder');
  assert.equal(p.root.getAttribute('data-ds-elevation-choice'), 'deep');
  const odd = page({ stored: { 'profile.shape': 'url(x)', 'profile.elevation': 'raised' } });
  assert.equal(odd.root.has('data-ds-shape-choice'), false);
  assert.equal(odd.root.getAttribute('data-ds-elevation-choice'), 'raised');
  const none = page({});
  assert.equal(none.root.has('data-ds-shape-choice') || none.root.has('data-ds-elevation-choice'), false);
  const blocked = page({ storage: 'blocked' });
  assert.equal(blocked.root.has('data-ds-shape-choice'), false);
}

console.log('profile-theme ok');
