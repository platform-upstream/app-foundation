// The lab's state: brand, route, theme and text size live in the URL (?brand=…&route=…&theme=…),
// so every situation has an address a test or a person on a phone can open. Routes push history
// entries (the back gesture works); brand, theme and text size replace the current one.
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { applyPresets } from './foundation/design-core.js';
import { viewTransition, type TransitionKind } from './foundation/motion.js';

export const BRANDS = ['paper', 'finance', 'omni', 'acme'] as const;
export const ROUTES = ['home', 'list', 'detail', 'form', 'controls', 'sheets', 'states', 'settings', 'kit'] as const;
export const THEMES = ['light', 'dark', 'system'] as const;
/** The tab bar: as the brand sets it (--brand-tabbar-style), or forced to one variant. */
export const BARS = ['brand', 'capsule', 'docked'] as const;
export type BrandId = (typeof BRANDS)[number];
export type Route = (typeof ROUTES)[number];
export type Theme = (typeof THEMES)[number];
export type Bar = (typeof BARS)[number];

/** The round-2 alternatives the owner compares on a phone, a tablet and a desktop: only in the URL
 *  (no storage), set as attributes on <html> that the module's tokens read (runde2-api). The first
 *  value of each is the module's default and leaves the attribute off. */
export const VARIANTS = {
  shape: ['medium', 'sharp', 'soft', 'round', 'rounder'],
  surface: ['v1', 'v2'],
  sel: ['tint', 'bar'],
  accent2: ['off', 'on'],
  shadow: ['off', 'on', 'medium', 'deep', 'floating'],
  omnifilter: ['chips', 'tabs'],
  tabaccent: ['off', 'on'],
  vt: ['off', 'page'],
  align: ['center', 'start'],
  tiles: ['short', 'long'],
} as const;
export type VariantKey = keyof typeof VARIANTS;
export type Variants = { [K in VariantKey]: (typeof VARIANTS)[K][number] };
/** The attribute on <html> for each switch (omnifilter, tabaccent, vt and tiles are the lab's own:
 *  Omni's demo reads the one, the tab bar, the page change and the More sheet the others). */
export const VARIANT_ATTR: Record<Exclude<VariantKey, 'omnifilter' | 'tabaccent' | 'vt' | 'tiles'>, { attr: string; value?: (v: string) => string }> = {
  shape: { attr: 'data-ds-shape' },
  surface: { attr: 'data-ds-surface' },
  sel: { attr: 'data-ds-sel' },
  accent2: { attr: 'data-ds-accent2' },
  // The lab says shadow=on (quiet), the module's preset is elevation (flat | raised | medium | deep | floating)
  shadow: { attr: 'data-ds-elevation', value: (v) => (v === 'on' ? 'raised' : v === 'off' ? 'flat' : v) },
  align: { attr: 'data-ds-align' },
};
export const VARIANT_LABELS: { [K in VariantKey]: { title: string; options: Record<(typeof VARIANTS)[K][number], string> } } = {
  shape: { title: 'Rundung', options: { medium: 'Knapp', sharp: 'Eckig', soft: 'Weich', round: 'Rund', rounder: 'Sehr rund' } },
  surface: { title: 'Flächen', options: { v1: 'Seite getönt', v2: 'Sidebar getönt' } },
  sel: { title: 'Auswahl', options: { tint: 'Fläche', bar: 'Fläche + Strich' } },
  accent2: { title: 'Zweiter Akzent', options: { off: 'Aus', on: 'An' } },
  shadow: { title: 'Box-Schatten', options: { off: 'Aus', on: 'Leise', medium: 'Mittel', deep: 'Tief', floating: 'Schwebend' } },
  omnifilter: { title: 'Omni-Filter', options: { chips: 'Chips', tabs: 'Reiter' } },
  tabaccent: { title: 'Akzent-Tab', options: { off: 'Aus', on: 'An' } },
  vt: { title: 'Seitenübergang', options: { off: 'Aus', page: 'Seite' } },
  align: { title: 'Inhalt am Desktop', options: { center: 'Mittig', start: 'An der Sidebar' } },
  tiles: { title: 'Mehr-Kacheln', options: { short: 'Kurz', long: 'Lange Wörter' } },
};

