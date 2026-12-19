// The prerender entry (scripts/prerender.mjs): one page as HTML plus its head tags.
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { allSlugs, loadPage, meta } from './data';
import { RouterProvider, routeOf, titleOf } from './router';
import { App } from './App';
import './styles';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export { allSlugs };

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
  const description = page?.summary ?? 'Components, tokens and rules of the design module: live examples for people, Markdown, JSON and an MCP server for agents.';
  const url = `${meta.siteUrl}/${route.slug ? `${route.slug}/` : ''}`;
  const head = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    page ? `<link rel="alternate" type="text/markdown" title="Markdown" href="${meta.siteUrl}/${page.slug}.md" />` : '',
  ].filter(Boolean).join('\n    ');
  return { html, head, found: !route.slug || !!page };
}
