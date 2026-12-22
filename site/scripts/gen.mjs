#!/usr/bin/env node
// The one generator of the design system's documentation. Reads the registry sources
// (frontendregistry/sources/design: every Design*.tsx, tokens.css, icons.ts) and the
// content pages (site/content), and writes:
//
//   site/src/foundation/**              the registry files the site uses (git-ignored)
//   site/src/generated/*.json           the site's data (git-ignored)
//   designdocs/data/**                  agent data, committed: components.json, tokens.json (DTCG),
//                                       modes/*.json, resolver.json, tokens-index.json, icons.json,
//                                       rules.json, llms.txt, pages/**/*.md (read by cmd/design-mcp)
//   frontendregistry/sources/design/AGENTS.design.md   the always-loaded index for apps (< 8 KB)
//
// --check writes nothing for the committed outputs and fails when they differ from a fresh
// generation (CI: ci/check.sh).
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked } from 'marked';
import YAML from 'yaml';
import { createHighlighter, createCssVariablesTheme } from 'shiki';
import { installFoundation, registryManifest } from './lib/foundation.mjs';
import { extractProps } from './lib/props.mjs';
import { jsdocProblems } from './lib/jsdoc.mjs';
import { readTokens, buildIndex, buildDtcg, BRANDS } from './lib/tokens.mjs';
import { byCategory, readIcons } from './lib/icons.mjs';
import { buildVisuals } from './lib/visuals.mjs';
import { parseFrontMatter, loadPages, loadExamples, screensOf, rulesOf, pairsOf, pairHalves, examplesOf, widgetsOf, SECTIONS, COMPONENT_GROUPS } from './lib/content.mjs';
import { widgetMarkdown } from './lib/widgets.mjs';
import { agentsSnippet, llmsTxt } from './lib/agents.mjs';
import { mcpData } from './lib/mcp-clients.mjs';
import { readRules, tokensOfClass } from './lib/anatomy.mjs';
import { importTs } from './lib/import-ts.mjs';
const { codeBreaks, codeParts, joinPieces, inlineParts, shortCode } = await importTs(new URL('../src/codeBreak.ts', import.meta.url));
import { renderExamples, visibleHtml, classesOf } from './lib/render.mjs';
import { readChangelog, changelogMarkdown, changesOf, lastChanged, firstNamed, compareVersions } from './lib/changelog.mjs';

const escapeHtml = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Inline code as unbreakable pieces (see the codespan renderer); the same as Inline.tsx on the client. */
export function codePieces(text) {
  return joinPieces(inlineParts(text), (p) => `<span class="${p.length > 30 ? 'docs-any' : 'docs-nw'}">${escapeHtml(p)}</span>`, '<wbr>').join('');
}

// A wrapped code line breaks at spaces only (codeBreak.ts); a name such as --ds-radius-surface or
// app-foundation never tears at its hyphens
export { codeBreaks };

export const SITE_URL = 'https://platform-upstream.github.io/app-foundation';

const here = dirname(fileURLToPath(import.meta.url));
const site = resolve(here, '..');
const repo = resolve(site, '..');
const design = join(repo, 'frontendregistry', 'sources', 'design');
const content = join(site, 'content');
const check = process.argv.includes('--check');

function rel(p) { return relative(repo, p).split(sep).join('/'); }

// ---------------------------------------------------------------- sources
// Every Design*.tsx is documented: a new file joins by being there. Not the kit page (a route of an
// app, not a block) and the calendar DesignForm.tsx loads by itself.
const INTERNAL = new Set(['DesignKit.tsx', 'DesignCalendar.tsx']);
const componentFiles = readdirSync(design).filter((f) => /^Design\w*\.tsx$/.test(f) && !INTERNAL.has(f)).sort((a, b) => a.length - b.length || a.localeCompare(b));
{
  // The JSDoc is the documentation: missing or doubled, nothing is written, in every mode
  const wrong = componentFiles.flatMap((f) => jsdocProblems(readFileSync(join(design, f), 'utf8'), `frontendregistry/sources/design/${f}`));
  const listed = new Set(registryManifest(repo).files.map((f) => f.source));
  for (const f of componentFiles) if (!listed.has(`sources/design/${f}`)) wrong.push(`frontendregistry/registry.json: sources/design/${f} is not listed, no app and no docs page gets it`);
  if (wrong.length) {
    console.error(`gen: ${wrong.length} problem(s) in the component sources, nothing written:\n  ${wrong.join('\n  ')}`);
    process.exit(1);
  }
}
installFoundation(repo, site, ['design', 'palette']);
const props = extractProps(
  componentFiles.map((f) => join(site, 'src/foundation', f)),
  (f) => `frontendregistry/sources/design/${f.split('/').pop()}`,
);
// Props every component shares: one plain description instead of an empty cell
const COMMON_PROPS = {
  className: 'Classes on the outer element (its place in a layout), never a look of its own.',
  id: 'The element\'s id (a label elsewhere, aria-controls, tests).',
  children: 'The content.',
};
for (const c of Object.values(props)) for (const p of c.props) if (!p.description && COMMON_PROPS[p.name]) p.description = COMMON_PROPS[p.name];
const tokenRows = readTokens(readFileSync(join(design, 'tokens.css'), 'utf8'), readFileSync(join(repo, 'examples/design-lab/src/brand.css'), 'utf8'));
const tokens = buildIndex(tokenRows);
const dtcg = buildDtcg(tokenRows, tokens.index);
/** The measured facts behind the foundation charts (lib/visuals.mjs). */
const visuals = buildVisuals(tokens.index, tokenRows, BRANDS);
const icons = readIcons(readFileSync(join(design, 'icons.ts'), 'utf8'), join(content, 'icon-keywords.yaml'), join(content, 'icon-categories.yaml'));
const pages = loadPages(content);
const examples = loadExamples(content);
const coreRules = readFileSync(join(content, 'agents-core.md'), 'utf8');
/** German search terms per component (content/component-keywords.yaml). */
const keywords = YAML.parse(readFileSync(join(content, 'component-keywords.yaml'), 'utf8')) ?? {};
/** Everyday words (English, German) and what they mean in the kit (content/synonyms.yaml): site search and MCP. */
const synonyms = YAML.parse(readFileSync(join(content, 'synonyms.yaml'), 'utf8')) ?? [];
/** Release and status per component (content/component-status.yaml); missing = new in the next release. */
const statusList = YAML.parse(readFileSync(join(content, 'component-status.yaml'), 'utf8')) ?? {};
/** The releases of MIGRATING.md, newest first: the changelog page, "Changes" per component, last changed. */
const releases = readChangelog(readFileSync(join(repo, 'MIGRATING.md'), 'utf8'));
const latestRelease = releases[0]?.version ?? 'v0.0.0';
for (const p of pages) if (p.body.includes('<!-- changelog -->')) p.body = p.body.replace('<!-- changelog -->', changelogMarkdown(releases));

