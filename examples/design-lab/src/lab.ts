// The lab's state: brand, route, theme and text size live in the URL (?brand=…&route=…&theme=…),
// so every situation has an address a test or a person on a phone can open. Routes push history
// entries (the back gesture works); brand, theme and text size replace the current one.
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { applyPresets } from './foundation/design-core.js';

export const BRANDS = ['paper', 'finance', 'omni', 'acme'] as const;
export const ROUTES = ['home', 'list', 'detail', 'form', 'sheets', 'states', 'kit'] as const;
export const THEMES = ['light', 'dark', 'system'] as const;
/** The tab bar: as the brand sets it (--brand-tabbar-style), or forced to one variant. */
export const BARS = ['brand', 'capsule', 'docked'] as const;
export type BrandId = (typeof BRANDS)[number];
export type Route = (typeof ROUTES)[number];
export type Theme = (typeof THEMES)[number];
export type Bar = (typeof BARS)[number];

export const BRAND_NAMES: Record<BrandId, string> = { paper: 'Paper', finance: 'Finance', omni: 'Omni', acme: 'Acme' };
export const BRAND_LOGOS: Record<BrandId, string> = { paper: 'file', finance: 'chart', omni: 'sun', acme: 'leaf' };

/** Titles and icons of the brand's own screens; the shared situations carry the same names everywhere. */
export const SCREEN_NAMES: Record<BrandId, Record<'home' | 'list' | 'detail', { title: string; icon: string }>> = {
  paper: { home: { title: 'Start', icon: 'inbox' }, list: { title: 'Ablage', icon: 'archive' }, detail: { title: 'Stromrechnung Dezember', icon: 'file' } },
  finance: { home: { title: 'Übersicht', icon: 'house' }, list: { title: 'Monat', icon: 'calendar' }, detail: { title: 'Privatkonto', icon: 'landmark' } },
  omni: { home: { title: 'Heute', icon: 'sun' }, list: { title: 'Mail', icon: 'mail' }, detail: { title: 'Steuererklärung abgeben', icon: 'listChecks' } },
  acme: { home: { title: 'Projekte', icon: 'briefcase' }, list: { title: 'Aufgaben', icon: 'inbox' }, detail: { title: 'Website-Relaunch', icon: 'rocket' } },
};
export const SITUATIONS: Record<'form' | 'sheets' | 'states' | 'kit', { title: string; icon: string }> = {
  form: { title: 'Formular', icon: 'pencil' },
  sheets: { title: 'Sheets', icon: 'maximize' },
  states: { title: 'Zustände', icon: 'refresh' },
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

interface LabState { brand: BrandId; route: Route; theme: Theme; bar: Bar; large: boolean; more: boolean }

function read(): LabState {
  const q = new URLSearchParams(location.search);
  return {
    brand: pick(q.get('brand'), BRANDS, 'paper'),
    route: pick(q.get('route'), ROUTES, 'home'),
    theme: pick(q.get('theme'), THEMES, storedTheme() ?? 'system'),
    bar: pick(q.get('bar'), BARS, 'brand'),
    large: q.get('text') === 'large',
    more: q.get('sheet') === 'more',
  };
}

function write(s: LabState, push: boolean) {
  const q = new URLSearchParams({ brand: s.brand, route: s.route, theme: s.theme });
  if (s.bar !== 'brand') q.set('bar', s.bar);
  if (s.large) q.set('text', 'large');
  const url = `${location.pathname}?${q}`;
  if (push) history.pushState(null, '', url);
  else history.replaceState(null, '', url);
}

export function useLab() {
  const [state, setState] = useState<LabState>(read);
  useLayoutEffect(() => {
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
  }, [state.brand, state.theme, state.large, state.bar]);
  useEffect(() => {
    // Browser back closes the More sheet (it has no history entry of its own) and follows the URL
    const back = () => setState(() => ({ ...read(), more: false }));
    addEventListener('popstate', back);
    return () => removeEventListener('popstate', back);
  }, []);
  const go = useCallback((route: Route) => {
    setState((s) => {
      if (s.route === route) return s;
      const next = { ...s, route };
      write(next, true);
      return next;
    });
    document.querySelector('.app-shell-main')?.scrollTo(0, 0);
  }, []);
  const set = useCallback((patch: Partial<Omit<LabState, 'route'>>) => {
    setState((s) => {
      const next = { ...s, ...patch };
      if (patch.theme) storeTheme(patch.theme);
      write(next, false);
      return next;
    });
  }, []);
  return { ...state, go, set };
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
