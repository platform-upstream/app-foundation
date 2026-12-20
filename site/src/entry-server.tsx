// The prerender entry (scripts/prerender.mjs): one page as HTML plus its head tags.
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { allSlugs, exampleModules, loadPage, meta, nav, pageModules, provideThumbs, sectionSlugs, SECTION_INFO } from './data';
import { HeadingLevel } from '@ds/Design';
import { RouterProvider, routeOf, titleOf } from './router';
import { App } from './App';
import './styles';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export { allSlugs, sectionSlugs };

// A page's preview for the overviews: its first example rendered to HTML once (ids prefixed, so
// many previews on one page never share an id or a radio group's name)
const THUMB_SECTIONS = ['components', 'patterns', 'templates'];
const HOME_THUMBS = ['components/button', 'components/segment', 'components/switch-button', 'components/amount', 'components/chips', 'components/banner', 'components/charts', 'components/choice-cards', 'components/stepper', 'components/slider', 'components/status', 'components/stat-band', 'components/list', 'components/icon-chip', 'components/tabs', 'components/date-picker', 'patterns/lists'];
export async function prepare(): Promise<Record<string, Record<string, string>>> {
  const out: Record<string, Record<string, string>> = { home: {} };
  for (const p of nav.pages) {
    if (!THUMB_SECTIONS.includes(p.section)) continue;
    const mod = pageModules[`./generated/pages/${p.slug.replace(/\//g, '__')}.json`];
    if (!mod) continue;
    const page = (await mod()).default;
    const id = page.examples.find((e) => !/\/(do|dont)-/.test(e));
    const load = id ? exampleModules[`../content/examples/${id}.tsx`] : undefined;
    if (!id || !load) continue;
    const Comp = (await load()).default;
    const html = renderToString(<div className="docs-thumb__page" lang="de" data-layout={page.exampleData[id]?.layout}><HeadingLevel level={4}><Comp /></HeadingLevel></div>, { identifierPrefix: `t-${p.slug.replace(/\W/g, '-')}-` });
    // Links inside a preview would break the card's own link (the parser closes an <a> at the next)
    const safe = html.replace(/<a\b/g, '<span').replace(/<\/a>/g, '</span>').replace(/\shref="[^"]*"/g, '');
    (out[p.section] ??= {})[p.slug] = safe;
    if (HOME_THUMBS.includes(p.slug)) out.home![p.slug] = safe;
  }
  for (const s of Object.keys(SECTION_INFO)) out[s] ??= {};
  provideThumbs((s) => out[s] ?? {});
  return out;
}

export async function render(path: string): Promise<{ html: string; head: string; found: boolean }> {
  const route = routeOf(path);
  const loaded = await loadPage(route.slug);
  const html = renderToString(
    <StrictMode>
      <RouterProvider initial={route} loaded={loaded}>
        <App />
      </RouterProvider>
    </StrictMode>,
  );
  const page = loaded.page;
  const title = titleOf(loaded);
  const sectionDesc = loaded.section ? SECTION_INFO[loaded.section]?.blurb : null;
  const description = page?.summary.replace(/`/g, '') ?? sectionDesc ?? 'Components, tokens and rules of the design module: live examples for people, Markdown, JSON and an MCP server for agents.';
  const url = `${meta.siteUrl}/${route.slug ? `${route.slug}/` : ''}`;
  const head = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    page ? `<link rel="alternate" type="text/markdown" title="Markdown" href="${meta.siteUrl}/${page.slug}.md" />` : '',
  ].filter(Boolean).join('\n    ');
  return { html, head, found: !route.slug || !!page || !!loaded.section };
}
