// Examples rendered to static HTML in Node (Vite's SSR loader, no build): gen.mjs checks what an
// example shows against the content (a do and a don't that look the same, anatomy parts missing).
import { createRequire } from 'node:module';
import { join } from 'node:path';

/** { id: html } of the given examples (content/examples/<id>.tsx); a failing example maps to an Error. */
export async function renderExamples(site, ids) {
  const require = createRequire(join(site, 'package.json'));
  const { createServer } = await import(require.resolve('vite'));
  const { renderToStaticMarkup } = require('react-dom/server');
  const React = require('react');
  const server = await createServer({
    root: site, configFile: false, logLevel: 'error', appType: 'custom',
    resolve: { alias: { '@ds': join(site, 'src', 'foundation') } },
    server: { middlewareMode: true, hmr: false, ws: false },
    oxc: { jsx: { runtime: 'automatic' } },
  });
  const out = {};
  try {
    for (const id of ids) {
      try {
        const mod = await server.ssrLoadModule(`/content/examples/${id}.tsx`);
        out[id] = renderToStaticMarkup(React.createElement(mod.default));
      } catch (e) { out[id] = e instanceof Error ? e : new Error(String(e)); }
    }
  } finally { await server.close(); }
  return out;
}

/** The HTML without a closed <dialog> (a sheet before anyone opens it): what a do/don't stage
 *  shows. Menus and popovers stay: the stage of a pair shows them open under their button. */
export function visibleHtml(html) {
  let out = html;
  for (const open of [/<dialog\b(?![^>]*\sopen[\s=>])[^>]*>/]) {
    for (let m = open.exec(out); m; m = open.exec(out)) out = out.slice(0, m.index) + out.slice(endOf(out, m.index));
  }
  return out;
}

/** The index right after the element that starts at `at` (its closing tag, nesting counted). */
function endOf(html, at) {
  const tag = /^<(\w+)/.exec(html.slice(at))[1];
  const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'g');
  re.lastIndex = at;
  let depth = 0;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return m.index + m[0].length;
  }
  return html.length;
}

/** The class names in an HTML string. */
export function classesOf(html) {
  return new Set([...html.matchAll(/\sclass="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/)).filter(Boolean));
}
