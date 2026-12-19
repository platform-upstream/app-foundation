#!/usr/bin/env node
// Checks the built site (dist/) before it is published: every page prerendered with its title,
// every internal link and asset resolves, the agent files are there and sane.
import { createHash } from 'node:crypto';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(site, 'dist');
const base = process.env.SITE_BASE ?? '/app-foundation/';
const nav = JSON.parse(readFileSync(join(site, 'src', 'generated', 'nav.json'), 'utf8'));
const errors = [];

const walk = (d, out = []) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p, out); else out.push(p); } return out; };
const files = walk(dist);
const html = files.filter((f) => f.endsWith('.html'));

for (const p of nav.pages) {
  const file = join(dist, p.slug, 'index.html');
  if (!existsSync(file)) { errors.push(`${p.slug}: no index.html`); continue; }
  const text = readFileSync(file, 'utf8');
  if (!text.includes(`<title>${p.title.replace(/&/g, '&amp;')} · Design system</title>`)) errors.push(`${p.slug}: title missing`);
  if (!/<h1[^>]*>/.test(text)) errors.push(`${p.slug}: no h1`);
  if (!existsSync(join(dist, `${p.slug}.md`))) errors.push(`${p.slug}: no .md twin`);
}
for (const f of ['index.html', '404.html', 'llms.txt', 'llms-full.txt', 'AGENTS.md', 'components.json', 'components-index.json', 'synonyms.json', 'tokens.json', 'tokens-index.json', 'icons.json', 'rules.json', 'resolver.json', 'sitemap.xml', '.nojekyll', 'favicon.svg']) {
  if (!existsSync(join(dist, f))) errors.push(`missing ${f}`);
}

for (const file of html) {
  const text = readFileSync(file, 'utf8');
  if (text.includes('%BASE%') || text.includes('<!--app-->') || text.includes('<!--head-->')) errors.push(`${file}: unreplaced placeholder`);
  for (const [, url] of text.matchAll(/(?:href|src)="([^"#?]+)[^"]*"/g)) {
    if (!url.startsWith(base)) continue;
    const rel = decodeURIComponent(url.slice(base.length));
    const target = join(dist, rel);
    const ok = existsSync(target) && (statSync(target).isFile() || existsSync(join(target, 'index.html')));
    if (!ok) errors.push(`${file.slice(dist.length + 1)}: broken link ${url}`);
  }
}

const llms = readFileSync(join(dist, 'llms.txt'), 'utf8');
if (!llms.startsWith('# ')) errors.push('llms.txt: no title');
for (const p of nav.pages) if (!llms.includes(`/${p.slug}.md`)) errors.push(`llms.txt: no link to ${p.slug}.md`);

// Skill discovery: every entry's file exists and matches its digest
const skillIndex = join(dist, '.well-known', 'agent-skills', 'index.json');
if (!existsSync(skillIndex)) errors.push('.well-known/agent-skills/index.json missing');
else {
  for (const sk of JSON.parse(readFileSync(skillIndex, 'utf8')).skills) {
    const f = join(dist, '.well-known', 'agent-skills', sk.url);
    if (!existsSync(f)) { errors.push(`skill ${sk.name}: ${sk.url} missing`); continue; }
    if (`sha256:${createHash('sha256').update(readFileSync(f)).digest('hex')}` !== sk.digest) errors.push(`skill ${sk.name}: digest does not match`);
  }
}

const unique = [...new Set(errors)];
if (unique.length) {
  console.error(`verify-dist: ${unique.length} problem(s)\n  ${unique.slice(0, 50).join('\n  ')}`);
  process.exit(1);
}
console.log(`verify-dist: ${nav.pages.length} pages, ${html.length} HTML files, links and agent files ok`);
