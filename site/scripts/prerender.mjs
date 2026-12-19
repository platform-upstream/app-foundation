#!/usr/bin/env node
// Prerender every page into dist/ (after `vite build` and the SSR build) and add the agent files:
// one .md per page next to its folder, llms.txt, llms-full.txt, the JSON indexes, AGENTS.md,
// sitemap.xml, 404.html and .nojekyll (GitHub Pages serves files with a leading underscore).
import { readFileSync, readdirSync, writeFileSync, mkdirSync, cpSync, existsSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import YAML from 'yaml';

const here = dirname(fileURLToPath(import.meta.url));
const site = resolve(here, '..');
const repo = resolve(site, '..');
const dist = join(site, 'dist');
const data = join(repo, 'designdocs', 'data');
const base = process.env.SITE_BASE ?? '/app-foundation/';

// Inter (the stand-in for the system font where there is none, e.g. Linux) preloaded, so the
// first paint has it (font-display: optional in vite.config.ts never swaps it in later)
const inter = readdirSync(join(dist, 'assets')).find((f) => /^inter-latin-wght-normal-[\w-]+\.woff2$/.test(f));
if (!inter) throw new Error('prerender: no inter-latin-wght-normal woff2 in dist/assets');
// A brand with faces of its own (Omni: Manrope and Bricolage Grotesque): the inline brand script
// preloads their Latin files when that brand is stored
const assets = readdirSync(join(dist, 'assets'));
const latin = (face) => {
  const f = assets.find((n) => new RegExp(`^${face}-latin-(wght|opsz)-normal-[\\w-]+\\.woff2$`).test(n));
  if (!f) throw new Error(`prerender: no ${face} latin woff2 in dist/assets`);
  return `${base}assets/${f}`;
};
const brandFonts = { omni: [latin('bricolage-grotesque'), latin('manrope')] };
const template = readFileSync(join(dist, 'index.html'), 'utf8')
  .replace('<!--head-->', `<!--head-->\n    <link rel="preload" href="${base}assets/${inter}" as="font" type="font/woff2" crossorigin />`)
  .replace('{/*brand-fonts*/}', JSON.stringify(brandFonts));
if (!template.includes(JSON.stringify(brandFonts))) throw new Error('prerender: no {/*brand-fonts*/} in the brand script of index.html');
const server = await import(pathToFileURL(join(site, 'dist-ssr', 'entry-server.js')).href);
const meta = JSON.parse(readFileSync(join(site, 'src', 'generated', 'meta.json'), 'utf8'));
const slugs = server.allSlugs();
// The section overviews (components/, patterns/ …) and the previews they show
const sections = server.sectionSlugs();
const thumbs = await server.prepare();
mkdirSync(join(dist, 'thumbs'), { recursive: true });
for (const [s, map] of Object.entries(thumbs)) writeFileSync(join(dist, 'thumbs', `${s}.json`), JSON.stringify(map));

const page = ({ html, head }) => template.replace('<!--head-->', head).replace('<!--app-->', html);
let count = 0;
for (const slug of ['', ...sections, ...slugs]) {
  const out = await server.render(`${base}${slug ? `${slug}/` : ''}`);
  if (!out.found) throw new Error(`prerender: ${slug} not found`);
  const file = join(dist, slug, 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, page(out));
  count++;
}
// The example frame: an empty page the client fills with one example (src/Frame.tsx)
mkdirSync(join(dist, 'frame'), { recursive: true });
writeFileSync(join(dist, 'frame', 'index.html'), template.replace('<!--head-->', '<title>Example · Design system</title>\n    <meta name="robots" content="noindex" />').replace('<!--app-->', ''));
const missing = await server.render(`${base}404/`);
writeFileSync(join(dist, '404.html'), page(missing).replace('<head>', '<head>\n    <meta name="robots" content="noindex" />'));

// Agent files
for (const f of ['llms.txt', 'components.json', 'components-index.json', 'synonyms.json', 'tokens.json', 'tokens-index.json', 'icons.json', 'rules.json', 'resolver.json']) cpSync(join(data, f), join(dist, f));
cpSync(join(data, 'modes'), join(dist, 'modes'), { recursive: true });
// The published llms.txt says which build it describes (the committed one cannot: gen --check)
const v = meta.version;
const versionLine = `Version: ${v.release} (site built from ${v.describe}${v.short ? `, commit ${v.short}` : ''}${v.date ? ` of ${v.date}` : ''}); changes: ${meta.siteUrl}/getting-started/changelog.md`;
writeFileSync(join(dist, 'llms.txt'), readFileSync(join(data, 'llms.txt'), 'utf8').split('\n\n').toSpliced(2, 0, versionLine).join('\n\n'));
const full = [readFileSync(join(dist, 'llms.txt'), 'utf8').trim()];
for (const slug of slugs) {
  const md = readFileSync(join(data, 'pages', `${slug}.md`), 'utf8');
  writeFileSync(join(dist, `${slug}.md`), md);
  full.push(md.trim());
}
// A section overview as Markdown too: its pages with their summaries
const navData = JSON.parse(readFileSync(join(site, 'src', 'generated', 'nav.json'), 'utf8'));
for (const sec of sections) {
  const title = navData.sections.find((x) => x.id === sec)?.title ?? sec;
  const lines = [`# ${title}`, '', ...navData.pages.filter((p) => p.section === sec).map((p) => `- [${p.title}](${meta.siteUrl}/${p.slug}.md)${p.group ? ` (${p.group})` : ''}: ${p.summary}`)];
  writeFileSync(join(dist, `${sec}.md`), `${lines.join('\n')}\n`);
}
writeFileSync(join(dist, 'llms-full.txt'), `${full.join('\n\n---\n\n')}\n`);
cpSync(join(repo, 'frontendregistry', 'sources', 'design', 'AGENTS.design.md'), join(dist, 'AGENTS.md'));

// Agent skills, discoverable at /.well-known/agent-skills/index.json (Agent Skills Discovery
// v0.2.0, with a sha256 digest per file) and the older /.well-known/skills/index.json (v0.1.0)
const skillDir = join(data, 'skills');
const skillNames = existsSync(skillDir) ? readdirSync(skillDir).sort() : [];
const agentSkills = [];
const legacySkills = [];
for (const name of skillNames) {
  const text = readFileSync(join(skillDir, name, 'SKILL.md'));
  const description = String(YAML.parse(/^---\n([\s\S]*?)\n---/.exec(text.toString())?.[1] ?? '')?.description ?? '');
  for (const dir of ['agent-skills', 'skills']) {
    mkdirSync(join(dist, '.well-known', dir, name), { recursive: true });
    writeFileSync(join(dist, '.well-known', dir, name, 'SKILL.md'), text);
  }
  agentSkills.push({ name, type: 'skill-md', description, url: `${name}/SKILL.md`, digest: `sha256:${createHash('sha256').update(text).digest('hex')}` });
  legacySkills.push({ name, description, files: ['SKILL.md'] });
}
if (skillNames.length) {
  writeFileSync(join(dist, '.well-known', 'agent-skills', 'index.json'), `${JSON.stringify({ $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json', skills: agentSkills }, null, 2)}\n`);
  writeFileSync(join(dist, '.well-known', 'skills', 'index.json'), `${JSON.stringify({ skills: legacySkills }, null, 2)}\n`);
}

const urls = ['', ...sections.map((s) => `${s}/`), ...slugs.map((s) => `${s}/`)].map((p) => `  <url><loc>${meta.siteUrl}/${p}</loc></url>`);
writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${meta.siteUrl}/sitemap.xml\n`);
writeFileSync(join(dist, '.nojekyll'), '');
if (existsSync(join(site, 'dist-ssr'))) rmSync(join(site, 'dist-ssr'), { recursive: true, force: true });
console.log(`prerender: ${count} pages, 404.html, ${slugs.length} .md files, llms.txt, llms-full.txt, JSON indexes`);
