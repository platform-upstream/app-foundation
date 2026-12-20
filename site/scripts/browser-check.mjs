#!/usr/bin/env node
// The built site (dist/) in Chromium, before it is published:
//   - every page (and the 404 page) at 390 (light and dark) and 1440: no page error, no console
//     error or warning (a hydration mismatch is one), layout shift under 0.01
//   - no text under 14 px outside the module's own 12 px places (DESIGN_SMALL_TEXT_OK)
//   - axe (WCAG 2.x A/AA and best practice): every page at 390 light, a few representative pages
//     also in dark and at 1440
//   - the home page's hero has the same geometry in every brand at 390, 1024 and 1440 (title, lead,
//     buttons, phone), and so have the brand cards: a brand switch moves nothing, not even the
//     card under the pointer
//   - a device switch (Button's hero to the iPhone) in Chromium and WebKit at 390, 744 and 1440:
//     the device's top ends in view, under the sticky header
// Without a Chromium for Playwright it says so and passes, unless SITE_BROWSER=required (the Pages
// workflow sets it). `node scripts/browser-check.mjs [slug …]` checks only those pages.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './lib/static-server.mjs';

const site = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repo = resolve(site, '..');
const base = process.env.SITE_BASE ?? '/app-foundation/';
const require = createRequire(import.meta.url);
const nav = JSON.parse(readFileSync(join(site, 'src', 'generated', 'nav.json'), 'utf8'));
const audit = readFileSync(join(repo, 'frontendregistry', 'sources', 'design', 'design-audit.ts'), 'utf8');
const SMALL_OK = audit.match(/DESIGN_SMALL_TEXT_OK = '([^']+)'/)?.[1];
if (!SMALL_OK) throw new Error('browser-check: DESIGN_SMALL_TEXT_OK not found in design-audit.ts');
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const only = process.argv.slice(2);
const sectionPages = nav.sections.map((s) => s.id).filter((id) => nav.pages.filter((p) => p.section === id).length > 1);
const slugs = only.length ? only : ['', ...sectionPages, ...nav.pages.map((p) => p.slug), '404'];
const AXE_PAGES = only.length ? only : ['', 'components', 'foundations', 'components/button', 'components/field', 'components/icon-chip', 'components/hero', 'foundations/colour', 'patterns/forms'];
const CLS_BUDGET = 0.01;

let chromium;
let browser;
try {
  ({ chromium } = await import('playwright'));
  browser = await chromium.launch();
} catch (err) {
  const msg = `browser-check: no Chromium for Playwright (${String(err.message ?? err).split('\n')[0]})`;
  if (process.env.SITE_BROWSER === 'required') { console.error(msg); process.exit(1); }
  console.log(`${msg}; skipped (SITE_BROWSER=required makes this fail)`);
  process.exit(0);
}

const server = await startServer({ port: 0, base });
const origin = `http://127.0.0.1:${server.address().port}`;
const urlOf = (slug) => `${origin}${base}${slug ? `${slug}/` : ''}`;
const problems = [];

// Layout shifts from the first paint on (buffered), summed like CLS's session windows' maximum
const CLS_INIT = `(() => {
  window.__cls = 0; let win = 0, first = 0, last = 0;
  new PerformanceObserver((list) => { for (const e of list.getEntries()) {
    if (e.hadRecentInput) continue;
    if (win && e.startTime - last < 1000 && e.startTime - first < 5000) { win += e.value; } else { win = e.value; first = e.startTime; }
    last = e.startTime; window.__cls = Math.max(window.__cls, win);
  } }).observe({ type: 'layout-shift', buffered: true });
})();`;

function smallText(ok) {
  const out = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.trim()) continue;
    const el = n.parentElement;
    if (!el || el.closest('[aria-hidden="true"], .docs-sr, .ds-sr, script, style, template, dialog:not([open])') || el.closest(ok) || el.closest('.docs-typescale__sample, .docs-vtype__sample, .docs-vfloor__sample')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const size = parseFloat(cs.fontSize);
    if (size < 13.99) out.push(`${el.tagName.toLowerCase()}.${String(el.className).trim().split(/\s+/)[0]} ${size}px "${n.textContent.trim().slice(0, 30)}"`);
  }
  return [...new Set(out)].slice(0, 8);
}

