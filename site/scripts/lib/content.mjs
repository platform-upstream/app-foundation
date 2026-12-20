// Content pages (site/content): Markdown with YAML front matter. Extensions over Markdown:
//
//   <!-- example: button/variants -->        a live example (content/examples/button/variants.tsx)
//   <!-- widget: colour-table -->            an interactive block of the site (tables, browsers)
//   ::: do button/one-primary                a do/don't pair half (example optional)
//   One filled main action.
//   :::
//   - MUST `button.one-primary` Text …       a rule (MUST, SHOULD, NEVER) with a stable id
//
// The same source gives the site's HTML (marked + shiki at build time) and the Markdown twin for
// agents (examples as code fences, widgets as generated tables, props tables appended).
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import YAML from 'yaml';

export const SECTIONS = [
  { id: 'getting-started', title: 'Getting started' },
  { id: 'foundations', title: 'Foundations' },
  { id: 'components', title: 'Components' },
  { id: 'patterns', title: 'Patterns' },
  { id: 'templates', title: 'Templates' },
  { id: 'content', title: 'Content' },
  { id: 'accessibility', title: 'Accessibility' },
];

export const COMPONENT_GROUPS = ['Actions', 'Inputs', 'Selection', 'Lists', 'Figures', 'Marks', 'Overlays', 'Feedback', 'Layout', 'Shell'];

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

export function parseFrontMatter(text, file) {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (!m) throw new Error(`${file}: front matter missing`);
  return { data: YAML.parse(m[1]) ?? {}, body: text.slice(m[0].length) };
}

const RULE = /^- (MUST|SHOULD|NEVER) `([a-z0-9][a-z0-9.-]*)` (.+)$/;

/** Rules of a body: [{ id, level, text }]; ids must be unique and start with the page slug. */
export function rulesOf(body) {
  const rules = [];
  for (const line of body.split('\n')) {
    const m = RULE.exec(line.trim());
    if (m) rules.push({ id: m[2], level: m[1], text: m[3].trim() });
  }
  return rules;
}

/** Do/don't blocks: [{ kind, example, text }] in order. */
export function pairsOf(body) {
  const out = [];
  const re = /^::: (do|dont) ?([\w/-]*)\n([\s\S]*?)\n:::$/gm;
  let m;
  while ((m = re.exec(body))) out.push({ kind: m[1], example: m[2] || null, text: m[3].trim() });
  return out;
}

/** The do/don't pairs whose two halves both have an example: [{ do, dont }] (example ids). */
export function pairHalves(body) {
  const list = pairsOf(body);
  const out = [];
  list.forEach((x, i) => { const next = list[i + 1]; if (x.kind === 'do' && next?.kind === 'dont' && x.example && next.example) out.push({ do: x.example, dont: next.example }); });
  return out;
}

export function examplesOf(body) {
  return [...body.matchAll(/<!-- example: ([\w/-]+) -->/g)].map((m) => m[1]);
}

/** Whole screens (`<!-- screen: templates/list -->`): an example shown in phone and desktop frames. */
export function screensOf(body) {
  return [...body.matchAll(/<!-- screen: ([\w/-]+) -->/g)].map((m) => m[1]);
}

export function widgetsOf(body) {
  return [...body.matchAll(/<!-- widget: ([\w-]+)(?: ([^>]*?))? -->/g)].map((m) => ({ id: m[1], arg: m[2] ?? null }));
}

/** Every page of the content folder: { slug, section, file, data, body }. */
export function loadPages(contentDir) {
  const pages = [];
  for (const file of walk(join(contentDir, 'pages'))) {
    if (!file.endsWith('.md')) continue;
    const rel = relative(join(contentDir, 'pages'), file).split(sep).join('/').replace(/\.md$/, '');
    const { data, body } = parseFrontMatter(readFileSync(file, 'utf8'), file);
    const section = rel.includes('/') ? rel.split('/')[0] : rel;
    pages.push({ slug: rel, section, file, data, body });
  }
  for (const file of walk(join(contentDir, 'components'))) {
    if (!file.endsWith('.md')) continue;
    const name = relative(join(contentDir, 'components'), file).replace(/\.md$/, '');
    const { data, body } = parseFrontMatter(readFileSync(file, 'utf8'), file);
    pages.push({ slug: `components/${name}`, section: 'components', file, data, body });
  }
  return pages;
}

/** Examples: { 'button/variants': { id, file, source, code, title, description } }. */
export function loadExamples(contentDir) {
  const out = {};
  for (const file of walk(join(contentDir, 'examples'))) {
    if (!file.endsWith('.tsx')) continue;
    const id = relative(join(contentDir, 'examples'), file).split(sep).join('/').replace(/\.tsx$/, '');
    const source = readFileSync(file, 'utf8');
    const title = /^\/\/ title: (.+)$/m.exec(source)?.[1]?.trim() ?? id.split('/').pop();
    const description = /^\/\/ description: (.+)$/m.exec(source)?.[1]?.trim() ?? '';
    // The code an app writes: header comments gone, imports as in an app (src/foundation)
    const code = source
      .replace(/^\/\/ (title|description|layout|view|cap): .*\n/gm, '')
      .replace(/from '@ds\/([\w-]+)'/g, "from './foundation/$1.js'")
      .replace(/from '@ds\/([\w-]+)\.js'/g, "from './foundation/$1.js'")
      .replace(/^\n+/, '')
      .trimEnd() + '\n';
    const layout = /^\/\/ layout: (.+)$/m.exec(source)?.[1]?.trim() ?? 'stack';
    // The width the example opens at: fit (the column) or a device frame (a desktop-only part)
    const view = /^\/\/ view: (phone|tablet|desktop)$/m.exec(source)?.[1] ?? 'fit';
    // As a page's hero on a phone the stage stops at 340 px and fades; `cap: none` shows it whole (an
    // example only a little taller, or one whose last part, a sheet's foot, is the point)
    const cap = /^\/\/ cap: none$/m.test(source) ? 'none' : undefined;
    out[id] = { id, file: relative(contentDir, file).split(sep).join('/'), code, title, description, layout, view, ...(cap ? { cap } : {}) };
  }
  return out;
}
