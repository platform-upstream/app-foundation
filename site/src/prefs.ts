// Brand and theme of the whole site: attributes on <html> (the inline script in index.html sets
// them before the first paint), stored per browser. A brand switch re-applies the module's presets
// (shape, list, nav …) the brand's CSS asks for.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { applyPresets } from '@ds/design-core';

// Each brand's core and partner colour (from the lab's brand.css) for its swatch in the switch
export const BRANDS = [
  { id: 'finance', label: 'Finance', core: '#1f6feb', end: '#6fd3ff' },
  { id: 'paper', label: 'Paper', core: '#d9381e', end: '#fc619e' },
  { id: 'omni', label: 'Omni', core: '#e9a114', end: '#ffb98a' },
  { id: 'acme', label: 'Acme', core: '#0f7b6c', end: '#9fc3ff' },
] as const;
export type BrandId = (typeof BRANDS)[number]['id'];
export type Theme = 'light' | 'dark';

function read<T extends string>(key: string, allowed: readonly string[], fallback: T): T {
  if (typeof document === 'undefined') return fallback;
  const attr = key === 'brand' ? document.documentElement.dataset.brand : document.documentElement.dataset.theme;
  return (attr && allowed.includes(attr) ? attr : fallback) as T;
}

export function usePrefs() {
  // The server renders the defaults; the browser takes the stored values after hydration
  const [brand, setBrandState] = useState<BrandId>('finance');
  const [theme, setThemeState] = useState<Theme>('light');
  useEffect(() => {
    setBrandState(read('brand', BRANDS.map((b) => b.id), 'finance'));
    setThemeState(read('theme', ['light', 'dark'], 'light'));
  }, []);
  const setBrand = useCallback((b: BrandId) => {
    setBrandState(b);
    const root = document.documentElement;
    root.dataset.brand = b;
    // Presets follow the brand's CSS words (Omni: heads inside the box, top nav …)
    for (const a of [...root.attributes]) if (a.name.startsWith('data-ds-') && !a.name.endsWith('-choice')) root.removeAttribute(a.name);
    applyPresets(root, true);
    // Kept for the next page load: index.html's inline script sets them before the first paint
    const attrs = Object.fromEntries([...root.attributes].filter((a) => a.name.startsWith('data-ds-') && !a.name.endsWith('-choice')).map((a) => [a.name, a.value]));
    try {
      localStorage.setItem('docs.brand', b);
      localStorage.setItem('docs.presets', JSON.stringify({ brand: b, attrs }));
    } catch { /* private mode */ }
    syncFrames();
  }, []);
  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    document.documentElement.dataset.theme = t;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(document.body).backgroundColor);
    try { localStorage.setItem('docs.theme', t); } catch { /* private mode */ }
    syncFrames();
  }, []);
  return { brand, theme, setBrand, setTheme };
}

/** The site's one set of preferences (the header, the menu and the home page share it). */
export const PrefsContext = createContext<ReturnType<typeof usePrefs> | null>(null);
export function useSharedPrefs() {
  const v = useContext(PrefsContext);
  if (!v) throw new Error('useSharedPrefs outside PrefsContext');
  return v;
}

/**
 * The faces a brand's CSS names (--brand-font, -display, -numeric in its `[data-brand]` block),
 * read from the site's own style sheets, so a new brand needs no list here.
 */
function brandStacks(b: BrandId): string[] {
  const stacks = new Set<string>();
  const walk = (rules: CSSRuleList) => {
    for (const r of rules) {
      if (r instanceof CSSStyleRule && r.selectorText.includes(`[data-brand="${b}"]`)) {
        for (const p of ['--brand-font', '--brand-font-display', '--brand-font-numeric']) {
          const v = r.style.getPropertyValue(p).trim();
          if (v && !v.startsWith('var(')) stacks.add(v);
        }
      }
      if ('cssRules' in r && (r as CSSGroupingRule).cssRules) walk((r as CSSGroupingRule).cssRules);
    }
  };
  for (const sheet of document.styleSheets) {
    try { walk(sheet.cssRules); } catch { /* another origin's sheet */ }
  }
  return [...stacks];
}

const fontLoads = new Map<BrandId, Promise<void>>();
/**
 * Resolves once the brand's web fonts are in (at most `wait` ms): a brand switch applies the brand
 * with its own faces, so the page does not show the fallback first and reflow when they arrive.
 */
export function brandFontsReady(b: BrandId, wait = 1200): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return Promise.resolve();
  let load = fontLoads.get(b);
  if (!load) {
    const stacks = brandStacks(b);
    load = Promise.all(stacks.flatMap((s) => ['400', '700'].map((w) => document.fonts.load(`${w} 16px ${s}`).catch(() => [])))).then(() => undefined);
    fontLoads.set(b, load);
  }
  return Promise.race([load, new Promise<void>((r) => setTimeout(r, wait))]);
}

/** Fetches every brand's fonts once the page is idle, so a switch finds them in the cache. */
export function preloadBrandFonts() {
  const run = () => { for (const b of BRANDS) void brandFontsReady(b.id); };
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(run, { timeout: 4000 });
  else setTimeout(run, 1000);
}

/** The example frames (same origin) take the new look in the same frame as the page, before a
 *  view transition captures it (their storage event comes a frame or two later). */
function syncFrames() {
  for (const f of document.querySelectorAll('iframe')) {
    try { (f.contentWindow as (Window & { docsSync?: () => void }) | null)?.docsSync?.(); } catch { /* another origin */ }
  }
}
