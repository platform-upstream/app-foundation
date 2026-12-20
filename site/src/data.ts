// The generated data (scripts/gen.mjs) and the loaders the router and the prerender share: a
// page's JSON, the example modules it shows and the token/icon data its widgets read are loaded
// before the page renders, on the server (prerender) and in the browser alike.
import { loadVisuals } from './visualsLoader';
import type { ComponentType } from 'react';
import navData from './generated/nav.json';
import metaData from './generated/meta.json';

export interface PropRow { name: string; type: string; required: boolean; default: string | null; description: string; deprecated?: boolean }
export interface ComponentProps { name: string; source: string; line: number; description: string; props: PropRow[]; native: string[]; nativeText: string }
export interface ExampleData { id: string; file: string; code: string; title: string; description: string; layout: string; view?: 'fit' | 'phone' | 'tablet' | 'desktop'; cap?: 'none'; html: string }
export interface PairHalf { kind: 'do' | 'dont'; example: string | null; html: string }
export interface Rule { id: string; level: 'MUST' | 'SHOULD' | 'NEVER'; text: string }
export interface PageData {
  slug: string; section: string; title: string; summary: string; blurb: string; group: string | null;
  components: string[]; classes: string[]; related: { slug: string; title: string }[];
  importCode: string | null; importHtml: string | null; html: string; toc: { id: string; title: string }[];
  pairs: { do: PairHalf | null; dont: PairHalf | null }[]; rules: Rule[]; examples: string[];
  exampleData: Record<string, ExampleData>; props: Record<string, ComponentProps>; widgets: string[];
  prev: { slug: string; title: string } | null; next: { slug: string; title: string } | null;
  status: PageStatus | null; playground: PlaygroundData | null; anatomy: AnatomyData | null; changes: { version: string; items: { html: string; children: string[] }[] }[]; source: string;
}
export interface PlaygroundData { component: string; props: Record<string, string | number | boolean | null>; state?: string; hide?: string[]; types: Record<string, (string | number)[]> }
export interface AnatomyData {
  example: string;
  parts: { n: number; name: string; class: string; text: boolean; what: string; tokens: { prop: string; token: string; light: string | null; dark: string | null }[] }[];
  tokens: { token: string; description: string; light: string | null; dark: string | null }[];
}
export interface PageStatus { status: 'stable' | 'beta' | 'deprecated'; since: string; changed: string; replacement: string | null; new: boolean; a11y: { reviewed: string; scope: string } | null }
export interface SiteVersion { release: string; describe: string; commit: string; short: string; date: string }
export interface NavPage { slug: string; title: string; summary: string; blurb: string; section: string; group: string | null; components: string[] }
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

export const pageModules = import.meta.glob<{ default: PageData }>('./generated/pages/*.json');
export const exampleModules = import.meta.glob<{ default: ComponentType }>('../content/examples/**/*.tsx');

export interface Loaded {
  page: PageData | null;
  /** A section's overview ('components', …): its pages with a rendered preview each. */
  section: string | null;
  thumbs: Record<string, string> | null;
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
  const out: Loaded = { page: null, section: null, thumbs: null, examples: {}, tokens: null, icons: null };
  if (!slug) {
    out.icons = await loadIcons();
    out.thumbs = await loadThumbs('home');
    return out;
  }
  // A section with one page (accessibility) has no overview: its slug is that page
  if (sectionSlugs().includes(slug)) {
    out.section = slug;
    out.thumbs = await loadThumbs(slug);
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
  if (page.widgets.some((w) => w.startsWith('v-'))) await loadVisuals();
  return out;
}

export const BASE = import.meta.env.BASE_URL;
/** A site path ('components/button/') as an absolute URL path under the base. */
export const href = (path: string) => `${BASE}${path.replace(/^\//, '')}`;
export const allSlugs = () => nav.pages.map((p) => p.slug);

/** The sections: icon, colour slot of their chip and the line their overview starts with. */
export const SECTION_INFO: Record<string, { icon: string; color: number; blurb: string }> = {
  'getting-started': { icon: 'rocket', color: 1, blurb: 'Install the module in an app, or point an agent at the rules, the MCP server and the lint checks.' },
  foundations: { icon: 'sliders', color: 6, blurb: 'Colour roles, type, spacing, shape, elevation, motion and icons: every value a token, every token derived.' },
  components: { icon: 'grid', color: 2, blurb: 'Every component live, with its rules, do and don\'t, accessibility, anatomy and props.' },
  patterns: { icon: 'listChecks', color: 4, blurb: 'How the parts combine: forms, lists, sheets, empty states, errors and loading.' },
  templates: { icon: 'tv', color: 5, blurb: 'Whole screens at phone and desktop width, ready to copy.' },
  content: { icon: 'pencil', color: 3, blurb: 'Writing the interface: short German labels, numbers in de-CH format, no filler.' },
  accessibility: { icon: 'shield', color: 7, blurb: 'Contrast, focus, targets, screen readers and reduced motion, built in and checked.' },
};
/** The icon of a component group (the sidebar and the overview's group heads). */
export const GROUP_ICON: Record<string, string> = { Actions: 'zap', Inputs: 'pencil', Selection: 'checkCircle', Lists: 'listChecks', Figures: 'chart', Marks: 'tag', Overlays: 'maximize', Feedback: 'bell', Layout: 'grid', Shell: 'house' };
/** Sections with an overview page (the ones with pages). */
export const sectionSlugs = () => nav.sections.filter((s) => SECTION_INFO[s.id] && nav.pages.filter((p) => p.section === s.id).length > 1).map((s) => s.id);
export const sectionTitle = (id: string) => nav.sections.find((s) => s.id === id)?.title ?? id;
export const groupId = (g: string) => g.toLowerCase().replace(/[^a-z0-9]+/g, '-');

// Previews of the pages (the first example of each, rendered to HTML by the prerender: no script
// and no example code on an overview). On the server the prerender hands them in.
const thumbCache: Record<string, Record<string, string>> = {};
let serverThumbs: ((section: string) => Record<string, string>) | null = null;
export function provideThumbs(fn: (section: string) => Record<string, string>) { serverThumbs = fn; }
export async function loadThumbs(section: string): Promise<Record<string, string>> {
  const hit = thumbCache[section];
  if (hit) return hit;
  if (serverThumbs) return (thumbCache[section] = serverThumbs(section));
  try {
    const res = await fetch(`${BASE}thumbs/${section}.json`);
    thumbCache[section] = res.ok ? await res.json() : {};
  } catch { thumbCache[section] = {}; }
  return thumbCache[section] ?? {};
}