/** The prop playground per component page (content/playground.yaml). */
const playground = YAML.parse(readFileSync(join(content, 'playground.yaml'), 'utf8')) ?? { types: {}, pages: {} };

/** Anatomy and tokens per component page (content/anatomy.yaml), read against components.css. */
const anatomyList = YAML.parse(readFileSync(join(content, 'anatomy.yaml'), 'utf8')) ?? {};
const cssRules = readRules(readFileSync(join(design, 'components.css'), 'utf8'));

/** Agent skills (content/skills/<name>/SKILL.md): published under /.well-known/agent-skills/. */
const skills = existsSync(join(content, 'skills')) ? readdirSync(join(content, 'skills')).sort().map((name) => {
  const text = readFileSync(join(content, 'skills', name, 'SKILL.md'), 'utf8');
  const { data } = parseFrontMatter(text, `content/skills/${name}/SKILL.md`);
  return { name, text, data };
}) : [];

// ---------------------------------------------------------------- validation
const problems = [];
for (const sk of skills) {
  if (sk.data.name !== sk.name || !/^[a-z0-9-]{1,64}$/.test(sk.name)) problems.push(`content/skills/${sk.name}: front matter name must be the folder name (a-z, 0-9, -)`);
  if (!sk.data.description || sk.data.description.length > 1024) problems.push(`content/skills/${sk.name}: description missing or over 1024 characters`);
}
const bySlug = new Map(pages.map((p) => [p.slug, p]));
const documented = new Map();
const ruleIds = new Map();
for (const p of pages) {
  for (const k of ['title', 'summary', 'blurb']) if (!p.data[k]) problems.push(`${rel(p.file)}: front matter "${k}" missing`);
  // The blurb is the one line of the page's card in the overviews: it must fit whole
  if (p.data.blurb && String(p.data.blurb).length > 48) problems.push(`${rel(p.file)}: blurb over 48 characters (the card shows it whole)`);
  if (p.section === 'components') {
    if (!COMPONENT_GROUPS.includes(p.data.group)) problems.push(`${rel(p.file)}: group "${p.data.group}" is not one of ${COMPONENT_GROUPS.join(', ')}`);
    for (const c of p.data.components ?? []) {
      if (!props[c]) problems.push(`${rel(p.file)}: component ${c} is not exported by ${componentFiles.join(', ')}`);
      if (documented.has(c)) problems.push(`${rel(p.file)}: ${c} is documented on ${documented.get(c)} too`);
      documented.set(c, p.slug);
    }
  }
  for (const e of [...examplesOf(p.body), ...screensOf(p.body)]) if (!examples[e]) problems.push(`${rel(p.file)}: example ${e} not found (content/examples/${e}.tsx)`);
  for (const pair of pairsOf(p.body)) if (pair.example && !examples[pair.example]) problems.push(`${rel(p.file)}: example ${pair.example} not found`);
  if (p.data.thumb && !examplesOf(p.body).includes(p.data.thumb)) problems.push(`${rel(p.file)}: thumb ${p.data.thumb} is not an example on the page`);
  for (const r of rulesOf(p.body)) {
    if (ruleIds.has(r.id)) problems.push(`${rel(p.file)}: rule id ${r.id} also on ${ruleIds.get(r.id)}`);
    ruleIds.set(r.id, p.slug);
  }
  for (const link of p.data.related ?? []) if (!bySlug.has(link)) problems.push(`${rel(p.file)}: related page ${link} does not exist`);
}
for (const [i, entry] of synonyms.entries()) {
  if (!Array.isArray(entry.words) || !entry.words.length || !Array.isArray(entry.means) || !entry.means.length) { problems.push(`content/synonyms.yaml: entry ${i + 1} needs words and means`); continue; }
  if (entry.note != null && (typeof entry.note !== 'string' || entry.note.includes('\n'))) problems.push(`content/synonyms.yaml: entry ${i + 1}: note is one line of text`);
  for (const m of entry.means) {
    const known = props[m] || pages.some((p) => p.data.title === m) || tokens.index.some((t) => t.name.split('-').includes(m));
    if (!known) problems.push(`content/synonyms.yaml: "${m}" (entry ${i + 1}) is no component, page title or token word`);
  }
}
// A rule that tells an agent to hand-roll what a component does: NumberField reads numbers
const HAND_ROLLED = [[/de-CH parser|own parser(?! )|inputMode="decimal"` (?:and|read)/i, 'NumberField']];
for (const [where, text] of [['content/agents-core.md', coreRules], ...pages.flatMap((p) => rulesOf(p.body).map((r) => [`${rel(p.file)} rule ${r.id}`, r.text]))]) {
  for (const [re, component] of HAND_ROLLED) if (props[component] && re.test(text) && !text.includes(component)) problems.push(`${where}: asks for a hand-written parser; ${component} does it`);
}
for (const [slug, pg] of Object.entries(playground.pages ?? {})) {
  const page = bySlug.get(slug);
  if (!page) { problems.push(`content/playground.yaml: no page ${slug}`); continue; }
  if (!(page.data.components ?? []).includes(pg.component)) { problems.push(`content/playground.yaml: ${pg.component} is not on ${slug}`); continue; }
  const names = new Set(props[pg.component]?.props.map((x) => x.name));
  // Native attributes (placeholder on a Field) may start a playground too; hidden and state props are own props
  const native = props[pg.component]?.native.length > 0;
  for (const k of Object.keys(pg.props ?? {})) if (!names.has(k) && !native) problems.push(`content/playground.yaml: ${pg.component} has no prop ${k}`);
  for (const k of [...(pg.hide ?? []), ...(pg.state ? [pg.state] : [])]) if (!names.has(k)) problems.push(`content/playground.yaml: ${pg.component} has no prop ${k}`);
}
const tokenByName = new Map(tokens.index.map((t) => [t.name, t]));
/** A page's anatomy: the example to mark, its parts with their tokens, the component tokens. */
function anatomyOf(slug) {
  const a = anatomyList[slug];
  if (!a) return null;
  // Long values (a spring's linear(), a shadow list) end at a comma or space, never inside a number
  const cut = (v) => { if (!v || v.length <= 64) return v ?? null; const at = Math.max(v.lastIndexOf(',', 60), v.lastIndexOf(' ', 60)); return `${v.slice(0, at > 20 ? at : 60).replace(/[,\s]+$/, '')} …`; };
  const val = (name) => { const t = tokenByName.get(name); return t ? { light: cut(t.light), dark: cut(t.dark) } : { light: null, dark: null }; };
  const parts = (a.parts ?? []).map((p, i) => ({ n: i + 1, name: p.name, class: p.class, text: !!p.text, what: p.what ?? '', tokens: tokensOfClass(cssRules, p.class).filter((x) => !p.props || p.props.includes(x.prop)).map((x) => ({ ...x, ...val(x.token) })) }));
  const own = tokens.index.filter((t) => (a.tokens ?? []).some((pre) => t.name.startsWith(pre))).map((t) => ({ token: t.name, description: t.description ?? '', light: cut(t.light), dark: cut(t.dark) }));
  return { example: a.example, parts, tokens: own };
}
for (const [slug, a] of Object.entries(anatomyList)) {
  const page = bySlug.get(slug);
  if (!page) { problems.push(`content/anatomy.yaml: no page ${slug}`); continue; }
  if (!examples[a.example] || !examplesOf(page.body).includes(a.example)) problems.push(`content/anatomy.yaml: ${slug}: example ${a.example} is not on the page`);
  for (const p of a.parts ?? []) if (p.class !== 'ds-i' && !tokensOfClass(cssRules, p.class).length && !cssRules.some((r) => r.selectors.some((s) => s.includes(`.${p.class}`)))) problems.push(`content/anatomy.yaml: ${slug}: no rule for .${p.class} in components.css`);
  for (const pre of a.tokens ?? []) if (!tokens.index.some((t) => t.name.startsWith(pre))) problems.push(`content/anatomy.yaml: ${slug}: no token starts with ${pre}`);
}
// What the examples show, rendered: a don't must look different from its do (a closed sheet shows
// nothing, so it does not count unless the example stands open: `layout: open`), and
// every anatomy part must be in its example
{
  const pairList = pages.flatMap((p) => pairHalves(p.body).map((x) => ({ file: rel(p.file), ...x }))).filter((x) => examples[x.do] && examples[x.dont]);
  const anatomyIds = Object.values(anatomyList).map((a) => a.example).filter((id) => examples[id]);
  const html = await renderExamples(site, [...new Set([...pairList.flatMap((x) => [x.do, x.dont]), ...anatomyIds])]);
  const shown = (id) => (examples[id].layout === 'open' ? html[id] : visibleHtml(html[id]));
  for (const [id, h] of Object.entries(html)) if (h instanceof Error) problems.push(`content/examples/${id}.tsx: does not render on the server: ${h.message.split('\n')[0]}`);
  for (const x of pairList) {
    if (html[x.do] instanceof Error || html[x.dont] instanceof Error) continue;
    if (shown(x.do) === shown(x.dont)) problems.push(`${x.file}: do ${x.do} and don't ${x.dont} look the same (the same HTML on the stage); show what goes wrong`);
  }
  for (const [slug, a] of Object.entries(anatomyList)) {
    const h = html[a.example];
    if (typeof h !== 'string') continue;
    const classes = classesOf(h);
    for (const p of a.parts ?? []) if (!classes.has(p.class)) problems.push(`content/anatomy.yaml: ${slug}: part .${p.class} is not in example ${a.example}`);
  }
}
// An example that reads the clock while rendering makes the prerendered HTML change daily and
// differ from the browser's first render (a hydration mismatch): the date goes in an effect
for (const [id, e] of Object.entries(examples)) {
  const src = readFileSync(join(content, e.file), 'utf8');
  if (/new Date\(\)|Date\.now\(\)/.test(src) && !/useEffect\(/.test(src)) problems.push(`content/examples/${id}.tsx: reads today's date while rendering; set it in useEffect (render a fixed date on the server)`);
}
const STATUSES = ['stable', 'beta', 'deprecated'];
for (const [c, v] of Object.entries(statusList)) {
  if (!documented.has(c)) problems.push(`content/component-status.yaml: ${c} is not a documented component`);
  if (!/^v\d+\.\d+\.\d+$/.test(v?.since ?? '')) problems.push(`content/component-status.yaml: ${c} needs since: vX.Y.Z`);
  if (v?.status && !STATUSES.includes(v.status)) problems.push(`content/component-status.yaml: ${c} status "${v.status}" is not one of ${STATUSES.join(', ')}`);
  if (v?.status === 'deprecated' && !props[v.replacement]) problems.push(`content/component-status.yaml: deprecated ${c} needs replacement: <component>`);
}
const undocumented = Object.keys(props).filter((c) => !documented.has(c));
for (const c of documented.keys()) if (!Array.isArray(keywords[c]) || !keywords[c].length) problems.push(`content/component-keywords.yaml: no German search terms for ${c}`);
for (const c of Object.keys(keywords)) if (!documented.has(c)) problems.push(`content/component-keywords.yaml: ${c} is not a documented component`);
const keywordsOf = (c) => (keywords[c] ?? []).map(String);
if (undocumented.length) problems.push(`components without a page: ${undocumented.join(', ')}`);

// ---------------------------------------------------------------- status per component
/** { status, since, changed, replacement } of a component. */
function statusOf(c) {
  const v = statusList[c] ?? {};
  const since = v.since ?? firstNamed(releases, c) ?? latestRelease;
  const changed = lastChanged(releases, c);
  return { status: v.status ?? 'stable', since, changed: changed && compareVersions(changed, since) > 0 ? changed : since, replacement: v.replacement ?? null };
}
const recent = new Set(releases.slice(0, 2).map((r) => r.version));
/** A page's status: its first component's status and release, the newest change of all of them. */
function pageStatus(p) {
  const comps = p.data.components ?? [];
  if (p.section !== 'components' || !comps.length) return null;
  const all = comps.map(statusOf);
  const changed = all.map((s) => s.changed).sort(compareVersions).at(-1);
  const a11y = p.data.a11y ?? null;
  return { ...all[0], changed, new: recent.has(all[0].since), a11y: a11y ? { reviewed: String(a11y.reviewed ?? ''), scope: a11y.scope ?? '' } : null };
}
const STATUS_TEXT = { stable: 'Stable', beta: 'Beta', deprecated: 'Deprecated' };

// ---------------------------------------------------------------- highlighting and Markdown
const theme = createCssVariablesTheme({ name: 'ds', variablePrefix: '--shiki-', fontStyle: true });
const highlighter = await createHighlighter({ themes: [theme], langs: ['tsx', 'ts', 'css', 'bash', 'json', 'html', 'md', 'go'] });
const highlight = (code, lang) => {
  const l = ['tsx', 'ts', 'css', 'bash', 'json', 'html', 'md', 'go'].includes(lang) ? lang : (lang === 'sh' || lang === 'shell' ? 'bash' : lang === 'jsx' || lang === 'js' || lang === 'mjs' ? 'tsx' : 'md');
  return highlighter.codeToHtml(code.replace(/\n$/, ''), { lang: l, theme: 'ds' });
};

const decode = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const slugify = (s) => decode(s.toLowerCase().replace(/<[^>]+>/g, '')).replace(/[`'’"]/g, '').replace(/[^a-z0-9äöü]+/g, '-').replace(/^-|-$/g, '');

const COPY_SVG = '<svg class="ds-i" viewBox="0 0 24 24" focusable="false" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';
function renderMarkdown(md) {
  const toc = [];
  const marked = new Marked({
    gfm: true,
    renderer: {
      // Inline code never breaks inside a name, not at its hyphens either (codeBreak.ts)
      codespan({ text }) { return `<code>${codePieces(text)}</code>`; },
      // Code wraps at its spaces only (codeBreaks), a wrapped line hangs under its own indent
      // Every block gets a copy button (DocPage's Html copies the block's text)
      code({ text, lang }) {
        const block = `<div class="docs-code">${codeBreaks(highlight(text, lang ?? '')).replace('<pre', '<pre tabindex="0"')}</div>`;
        return `<div class="docs-codeblock${shortCode(text) ? ' docs-codeblock--short' : ''}">${block}<button type="button" class="ds-iconbtn ds-iconbtn--sm docs-copy" data-copy="" aria-label="Copy code" title="Copy code">${COPY_SVG}</button></div>`;
      },
      heading({ tokens: t, depth }) {
        const html = this.parser.parseInline(t);
        const id = slugify(html);
        if (depth === 2) toc.push({ id, title: decode(html.replace(/<[^>]+>/g, '')) });
        return `<h${depth} id="${id}"><a class="docs-anchor" href="#${id}" aria-hidden="true" tabindex="-1">#</a>${html}</h${depth}>`;
      },
      table(token) {
        const out = this.constructor.prototype.table.call(this, token);
        // A keyboard table: the keys as keycaps, their column as wide as the longest key
        const keys = /^key$/i.test(token.header?.[0]?.text ?? '');
        const html = keys ? out.replace(/<tr>\s*<td>([^<]*)<\/td>/g, (_, k) => `<tr><td>${k.split(/,\s*/).map((x) => `<kbd>${x}</kbd>`).join(' ')}</td>`) : out;
        // Up to four columns stack on a phone: each row a card, every cell after the first under its column's name
        const heads = (token.header ?? []).map((h) => h.text.replace(/[`*_]/g, '').replace(/"/g, '&quot;'));
        const stack = heads.length <= 4;
        const labelled = stack ? html.replace(/<tbody>([\s\S]*)<\/tbody>/, (_, body) => `<tbody>${body.replace(/<tr>([\s\S]*?)<\/tr>/g, (__, row) => { let i = 0; return `<tr>${row.replace(/<td(\s[^>]*)?>/g, (___, attrs = '') => `<td${attrs} data-label="${heads[i++] ?? ''}">`)}</tr>`; })}</tbody>`) : html;
        const cls = ['docs-table', keys && 'docs-table--keys', stack && 'docs-table--stack'].filter(Boolean).join(' ');
        return `<div class="docs-table-wrap edge-fade" data-ds-scroll-x tabindex="0" role="group" aria-label="Table, scrolls sideways">${labelled.replace('<table>', `<table class="${cls}">`)}</div>`;
      },
    },
  });
  let html = marked.parse(md);
  html = html.replace(/<li>(MUST|SHOULD|NEVER) <code>((?:<span class="docs-nw">[a-z0-9.-]+<\/span>(?:<wbr>)?)+)<\/code> ([\s\S]*?)<\/li>/g,
    (_, level, rawId, text) => { const id = rawId.replace(/<[^>]+>/g, ''); return `<li class="docs-rule" id="rule-${id}" data-level="${level.toLowerCase()}"><span class="docs-rule__level">${level}</span><span class="docs-rule__text">${text}</span><code class="docs-rule__id">${codeParts(id).map((p) => `<span class="docs-nw">${p}</span>`).join('<wbr>')}</code></li>`; });
  html = html.replace(/<ul>\s*(<li class="docs-rule")/g, '<ul class="docs-rules">$1');
  // Two chips joined by a slash (`--ds-badge-bg`/`--ds-badge-ink`) may wrap after the slash, else the pair is one unbreakable run
  html = html.replace(/<\/code>\/<code>/g, '</code>/<wbr><code>');
  // Running text keeps a number with its unit, "1440 × 900" and "de-CH" together (code untouched)
  html = html.split(/(<code[\s\S]*?<\/code>|<pre[\s\S]*?<\/pre>|<[^>]+>)/).map((part, i) => (i % 2 ? part : part
    .replace(/\bde-CH\b/g, 'de\u2011CH')
    .replace(/(\d)-(?=\d)/g, '$1\u2011')
    .replace(/(&quot;|")\(/g, '$1\u2060(')
    .replace(/(?<![\w-])--[a-z][\w-]+/g, '<span class="docs-nw">$&</span>')
    .replace(/(\d) (px|%|ms|s|pt|em|ch|CHF|KB|MB)(?![\w-])/g, '$1\u00a0$2')
    .replace(/(\d) × (\d)/g, '$1\u00a0×\u00a0$2'))).join('');
  return { html, toc };
}

// Links between pages are written as slugs (`components/sheet`, `foundations/colour#roles`) or
// relative (`../sheet/`). The site gets base paths, the Markdown twins absolute .md URLs.
function linkTarget(href, from) {
  if (/^([a-z]+:|#|\/\/)/i.test(href)) return null;
  const [path, hash] = href.split('#');
  const candidates = [path.replace(/^\/|\/$/g, '').replace(/\.md$/, '')];
  try { candidates.push(new URL(path, `https://x/${from}/`).pathname.replace(/^\/|\/$/g, '').replace(/\.md$/, '')); } catch { /* not a path */ }
  const slug = candidates.find((c) => bySlug.has(c));
  if (slug == null) { problems.push(`${from}: link ${href} points to no page`); return null; }
  return { slug, hash: hash ? `#${hash}` : '' };
}
const siteLinks = (html, from) => html.replace(/href="([^"]+)"/g, (m, href) => {
  const t = linkTarget(href, from);
  return t ? `href="%BASE%${t.slug}/${t.hash}"` : m;
});
const mdLinks = (md, from) => md.replace(/\]\(([^)\s]+)\)/g, (m, href) => {
  const t = linkTarget(href, from);
  return t ? `](${SITE_URL}/${t.slug}.md${t.hash})` : m;
});

/** The page body as HTML with placeholders for examples, widgets and do/don't pairs. */
function pageHtml(body, from) {
  const pairs = [];
  let md = body;
  // Pairs: a do block and the dont block after it make one pair
  md = md.replace(/^::: (do|dont) ?([\w/-]*)\n([\s\S]*?)\n:::$/gm, (_, kind, example, text) => `<!--pair ${kind} ${example || '-'} ${Buffer.from(text.trim()).toString('base64')}-->`);
  md = md.replace(/(<!--pair do [^>]*-->)\s*(<!--pair dont [^>]*-->)?/g, (_, a, b) => {
    const parse = (s) => { if (!s) return null; const [, kind, ex, b64] = /<!--pair (\w+) (\S+) (\S+)-->/.exec(s); const text = Buffer.from(b64, 'base64').toString(); return { kind, example: ex === '-' ? null : ex, html: new Marked().parse(text) }; };
    pairs.push({ do: parse(a), dont: parse(b) });
    return `\n<div data-pair="${pairs.length - 1}"></div>\n`;
  });
  md = md.replace(/<!--pair dont (\S+) (\S+)-->/g, (_, ex, b64) => {
    pairs.push({ do: null, dont: { kind: 'dont', example: ex === '-' ? null : ex, html: new Marked().parse(Buffer.from(b64, 'base64').toString()) } });
    return `\n<div data-pair="${pairs.length - 1}"></div>\n`;
  });
  md = md.replace(/^<!-- example: ([\w/-]+) -->$/gm, '\n<div data-example="$1"></div>\n');
  md = md.replace(/<!-- screen: ([\w/-]+) -->/g, '\n<div data-screen="$1"></div>\n');
  md = md.replace(/<!-- widget: ([\w-]+)(?: ([^>]*?))? -->/g, (_, id, arg) => `\n<div data-widget="${id}"${arg ? ` data-arg="${arg}"` : ''}></div>\n`);
  const { html, toc } = renderMarkdown(md);
  for (const pair of pairs) for (const half of [pair.do, pair.dont]) if (half) half.html = siteLinks(half.html, from);
  return { html: siteLinks(html, from), toc, pairs };
}

// ---------------------------------------------------------------- Markdown twins (agents)
const nativeTag = { Button: '<button>', Anchor: '<a>', Input: '<input>', TextArea: '<textarea>', Textarea: '<textarea>', Select: '<select>', HTML: 'HTML element', Img: '<img>' };
export function nativeText(native) {
  const specific = native.filter((n) => n !== 'HTMLAttributes');
  const list = (specific.length ? specific : native).map((n) => nativeTag[n] ?? n);
  return list.length ? `native ${list.join(', ')} attributes` : '';
}
const mdEscape = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');

function propsMarkdown(names) {
  const out = [];
  for (const n of names) {
    const c = props[n];
    out.push(`### ${n}`, '');
    if (c.description) out.push(c.description, '');
    if (keywordsOf(n).length) out.push(`German search terms: ${keywordsOf(n).join(', ')}.`, '');
    if (!c.props.length) out.push('No props of its own.', '');
    else {
      out.push('| Prop | Type | Default | Description |', '|---|---|---|---|');
      for (const p of c.props) out.push(`| \`${p.name}\`${p.required ? ' (required)' : ''}${p.deprecated ? ' (deprecated)' : ''} | \`${mdEscape(p.type)}\` | ${p.default ? `\`${mdEscape(p.default)}\`` : ''} | ${mdEscape(p.description)} |`);
      out.push('');
    }
    const nat = nativeText(c.native);
    if (nat) out.push(`Also takes the ${nat}.`, '');
  }
  return out.join('\n');
}

function importLine(names) {
  const byFile = new Map(componentFiles.map((f) => [f, []]));
  for (const n of names) byFile.get(props[n]?.source.split('/').pop() ?? 'Design.tsx').push(n);
  return [...byFile].filter(([, list]) => list.length).map(([f, list]) => `import { ${list.join(', ')} } from './foundation/${f.replace('.tsx', '.js')}';`).join('\n');
}

/** A release note cut to its first sentence, without the per-app steps folded into it. */
function gist(text, lead = false) {
  // The first whole sentence, without review ticket numbers or notes on who found it; none when the
  // sentence only introduces a list (ends on a colon; allowed as the `lead` of items shown under it)
  // or is too long to stand as a short note
  const clean = text.replace(/\(F\d+, /g, '(').replace(/\s*\((?:F\d+(?:, F\d+)*|owner[^)]*|[^)]*find[^)]*)\)/gi, '');
  const head = clean.split(/ - (?=\S)/)[0];
  const m = /^(.+?[.!?])(?=\s+[A-Z`(]|$)/.exec(head);
  const out = (m ? m[1] : head).trim();
  if (/[;,]$/.test(out) || (!lead && /:$/.test(out)) || out.length > 240) return null;
  if ((out.match(/`/g) ?? []).length % 2) return null;
  return out;
}

/** Whether a note is about one of the components: the first name in backticks is one of them (or
 *  its module, `sheet` for `Sheet`), or the note starts with one ("Sheets: …"). Notes on the docs or
 *  the lint rules name components only as examples. */
function aboutComponent(text, comps) {
  if (/^(?:Docs|ESLint)\b/.test(text)) return false;
  const code = /`([^`]+)`/.exec(text)?.[1] ?? '';
  const first = /^<?([A-Za-z][\w-]*)/.exec(code)?.[1]?.toLowerCase();
  return comps.some((c) => first === c.toLowerCase() || new RegExp(`^${c}s?\\b`).test(text));
}

/** The last three releases that changed a component of the page, each with at most four notes in
 *  short (first sentences), items under a note nested. Only notes whose subject is one of the page's
 *  components (an item counts on its own when its note is about something else); per-app notes such
 *  as "chat: …" stay in the changelog. */
function pageChanges(p) {
  const comps = p.data.components ?? [];
  if (p.section !== 'components' || !comps.length) return [];
  const names = (t) => comps.some((c) => new RegExp(`\\b${c}\\b`).test(t));
  const pick = (b, out) => {
    if (/^[a-z][\w-]*: /.test(b.text)) return;
    if (!aboutComponent(b.text, comps)) { for (const c of b.children) pick(c, out); return; }
    const children = b.children.map((c) => gist(c.text)).filter((t) => t && names(t)).slice(0, 3);
    const text = gist(b.text, children.length > 0);
    if (text && (names(text) || children.length)) out.push({ text, children });
  };
  return changesOf(releases, comps).map((r) => {
    const items = [];
    for (const b of r.notes) pick(b, items);
    return { version: r.version, items: items.slice(0, 4) };
  }).filter((r) => r.items.length).slice(0, 3);
}

function pageMarkdown(p) {
  const ex = (id) => examples[id];
  let md = mdLinks(p.body, p.slug);
  md = md.replace(/^::: (do|dont) ?([\w/-]*)\n([\s\S]*?)\n:::$/gm, (_, kind, example, text) => {
    const head = `**${kind === 'do' ? 'Do' : "Don't"}:** ${text.trim()}`;
    return example && ex(example) ? `${head}\n\n\`\`\`tsx\n${ex(example).code}\`\`\`` : head;
  });
  md = md.replace(/^<!-- example: ([\w/-]+) -->$/gm, (_, id) => {
    const e = ex(id);
    if (!e) return '';
    return `**Example: ${e.title}.**${e.description ? ` ${e.description}` : ''}\n\n\`\`\`tsx\n${e.code}\`\`\``;
  });
  md = md.replace(/<!-- screen: ([\w/-]+) -->/g, (_, id) => {
    const e = ex(id);
    if (!e) return '';
    return `**Screen: ${e.title}.**${e.description ? ` ${e.description}` : ''} Live at phone width: ${SITE_URL}/frame/?ex=${id}\n\n\`\`\`tsx\n${e.code}\`\`\``;
  });
  md = md.replace(/<!-- widget: ([\w-]+)(?: ([^>]*?))? -->/g, (_, id, arg) => widgetMarkdown(id, arg ?? null, { tokens, icons, props, visuals }));
  const head = [`# ${p.data.title}`, '', `> ${p.data.summary}`, ''];
  head.push(`Source: ${SITE_URL}/${p.slug}/`, '');
  const st = pageStatus(p);
  if (st) head.push(`Status: ${STATUS_TEXT[st.status]}${st.replacement ? ` (use ${st.replacement})` : ''} · since ${st.since} · last changed ${st.changed} · accessibility: axe-core on every build${st.a11y ? `, manual review ${st.a11y.reviewed}` : ', no manual screen reader review yet'}.`, '');
  if (p.section === 'components' && p.data.components?.length) {
    head.push('```tsx', importLine(p.data.components), '```', '');
  }
  const tail = [];
  const anat = anatomyOf(p.slug);
  if (anat) {
    tail.push('', '## Anatomy and tokens', '', `Marked on the example ${examples[anat.example]?.title ?? anat.example}. Values light / dark.`, '', '| # | Part | Element | Tokens it reads |', '|---|---|---|---|');
    for (const part of anat.parts) tail.push(`| ${part.n} | ${part.name}: ${mdEscape(part.what)} | \`.${part.class}\` | ${part.tokens.map((t) => `\`${t.prop}\`: \`${t.token}\``).join(', ') || '–'} |`);
    if (anat.tokens.length) tail.push('', 'Component tokens:', '', ...anat.tokens.map((t) => `- \`${t.token}\`${t.light ? ` = \`${mdEscape(t.light)}\`${t.dark && t.dark !== t.light ? ` / \`${mdEscape(t.dark)}\`` : ''}` : ''}${t.description ? `: ${t.description}` : ''}`));
    tail.push('');
  }
  if (p.section === 'components' && p.data.components?.length) tail.push('', '## Props', '', propsMarkdown(p.data.components));
  const changes = pageChanges(p);
  if (changes.length) tail.push('', '## Changes', '', ...changes.flatMap((r) => r.items.flatMap((it) => [`- ${r.version}: ${it.text}`, ...it.children.map((c) => `  - ${c}`)])), '', `All releases: ${SITE_URL}/getting-started/changelog.md`, '');
  if (p.data.related?.length) tail.push('', '## Related', '', ...p.data.related.map((r) => `- [${bySlug.get(r)?.data.title ?? r}](${SITE_URL}/${r}.md)`), '');
  return `${head.join("\n")}\n${md.trim()}\n${tail.join('\n')}`.replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
}

// ---------------------------------------------------------------- site data
const sectionOrder = new Map(SECTIONS.map((s, i) => [s.id, i]));
const groupOrder = new Map(COMPONENT_GROUPS.map((g, i) => [g, i]));
const ordered = [...pages].sort((a, b) =>
  (sectionOrder.get(a.section) ?? 99) - (sectionOrder.get(b.section) ?? 99)
  || (a.section === 'components' ? (groupOrder.get(a.data.group) ?? 99) - (groupOrder.get(b.data.group) ?? 99) : 0)
  || (a.data.order ?? 50) - (b.data.order ?? 50)
  || a.data.title.localeCompare(b.data.title));

const noteHtml = (t) => new Marked().parseInline(t).replace(/<code>([^<]*)<\/code>/g, (_, c) => `<code>${codePieces(decode(c))}</code>`);
const sitePages = ordered.map((p) => {
  const { html, toc, pairs } = pageHtml(p.body, p.slug);
  const comps = p.data.components ?? [];
  if (anatomyList[p.slug]) toc.push({ id: 'anatomy', title: 'Anatomy and tokens' });
  if (comps.length) toc.push({ id: 'props', title: 'Props' });
  const changes = pageChanges(p);
  if (changes.length) toc.push({ id: 'changes', title: 'Changes' });
  return {
    slug: p.slug, section: p.section, title: p.data.title, summary: p.data.summary, blurb: p.data.blurb, group: p.data.group ?? null,
    components: comps, classes: p.data.classes ?? [], related: (p.data.related ?? []).map((r) => ({ slug: r, title: bySlug.get(r)?.data.title ?? r })),
    importCode: comps.length ? importLine(comps) : null, importHtml: comps.length ? codeBreaks(highlight(importLine(comps), 'tsx')) : null,
    html, toc, pairs, rules: rulesOf(p.body), status: pageStatus(p), aliases: p.data.aliases ?? [],
    source: rel(p.file),
    anatomy: anatomyOf(p.slug),
    playground: playground.pages?.[p.slug] ? { ...playground.pages[p.slug], types: playground.types ?? {} } : null,
    changes: changes.map((r) => ({ version: r.version, items: r.items.map((it) => ({ html: noteHtml(it.text), children: it.children.map(noteHtml) })) })),
    // The first is the page's preview in the overviews: front matter `thumb` picks another than the first
    examples: [...new Set([...(p.data.thumb ? [p.data.thumb] : []), ...examplesOf(p.body), ...screensOf(p.body), ...pairsOf(p.body).map((x) => x.example).filter(Boolean)])],
  };
});

const nav = SECTIONS.map((s) => ({
  id: s.id, title: s.title,
  pages: sitePages.filter((p) => p.section === s.id).map((p) => ({ slug: p.slug, title: p.title, group: p.group, badge: p.status ? (p.status.status !== 'stable' ? STATUS_TEXT[p.status.status] : p.status.new ? 'New' : null) : null })),
}));

const exampleData = Object.fromEntries(Object.values(examples).map((e) => [e.id, { ...e, html: codeBreaks(highlight(e.code, 'tsx')) }]));
const propsData = Object.fromEntries(Object.entries(props).map(([k, v]) => [k, { ...v, nativeText: nativeText(v.native) }]));

const search = [
  ...sitePages.map((p) => ({ id: `page:${p.slug}`, kind: 'page', label: p.title, detail: p.section === 'components' ? `Component · ${p.group}` : SECTIONS.find((s) => s.id === p.section)?.title, href: `${p.slug}/`, aliases: [...p.components, ...p.aliases] })),
  ...sitePages.flatMap((p) => p.toc.filter((t) => t.id !== 'props').map((t) => ({ id: `head:${p.slug}#${t.id}`, kind: 'heading', label: t.title, detail: p.title, href: `${p.slug}/#${t.id}` }))),
  ...Object.keys(props).map((c) => ({ id: `comp:${c}`, kind: 'component', label: c, detail: `Component · ${bySlug.get(documented.get(c))?.data.title ?? ''}`, href: `${documented.get(c)}/#${c.toLowerCase()}`, aliases: keywordsOf(c) })).filter((x) => documented.has(x.label)),
  ...tokens.index.filter((t) => t.level >= 2 || t.level === 0).map((t) => ({ id: `token:${t.name}`, kind: 'token', label: t.name, detail: `Token · ${t.type ?? 'value'}`, href: `foundations/tokens/?q=${encodeURIComponent(t.name)}` })),
  ...icons.map((i) => ({ id: `icon:${i.name}`, kind: 'icon', label: i.name, detail: 'Icon', href: `foundations/icons/?q=${i.name}`, aliases: i.keywords })),
];

// ---------------------------------------------------------------- agent data
const components = Object.keys(props).filter((c) => documented.has(c)).map((c) => {
  const page = bySlug.get(documented.get(c));
  return {
    name: c, page: page.slug, url: `${SITE_URL}/${page.slug}/`, markdown: `${SITE_URL}/${page.slug}.md`, group: page.data.group,
    summary: props[c].description || page.data.summary, keywords: keywordsOf(c),
    ...(({ status, since, changed, replacement }) => ({ status, since, changed, ...(replacement ? { replacement } : {}) }))(statusOf(c)),
    import: importLine([c]), source: props[c].source,
    props: props[c].props, native: nativeText(props[c].native) || null,
    rules: rulesOf(page.body).map((r) => r.id),
    examples: examplesOf(page.body).filter((e) => examples[e]?.code.includes(`<${c}`)),
  };
});
const rules = pages.flatMap((p) => rulesOf(p.body).map((r) => ({ ...r, page: p.slug, url: `${SITE_URL}/${p.slug}/#rule-${r.id}` })));
const lintRules = [];
for (const [tool, file] of [['eslint', 'eslint-design.mjs'], ['stylelint', 'stylelint-design.mjs']]) {
  const mod = await import(join(design, file));
  for (const [id, r] of Object.entries(mod.RULES)) lintRules.push({ id: `design/${id}`, tool, level: r.level, message: r.message, fix: r.fix, rules: r.rules ?? [] });
}

// Internal working references (review findings "F149", work packages) stay in the sources: they
// mean nothing outside and cost an agent tokens.
const scrub = (text) => text
  .replace(/ ?\((?:owner \d{4}-\d\d-\d\d, )?F\d{3}(?:, F\d{3})*\)/g, '')
  .replace(/ ?\(Paket [A-Z](?:, \d{4}-\d\d)?\)/g, '')
  .replace(/\(F\d{3}(?:, F\d{3})*[,;:] /g, '(')
  .replace(/,? F\d{3}(?=[);,])/g, '')
  .replace(/; F\d{3}\b/g, '');
const committed = new Map();
const put = (path, data) => committed.set(path, scrub(typeof data === 'string' ? data : `${JSON.stringify(data, null, 2)}\n`));
const dd = 'designdocs/data';
put(`${dd}/components.json`, { $comment: `Generated by site/scripts/gen.mjs from ${componentFiles.join(', ')} and site/content.`, components });
put(`${dd}/components-index.json`, { $comment: 'One line per component (name, group, summary, German keywords, import, page): find the component here, then read its .md or components.json entry.', components: components.map((c) => ({ name: c.name, group: c.group, summary: c.summary, keywords: c.keywords, import: c.import, url: c.url, markdown: c.markdown })) });
put(`${dd}/synonyms.json`, { $comment: 'Everyday words (English, German) and what they mean in the kit, the first weighing most; used by the site search and the MCP server (site/content/synonyms.yaml).', synonyms: synonyms.map((e) => ({ words: e.words.map(String), means: e.means.map(String), ...(e.note ? { note: String(e.note) } : {}) })) });
put(`${dd}/tokens.json`, { $schema: 'https://www.designtokens.org/schemas/2025.10/format.json', ...dtcg.tree });
for (const [ctx, set] of Object.entries(dtcg.sets)) put(`${dd}/modes/${ctx}.json`, set);
put(`${dd}/resolver.json`, dtcg.resolver);
put(`${dd}/tokens-index.json`, { $comment: 'Every token with resolved values (light, dark, per lab brand, per preset) and WCAG contrast of colours against the page and the box.', situations: tokens.situations, presets: tokens.presets, media: tokens.media, tokens: tokens.index });
put(`${dd}/icons.json`, { $comment: 'Valid icon names of Icon/IconLike (design-icons.ts, Lucide ISC); keywords in English and German.', icons: icons.map(({ svg, ...rest }) => ({ ...rest, svg })) });
put(`${dd}/rules.json`, { $comment: 'Usage rules (MUST, SHOULD, NEVER) of the content pages and the lint rules that check them.', rules, lint: lintRules });
for (const p of pages) put(`${dd}/pages/${p.slug}.md`, pageMarkdown(p));
for (const sk of skills) put(`${dd}/skills/${sk.name}/SKILL.md`, sk.text);
put(`${dd}/llms.txt`, llmsTxt({ SITE_URL, pages: ordered, sections: SECTIONS, components, skills: skills.map((sk) => ({ name: sk.name, description: sk.data.description })) }));
put('frontendregistry/sources/design/AGENTS.design.md', agentsSnippet({ SITE_URL, pages: ordered, coreRules, icons, fileOf: (n) => props[n]?.source.split('/').pop() ?? 'Design.tsx' }));

// A prop without a description is a gap in every agent's answer: a problem like any other
{
  const bare = components.flatMap((c) => c.props.filter((p) => !p.description).map((p) => `${c.name}.${p.name}`));
  if (bare.length) problems.push(`${bare.length} of ${components.reduce((n, c) => n + c.props.length, 0)} props have no description (a /** comment */ on the prop in the module), e.g.\n  ${bare.slice(0, 20).join(', ')}${bare.length > 20 ? ' …' : ''}`);
}

if (problems.length) {
  console.error(`gen: ${problems.length} problem(s) in the content:\n  ${problems.join('\n  ')}`);
  if (check || process.env.GEN_STRICT) process.exit(1);
}

if (check) {
  const stale = [];
  for (const [path, data] of committed) {
    const abs = join(repo, path);
    if (!existsSync(abs) || readFileSync(abs, 'utf8') !== data) stale.push(path);
  }
  // Files in designdocs/data that the generator no longer writes
  const walk = (d, out = []) => { if (!existsSync(d)) return out; for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p, out); else out.push(p); } return out; };
  for (const f of walk(join(repo, dd))) if (!committed.has(rel(f))) stale.push(`${rel(f)} (no longer generated)`);
  if (stale.length) {
    console.error(`gen --check: generated output is stale; run \`pnpm gen\` in site/ and commit:\n  ${stale.join('\n  ')}`);
    process.exit(1);
  }
  console.log(`gen --check: ${committed.size} generated files up to date`);
} else {
  rmSync(join(repo, dd), { recursive: true, force: true });
  for (const [path, data] of committed) {
    const abs = join(repo, path);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, data);
  }
}

// Site data (always written: the site's build reads it)
const gen = join(site, 'src', 'generated');
const writeJson = (name, data) => writeFileSync(join(gen, name), scrub(JSON.stringify(data)));
// A release's date beside its heading on the site (the tag's date; git at build time only, like the
// version below: the committed data stays free of it). An untagged release shows none.
const tagDates = new Map();
try {
  const out = execFileSync('git', ['for-each-ref', '--format=%(refname:short) %(creatordate:short)', 'refs/tags/v*'], { cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  for (const line of out.split('\n')) { const [tag, date] = line.split(' '); if (tag && date) tagDates.set(tag, date); }
} catch { /* no git: no dates */ }
const dated = (html) => html.replace(/(<h2 id="v[\d-]+">.*?>#<\/a>)(v\d+\.\d+\.\d+)<\/h2>/g, (m, head, v) => (tagDates.has(v) ? `${head}${v} <time class="docs-release-date" datetime="${tagDates.get(v)}">${tagDates.get(v)}</time></h2>` : m));
rmSync(gen, { recursive: true, force: true });
mkdirSync(join(gen, 'pages'), { recursive: true });
for (const p of sitePages) {
  const ex = Object.fromEntries(p.examples.filter((id) => exampleData[id]).map((id) => [id, exampleData[id]]));
  const pp = Object.fromEntries(p.components.map((c) => [c, propsData[c]]));
  const widgets = [...new Set([...p.html.matchAll(/data-widget="([\w-]+)"/g)].map((m) => m[1]))];
  const i = sitePages.indexOf(p);
  const neighbours = { prev: sitePages[i - 1] ? { slug: sitePages[i - 1].slug, title: sitePages[i - 1].title } : null, next: sitePages[i + 1] ? { slug: sitePages[i + 1].slug, title: sitePages[i + 1].title } : null };
  writeFileSync(join(gen, 'pages', `${p.slug.replace(/\//g, '__')}.json`), scrub(JSON.stringify({ ...p, html: dated(p.html), exampleData: ex, props: pp, widgets, ...neighbours })));
}
writeJson('nav.json', { nav, sections: SECTIONS, groups: COMPONENT_GROUPS, pages: sitePages.map((p) => ({ slug: p.slug, title: p.title, summary: p.summary, blurb: p.blurb, section: p.section, group: p.group, components: p.components })) });
// The content overview's "Write this, not that": the first table of each content page whose head names
// a right and a wrong column (Write/Not, Do/Don't), its cells as inline HTML
function glanceOf(p) {
  const lines = p.body.split('\n');
  const at = lines.findIndex((l, i) => /^\|/.test(l) && /^\|[\s:|-]+\|\s*$/.test(lines[i + 1] ?? ''));
  if (at < 0) return null;
  const cells = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
  const head = cells(lines[at]);
  const good = head.findIndex((h) => /^(write|do)$/i.test(h)), bad = head.findIndex((h) => /^(not|don't)$/i.test(h));
  if (good < 0 || bad < 0) return null;
  const what = head.findIndex((_, i) => i !== good && i !== bad);
  const rows = [];
  for (let i = at + 2; i < lines.length && /^\|/.test(lines[i]); i++) {
    const c = cells(lines[i]);
    rows.push({ what: what >= 0 ? noteHtml(c[what] ?? '') : null, good: noteHtml(c[good] ?? ''), bad: noteHtml(c[bad] ?? '') });
  }
  return { slug: p.slug, title: p.title, rows };
}
writeJson('glance.json', sitePages.filter((p) => p.section === 'content').map((p) => glanceOf({ ...p, body: ordered.find((o) => o.slug === p.slug).body })).filter(Boolean));
writeJson('tokens.json', { ...tokens, brands: BRANDS, visuals });
writeJson('icons.json', byCategory(icons, join(content, 'icon-categories.yaml')));
writeJson('mcp.json', mcpData());
writeJson('search.json', { entries: search, synonyms });
// The site's version: the release it was built after and the commit (git, at build time only; the
// committed data stays free of it so gen --check does not depend on the clone)
const git = (args) => { try { return execFileSync('git', args, { cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
const commit = git(['rev-parse', 'HEAD']);
const describe = git(['describe', '--tags', '--match', 'v*']);
// A push to main builds the site before CI has tagged it: the newest heading of MIGRATING.md is that release
const newer = (tag, heading) => (tag && tag.localeCompare(heading, 'en', { numeric: true }) > 0 ? tag : heading);
const version = { release: newer(/^(v\d+\.\d+\.\d+)/.exec(describe)?.[1], latestRelease), describe: describe || latestRelease, commit, short: commit.slice(0, 7), date: git(['show', '-s', '--format=%cs', 'HEAD']) };
writeJson('meta.json', { version, latestRelease, siteUrl: SITE_URL, components: components.length, tokens: tokens.index.length, icons: icons.length, rules: rules.length, lint: lintRules.length });
console.log(`gen: ${pages.length} pages, ${Object.keys(examples).length} examples, ${components.length}/${Object.keys(props).length} components, ${tokens.index.length} tokens, ${icons.length} icons, ${rules.length} rules${problems.length ? `, ${problems.length} content problem(s)` : ''}`);