export const BRAND_NAMES: Record<BrandId, string> = { paper: 'Paper', finance: 'Finance', omni: 'Omni', acme: 'Acme' };
export const BRAND_LOGOS: Record<BrandId, string> = { paper: 'file', finance: 'chart', omni: 'sun', acme: 'leaf' };

/** Titles and icons of the brand's own screens; the shared situations carry the same names everywhere. */
export const SCREEN_NAMES: Record<BrandId, Record<'home' | 'list' | 'detail', { title: string; icon: string; short?: string }>> = {
  paper: { home: { title: 'Start', icon: 'inbox' }, list: { title: 'Ablage', icon: 'archive' }, detail: { title: 'Stromrechnung Dezember', icon: 'file', short: 'Stromrechnung' } },
  finance: { home: { title: 'Übersicht', icon: 'house' }, list: { title: 'Monat', icon: 'calendar' }, detail: { title: 'Privatkonto', icon: 'landmark' } },
  omni: { home: { title: 'Heute', icon: 'sun' }, list: { title: 'Mail', icon: 'mail' }, detail: { title: 'Steuererklärung abgeben', icon: 'listChecks', short: 'Steuererklärung' } },
  acme: { home: { title: 'Projekte', icon: 'briefcase' }, list: { title: 'Aufgaben', icon: 'inbox' }, detail: { title: 'Website-Relaunch', icon: 'rocket' } },
};
export const SITUATIONS: Record<'form' | 'controls' | 'sheets' | 'states' | 'settings' | 'kit', { title: string; icon: string }> = {
  form: { title: 'Formular', icon: 'pencil' },
  controls: { title: 'Eingaben', icon: 'receipt' },
  sheets: { title: 'Sheets', icon: 'maximize' },
  states: { title: 'Zustände', icon: 'refresh' },
  settings: { title: 'Einstellungen', icon: 'settings' },
  kit: { title: 'Kit', icon: 'sliders' },
};

export function routeTitle(brand: BrandId, route: Route): string {
  return route === 'home' || route === 'list' || route === 'detail' ? SCREEN_NAMES[brand][route].title : SITUATIONS[route].title;
}
export function routeIcon(brand: BrandId, route: Route): string {
  return route === 'home' || route === 'list' || route === 'detail' ? SCREEN_NAMES[brand][route].icon : SITUATIONS[route].icon;
}

function pick<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

// profile-theme.js (registry module `profile`) keeps the person's choice in profile.theme
// (auto|light|dark) and sets data-theme before the first paint; the lab writes the same key.
const THEME_KEY = 'profile.theme';
function storedTheme(): Theme | null {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === 'auto' ? 'system' : v === 'light' || v === 'dark' ? v : null;
  } catch {
    return null;
  }
}
function storeTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_KEY, theme === 'system' ? 'auto' : theme);
  } catch {
    // storage blocked: the choice lasts for this page
  }
}

interface LabState { brand: BrandId; route: Route; theme: Theme; bar: Bar; large: boolean; more: boolean; v: Variants; set: ReadonlySet<VariantKey> }

function read(): LabState {
  const q = new URLSearchParams(location.search);
  return {
    brand: pick(q.get('brand'), BRANDS, 'paper'),
    route: pick(q.get('route'), ROUTES, 'home'),
    theme: pick(q.get('theme'), THEMES, storedTheme() ?? 'system'),
    bar: pick(q.get('bar'), BARS, 'brand'),
    large: q.get('text') === 'large',
    more: q.get('sheet') === 'more',
    v: Object.fromEntries((Object.keys(VARIANTS) as VariantKey[]).map((k) => [k, pick(q.get(k), VARIANTS[k], VARIANTS[k][0])])) as Variants,
    set: new Set((Object.keys(VARIANTS) as VariantKey[]).filter((k) => (VARIANTS[k] as readonly string[]).includes(q.get(k) ?? ''))),
  };
}

function write(s: LabState, push: boolean) {
  const q = new URLSearchParams({ brand: s.brand, route: s.route, theme: s.theme });
  if (s.bar !== 'brand') q.set('bar', s.bar);
  if (s.large) q.set('text', 'large');
  for (const k of Object.keys(VARIANTS) as VariantKey[]) if (s.v[k] !== VARIANTS[k][0]) q.set(k, s.v[k]);
  for (const k of Object.keys(VARIANT_ATTR) as (keyof typeof VARIANT_ATTR)[]) if (s.v[k] === VARIANTS[k][0] && s.set.has(k)) q.set(k, s.v[k]);
  // The benchmark's row count stays across routes (perf test)
  const bench = new URLSearchParams(location.search).get('bench');
  if (bench) q.set('bench', bench);
  const url = `${location.pathname}?${q}`;
  // A state updater runs twice in StrictMode (dev): one history entry per change all the same
  if (!push) history.replaceState(null, '', url);
  else if (`${location.pathname}${location.search}` !== url) history.pushState(null, '', url);
}