async function visit(context, slug, { label, text }) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`page error: ${e.message.split('\n')[0]}`));
  page.on('console', (m) => {
    if (m.type() !== 'error' && m.type() !== 'warning') return;
    // The 404 page's own status is expected
    if (slug === '404' && m.location().url === urlOf(slug) && /status of 404/.test(m.text())) return;
    errors.push(`console ${m.type()}: ${m.text().split('\n')[0]}`);
  });
  const res = await page.goto(urlOf(slug), { waitUntil: 'networkidle' });
  if (slug !== '404' && (!res || res.status() >= 400)) errors.push(`HTTP ${res?.status()}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  const cls = await page.evaluate(() => window.__cls);
  if (cls >= CLS_BUDGET) errors.push(`layout shift ${cls.toFixed(3)} (budget ${CLS_BUDGET})`);
  if (text) for (const t of await page.evaluate(smallText, SMALL_OK)) errors.push(`text under 14 px: ${t}`);
  for (const e of errors) problems.push(`${label} /${slug}: ${e}`);
  return page;
}

async function axe(page, slug, label) {
  await page.addScriptTag({ content: axeSource });
  // Colour specimens show each token as it is, failing ones too (-subtle is not for words)
  const result = await page.evaluate(() => window.axe.run({ exclude: [['.docs-swatch__chip']] }, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } }));
  for (const v of result.violations) {
    const nodes = v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(', ');
    problems.push(`${label} /${slug}: axe ${v.id} (${v.nodes.length}×) ${nodes}`);
  }
}

const runs = [
  { label: '390 light', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: 'light', text: true, axeAll: true },
  { label: '390 dark', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: 'dark' },
  { label: '1440 light', viewport: { width: 1440, height: 900 }, colorScheme: 'light', text: true },
  { label: '1440 dark', viewport: { width: 1440, height: 900 }, colorScheme: 'dark', axeOnly: true },
];
let visits = 0;
try {
  for (const run of runs) {
    const { label, text, axeOnly, axeAll, ...options } = run;
    const context = await browser.newContext({ ...options, deviceScaleFactor: 1 });
    await context.addInitScript(CLS_INIT);
    for (const slug of axeOnly ? AXE_PAGES : slugs) {
      const page = await visit(context, slug, { label, text });
      visits++;
      if (axeAll || AXE_PAGES.includes(slug)) await axe(page, slug, label);
      await page.close();
    }
    await context.close();
  }
  // The hero and the brand cards in each brand (stored before the load, as a switch stores it): the same rects
  for (const viewport of [{ width: 390, height: 844 }, { width: 1024, height: 768 }, { width: 1440, height: 900 }]) {
    const rects = {};
    for (const b of ['finance', 'paper', 'omni', 'acme']) {
      const context = await browser.newContext({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce' });
      await context.addInitScript((id) => localStorage.setItem('docs.brand', id), b);
      const page = await context.newPage();
      await page.goto(urlOf(''), { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      rects[b] = await page.evaluate(() => {
        const hero = ['.docs-hero h1', '.docs-hero .docs-lead', '.docs-hero__cta', '.docs-phone'].map((sel) => {
          const r = document.querySelector(sel)?.getBoundingClientRect();
          // A button is as wide as its label in the brand's face; its place and height are the hero's
          const box = r ? (sel === '.docs-hero__cta' ? [r.left, r.top, r.height] : [r.left, r.top, r.width, r.height]) : null;
          return `${sel} ${box ? box.map(Math.round).join(',') : 'missing'}`;
        });
        // Brand cards to a tenth of a pixel: a switch must not move the card under the pointer
        const cards = [...document.querySelectorAll('.docs-brandcard')].map((e) => {
          const r = e.getBoundingClientRect();
          return `brand card ${e.dataset.brandCard} ${[r.left, r.top, r.width, r.height].map((v) => v.toFixed(1)).join(',')}`;
        });
        return [...hero, ...(cards.length ? cards : ['brand cards missing'])];
      });
      visits++;
      await context.close();
    }
    for (const [b, list] of Object.entries(rects)) list.forEach((r, i) => { if (r !== rects.finance[i]) problems.push(`${viewport.width} /: ${r.startsWith('brand card') ? 'brand card' : 'hero'} in ${b} differs from finance: ${r} vs ${rects.finance[i]?.split(' ').pop()}`); });
  }
  // A switch to a device: the device grows up from the switch, then the page brings its top out
  // from under the header (16 px below it)
  const engines = [['chromium', browser]];
  try { engines.push(['webkit', await (await import('playwright')).webkit.launch()]); } catch (err) {
    const msg = `no WebKit for Playwright (${String(err.message ?? err).split('\n')[0]})`;
    if (process.env.SITE_BROWSER === 'required') problems.push(`device switch: ${msg}`); else console.log(`browser-check: ${msg}; device switch checked in Chromium only`);
  }
  if (!only.length || only.includes('components/button')) for (const [engine, b] of engines) {
    for (const viewport of [{ width: 390, height: 844 }, { width: 744, height: 1133 }, { width: 1440, height: 900 }]) {
      const touch = viewport.width < 1000;
      const context = await b.newContext({ viewport, deviceScaleFactor: 1, hasTouch: touch, ...(engine === 'chromium' ? { isMobile: touch } : {}) });
      const page = await context.newPage();
      await page.goto(urlOf('components/button'), { waitUntil: 'networkidle' });
      const fig = page.locator('#example-button-variants');
      await fig.locator('.docs-example__bar').scrollIntoViewIfNeeded();
      await page.waitForTimeout(200);
      await fig.locator('.ds-segment__option[data-value="phone"]').click();
      await page.waitForFunction(() => !document.querySelector('#example-button-variants .docs-preview[data-morph]'), null, { timeout: 5000 });
      await page.waitForTimeout(900);
      const { dev, header } = await page.evaluate(() => ({
        dev: document.querySelector('#example-button-variants .docs-preview > [data-layer]:not([data-leaving]) .docs-dev')?.getBoundingClientRect().top ?? null,
        header: document.querySelector('.docs-header')?.getBoundingClientRect().bottom ?? 0,
      }));
      visits++;
      if (dev == null || dev < header) problems.push(`${engine} ${viewport.width} /components/button: after the switch to the iPhone the device's top is at ${dev == null ? 'missing' : Math.round(dev)}, under the header (${Math.round(header)})`);
      await context.close();
    }
  }
  for (const [engine, b] of engines) if (engine !== 'chromium') await b.close();
} finally {
  await browser.close();
  server.close();
}

const unique = [...new Set(problems)];
if (unique.length) {
  console.error(`browser-check: ${unique.length} problem(s)\n  ${unique.slice(0, Number(process.env.SHOW ?? 80)).join('\n  ')}`);
  process.exit(1);
}
console.log(`browser-check: ${visits} page loads in Chromium (390/1440, light/dark), axe on every page (390 light) and ${AXE_PAGES.length} pages in dark and at 1440: no errors, no shift, no text under 14 px, the hero and the brand cards alike in every brand, a device switch keeps the device in view`);
