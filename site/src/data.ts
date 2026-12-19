// The generated data (scripts/gen.mjs) and the loaders the router and the prerender share: a
// page's JSON, the example modules it shows and the token/icon data its widgets read are loaded
// before the page renders, on the server (prerender) and in the browser alike.
import type { ComponentType } from 'react';
import navData from './generated/nav.json';
import metaData from './generated/meta.json';

export interface PropRow { name: string; type: string; required: boolean; default: string | null; description: string }
export interface ComponentProps { name: string; source: string; line: number; description: string; props: PropRow[]; native: string[]; nativeText: string }
export interface ExampleData { id: string; file: string; code: string; title: string; description: string; layout: string; view?: 'fit' | 'phone' | 'tablet' | 'desktop'; html: string }
export interface PairHalf { kind: 'do' | 'dont'; example: string | null; html: string }
export interface Rule { id: string; level: 'MUST' | 'SHOULD' | 'NEVER'; text: string }
export interface PageData {
  slug: string; section: string; title: string; summary: string; group: string | null;
  components: string[]; classes: string[]; related: { slug: string; title: string }[];
  importCode: string | null; importHtml: string | null; html: string; toc: { id: string; title: string }[];
  pairs: { do: PairHalf | null; dont: PairHalf | null }[]; rules: Rule[]; examples: string[];
  exampleData: Record<string, ExampleData>; props: Record<string, ComponentProps>; widgets: string[];
  prev: { slug: string; title: string } | null; next: { slug: string; title: string } | null;
  status: PageStatus | null; playground: PlaygroundData | null; anatomy: AnatomyData | null; changes: { version: string; html: string[] }[]; source: string;
}
export interface PlaygroundData { component: string; props: Record<string, string | number | boolean | null>; state?: string; hide?: string[]; types: Record<string, (string | number)[]> }
export interface AnatomyData {
  example: string;
  parts: { n: number; name: string; class: string; what: string; tokens: { prop: string; token: string; light: string | null; dark: string | null }[] }[];
  tokens: { token: string; description: string; light: string | null; dark: string | null }[];
}
export interface PageStatus { status: 'stable' | 'beta' | 'deprecated'; since: string; changed: string; replacement: string | null; new: boolean; a11y: { reviewed: string; scope: string } | null }
export interface SiteVersion { release: string; describe: string; commit: string; short: string; date: string }
export interface NavPage { slug: string; title: string; summary: string; section: string; group: string | null; components: string[] }
export interface TokenEntry {
  name: string; path: string[]; level: number; type: string | null; description: string; raw: string;
  light: string | null; dark: string | null;
  brands?: Record<string, { light: string | null; dark: string | null }>;
  contrast?: Record<string, { page?: number; surface?: number; text?: number; on?: number }>;
  presets?: Record<string, string | null>;
}
export interface TokenData { index: TokenEntry[]; situations: string[]; presets: string[]; media: string[]; brands: string[] }
export interface IconEntry { name: string; category?: string; keywords: string[]; en: string[]; de: string[]; svg: string }

export const nav = navData as unknown as { nav: { id: string; title: string; pages: { slug: string; title: string; group: string | null; badge: string | null }[] }[]; sections: { id: string; title: string }[]; groups: string[]; pages: NavPage[] };
export const meta = metaData as { version: SiteVersion; latestRelease: string; siteUrl: string; components: number; tokens: number; icons: number; rules: number; lint: number };

const pageModules = import.meta.glob<{ default: PageData }>('./generated/pages/*.json');
export const exampleModules = import.meta.glob<{ default: ComponentType }>('../content/examples/**/*.tsx');

export interface Loaded {
  page: PageData | null;
  examples: Record<string, ComponentType>;
  tokens: TokenData | null;
  icons: IconEntry[] | null;
}

let tokenCache: TokenData | null = null;
let iconCache: IconEntry[] | null = null;
export async function loadTokens(): Promise<TokenData> {
  tokenCache ??= (await import('./generated/tokens.json')).default as unknown as TokenData;
  return tokenCache;
}
export async function loadIcons(): Promise<IconEntry[]> {
  iconCache ??= (await import('./generated/icons.json')).default as unknown as IconEntry[];
  return iconCache;
}

const TOKEN_WIDGETS = new Set(['tokens', 'colour-roles', 'brand-inputs', 'brand-palettes', 'type-scale', 'spacing-scale', 'radius-levels', 'elevation-levels', 'motion', 'breakpoints', 'z-layers', 'token-overview', 'contrast-checks', 'shape-preview', 'brand-preview', 'brand-builder']);

/** The page at `slug` ('' = home) with everything it renders. */
export async function loadPage(slug: string): Promise<Loaded> {
  const out: Loaded = { page: null, examples: {}, tokens: null, icons: null };
  if (!slug) {
    out.icons = await loadIcons();
    return out;
  }
  const mod = pageModules[`./generated/pages/${slug.replace(/\//g, '__')}.json`];
  if (!mod) return out;
  const page = (await mod()).default;
  out.page = page;
  await Promise.all(page.examples.map(async (id) => {
    const m = exampleModules[`../content/examples/${id}.tsx`];
    if (m) out.examples[id] = (await m()).default;
  }));
  if (page.widgets.some((w) => TOKEN_WIDGETS.has(w) || w.startsWith('v-'))) out.tokens = await loadTokens();
  if (page.widgets.some((w) => w === 'icons' || w.startsWith('v-icon'))) out.icons = await loadIcons();
  return out;
}

export const BASE = import.meta.env.BASE_URL;
/** A site path ('components/button/') as an absolute URL path under the base. */
export const href = (path: string) => `${BASE}${path.replace(/^\//, '')}`;
export const allSlugs = () => nav.pages.map((p) => p.slug);