/** The lab's attributes on <html>. Set before the first render too (as an app's index.html and
 *  pre-paint script do): a child's layout effect (Stacks measuring its blocks) runs before the
 *  App's, and would measure the page without the brand or the text size. */
function applyRoot(state: LabState): void {
  const root = document.documentElement;
  root.dataset.brand = state.brand;
  // data-theme only: profile-theme.js keeps color-scheme and theme-color in step with it.
  root.dataset.theme = state.theme;
  // Each lab brand sets its presets in brand.css (Omni: top bar, heads inside): re-read them.
  applyPresets(root, true);
  if (state.large) root.dataset.textSize = 'large';
  else delete root.dataset.textSize;
  if (state.bar !== 'brand') root.dataset.tabbar = state.bar;
  else delete root.dataset.tabbar;
}

export function useLab() {
  const [state, setState] = useState<LabState>(() => { const s = read(); applyRoot(s); return s; });
  useLayoutEffect(() => applyRoot(state), [state.brand, state.theme, state.large, state.bar]);
  useLayoutEffect(() => {
    // After the brand's presets (applyPresets above): a switch in the URL wins over the brand file,
    // its default written out (the module reads a missing and a default attribute the same).
    const root = document.documentElement;
    for (const [k, { attr, value: map }] of Object.entries(VARIANT_ATTR) as [keyof typeof VARIANT_ATTR, (typeof VARIANT_ATTR)[keyof typeof VARIANT_ATTR]][]) {
      const value = state.v[k];
      if (!state.set.has(k)) continue;
      root.setAttribute(attr, map ? map(value) : value);
    }
    if (state.v.vt === 'page') root.dataset.labVt = 'page';
    else delete root.dataset.labVt;
  }, [state.v, state.set, state.brand]);
  useEffect(() => {
    // Browser back closes the More sheet (it has no history entry of its own) and follows the URL
    const back = () => setState(() => ({ ...read(), more: false }));
    addEventListener('popstate', back);
    return () => removeEventListener('popstate', back);
  }, []);
  const go = useCallback((route: Route, kind: TransitionKind = 'tab') => {
    const change = () => {
      setState((s) => {
        if (s.route === route) return s;
        const next = { ...s, route };
        write(next, true);
        return next;
      });
      document.querySelector('.app-shell-main')?.scrollTo(0, 0);
    };
    // ?vt=page: page changes as an app router does them (a tab, a push into the detail): a
    // cross-fade with a mouse, at once on touch, the incoming page alone for a push; the content
    // named as an app names its page (Paper: `page`), the shell above it with the new state at once
    if (document.documentElement.dataset.labVt === 'page') void viewTransition(change, { kind });
    else change();
  }, []);
  const setVariant = useCallback(<K extends VariantKey>(key: K, value: Variants[K]) => {
    setState((s) => {
      const next = { ...s, v: { ...s.v, [key]: value }, set: new Set([...s.set, key]) };
      write(next, false);
      return next;
    });
  }, []);
  const set = useCallback((patch: Partial<Omit<LabState, 'route'>>) => {
    setState((s) => {
      const next = { ...s, ...patch };
      if (patch.theme) storeTheme(patch.theme);
      write(next, false);
      return next;
    });
  }, []);
  return { ...state, go, set, setVariant };
}

/** Plain made-up rows for the long lists: deterministic, so screenshots and tests stay stable. */
export function madeUpRows(count: number, words: readonly string[], seed = 7) {
  let n = seed;
  const next = () => (n = (n * 9301 + 49297) % 233280) / 233280;
  return Array.from({ length: count }, (_, i) => ({
    id: `r${i}`,
    title: `${words[i % words.length]} ${1 + Math.floor(next() * 90)}`,
    value: Math.round((next() * 400 - 300) * 100) / 100,
    color: (1 + Math.floor(next() * 8)) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8,
    day: 1 + Math.floor(next() * 28),
  }));
}
