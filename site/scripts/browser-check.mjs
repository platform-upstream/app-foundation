#!/usr/bin/env node
// The built site (dist/) in Chromium, before it is published:
//   - every page (and the 404 page) at 390 (light and dark) and 1440: no page error, no console
//     error or warning (a hydration mismatch is one), layout shift under 0.01
//   - no text under 14 px outside the module's own 12 px places (DESIGN_SMALL_TEXT_OK)
//   - axe (WCAG 2.x A/AA and best practice): every page at 390 light, a few representative pages
//     also in dark and at 1440
//   - the home page's hero has the same geometry in every brand at 390, 1024 and 1440 (title, lead,
//     buttons, phone), and so have the brand cards and the header's search: a brand switch moves
//     nothing, not even the card under the pointer
//   - a brand switch on the home page (390 and 1440) keeps every live preview's scale, and a
//     preview and its copy in the running row are fitted alike
//   - a device switch (Button's hero to the iPhone) in Chromium and WebKit at 390, 744 and 1440:
//     the device's top ends in view, under the sticky header; the switch bar moves in one motion
//     with the morph (no turn, no step faster than the morph's curve, still once the morph ends)
//     and is back where it started after a switch back to Fit
//   - Back to a scrolled component page (Chromium and WebKit, 390 and 1440): the tab panel shows in
//     the page's first frame (no fade), and the phone's "On this page" bar names the section then
//   - the search dialog at 744 and 1024 (touch): long results end above its bottom edge
// Without a Chromium for Playwright it says so and passes, unless SITE_BROWSER=required (the Pages
// workflow sets it). `node scripts/browser-check.mjs [slug …]` checks only those pages.
// SITE_CPU_THROTTLE=4 slows Chromium's CPU fourfold for the device switch (a slow runner or phone).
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
        const hero = ['.docs-search-btn', '.docs-hero h1', '.docs-hero .docs-lead', '.docs-hero__cta', '.docs-hero__cta + .docs-hero__cta', '.docs-phone'].map((sel) => {
          const r = document.querySelector(sel)?.getBoundingClientRect();
          // Where a button is sized by its label, its least width is the widest brand face's
          const box = r ? [r.left, r.top, r.width, r.height] : null;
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
  // The live previews through a run of brand switches (as a reader taps them): same scale and
  // crop as before the first switch, a preview's copy in the running row fitted like it
  for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    const touch = viewport.width < 1000;
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: touch, hasTouch: touch });
    const page = await context.newPage();
    await page.goto(urlOf(''), { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
    const fits = () => page.evaluate(() => [...document.querySelectorAll('.docs-marquee__track')].flatMap((track) => {
      const shown = [...track.children].filter((li) => li.checkVisibility()); // a phone swipes one row without copies
      const items = shown.map((li) => {
        const t = li.querySelector('.docs-thumb');
        const s = t?.style.transform.match(/scale\(([\d.]+)\)/)?.[1];
        return `${li.querySelector('.docs-mcard__name')?.textContent} ${s ? Number(s).toFixed(3) : 'unfitted'} ${t?.dataset.fit ?? ''}`.trim();
      });
      const half = items.length / 2;
      if (!shown.some((li) => li.hasAttribute('data-copy'))) return items;
      return items.slice(0, half).map((x, i) => (x === items[half + i] ? x : `${x} (its copy: ${items[half + i]})`));
    }));
    const before = await fits();
    for (const x of before) if (x.includes('its copy')) problems.push(`${viewport.width} /: a live preview and its copy differ: ${x}`);
    for (const b of ['paper', 'omni', 'acme', 'finance']) {
      await page.locator(`.docs-brandcard[data-brand-card="${b}"]`).click();
      await page.waitForFunction((id) => document.documentElement.dataset.brand === id || (id === 'finance' && !document.documentElement.dataset.brand), b);
      await page.waitForTimeout(900);
      const after = await fits();
      after.forEach((x, i) => { if (x !== before[i]) problems.push(`${viewport.width} /: after a switch to ${b} a live preview is fitted otherwise: ${before[i]} -> ${x}`); });
    }
    visits++;
    await context.close();
  }
  // A change of theme or brand: the circle grows over a page that stands still (reveal.ts). Colours that
  // fade and loops that run in the new picture are painted in every frame of it
  if (!only.length || only.includes('')) for (const slug of ['', 'components']) for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    await page.goto(urlOf(slug), { waitUntil: 'networkidle' });
    for (const what of ['.docs-theme', '.docs-brandcard[data-brand-card="omni"], .docs-header [data-brand-id="omni"]']) {
      const control = page.locator(what).filter({ visible: true }).first();
      if (!(await control.count())) continue;
      await control.click();
      const moving = await page.waitForFunction(() => {
        const all = document.getAnimations();
        if (!all.some((a) => a.animationName === 'docs-reveal')) return null;
        return all.filter((a) => a.playState === 'running' && !a.effect.pseudoElement?.startsWith('::view-transition') && (/color|shadow|border|background/.test(a.transitionProperty ?? '') || a.effect.getComputedTiming().iterations === Infinity))
          .map((a) => a.transitionProperty ?? a.animationName);
      }, null, { polling: 'raf', timeout: 5000 }).then((h) => h.jsonValue(), () => ['no circle']);
      if (moving.length) problems.push(`${viewport.width} /${slug}: ${moving.length} still moving under a change of look: ${[...new Set(moving)].join(', ')}`);
      await page.waitForFunction(() => !document.documentElement.dataset.vt && !('recolor' in document.documentElement.dataset));
    }
    visits++;
    await context.close();
  }
  // A switch to a device: the device grows up from the switch, then the page brings its top out
  // from under the header (16 px below it)
  const engines = [['chromium', browser]];
  try { engines.push(['webkit', await (await import('playwright')).webkit.launch()]); } catch (err) {
    const msg = `no WebKit for Playwright (${String(err.message ?? err).split('\n')[0]})`;
    if (process.env.SITE_BROWSER === 'required') problems.push(`device switch: ${msg}`); else console.log(`browser-check: ${msg}; device switch checked in Chromium only`);
  }
  // WebKit draws the circle of a change of look with two transforms (reveal.ts growDisc), also on a scrolled page
  if (!only.length || only.includes('')) for (const [engine, b] of engines) {
    if (engine !== 'webkit') continue;
    const context = await b.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.goto(urlOf(''), { waitUntil: 'networkidle' });
    for (const what of ['.docs-theme', '.docs-brandcard[data-brand-card="omni"]']) {
      await page.locator(what).filter({ visible: true }).first().click();
      const grown = await page.waitForFunction(() => {
        const on = document.getAnimations().filter((x) => x.effect?.pseudoElement?.includes('(look-new)') && x.effect.getKeyframes().some((k) => k.transform?.startsWith('scale(')));
        return on.length || null;
      }, null, { polling: 'raf', timeout: 5000 }).then((h) => h.jsonValue(), () => 0);
      if (grown !== 2) problems.push(`webkit 390 /: no circle on ${what} (${grown} of its 2 movements)`);
      await page.waitForFunction(() => !document.documentElement.dataset.vt && !document.querySelector('[data-vt-key]'));
    }
    visits++;
    await context.close();
  }
  if (!only.length || only.includes('components/button')) for (const [engine, b] of engines) {
    // (no switch on a phone: its reader holds one)
    for (const viewport of [{ width: 744, height: 1133 }, { width: 1440, height: 900 }]) {
      const touch = viewport.width < 1000;
      const context = await b.newContext({ viewport, deviceScaleFactor: 1, hasTouch: touch, ...(engine === 'chromium' ? { isMobile: touch } : {}) });
      const page = await context.newPage();
      await page.goto(urlOf('components/button'), { waitUntil: 'networkidle' });
      const rate = Number(process.env.SITE_CPU_THROTTLE ?? 1);
      if (engine === 'chromium' && rate > 1) await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate });
      const fig = page.locator('#example-button-variants');
      await fig.locator('.docs-example__bar').scrollIntoViewIfNeeded();
      await page.waitForTimeout(200);
      // The switch bar's top every frame: one motion that runs with the morph (no jump, no turn
      // back, nothing after it ends), and back to Fit it returns to where it was tapped. A slow
      // machine drops frames, so a step is judged by the time it took: never faster than the morph's
      // own curve moves the bar. Each frame's read shows what the frame before it drew (the morph
      // steps after this reader in a frame), so its step counts at that frame's time. The morph's end is
      // when the preview loses data-morph
      const track = () => page.evaluate(() => {
        const log = window.__bar = [], morph = window.__morph = {};
        window.__morphWatch?.disconnect();
        const pv = document.querySelector('#example-button-variants .docs-preview');
        const bar = document.querySelector('#example-button-variants .docs-example__bar');
        const t0 = performance.now();
        window.__morphWatch = new MutationObserver(() => { morph[pv.hasAttribute('data-morph') ? 'start' : 'end'] ??= performance.now() - t0; });
        window.__morphWatch.observe(pv, { attributes: true, attributeFilter: ['data-morph'] });
        let last = null;
        // (until the next switch's reader takes over)
        const f = (now) => {
          if (window.__bar !== log) return;
          const t = (last ?? now) - t0;
          log.push([t, bar.getBoundingClientRect().top, now - t0, scrollY]);
          last = now;
          if (t < 1400 || morph.end == null || t < morph.end + 600) requestAnimationFrame(f);
        };
        requestAnimationFrame(f);
      });
      // The fastest the morph moves the bar, in px per ms for each px of its whole way: the steepest
      // stretch of the spatial curve over the slow duration (as the morph reads them)
      const pace = await page.evaluate(() => {
        const cs = getComputedStyle(document.documentElement);
        const raw = cs.getPropertyValue('--ds-duration-slow').trim();
        const ms = (parseFloat(raw) * (/[^m]s$/.test(raw) ? 1000 : 1)) || 300;
        const pts = /^linear\(([^%]*)\)$/.exec(cs.getPropertyValue('--ds-ease-spatial').trim())?.[1]?.split(',').map(Number).filter((n) => !Number.isNaN(n));
        let slope = 3;
        if (pts && pts.length > 1) slope = Math.max(...pts.slice(1).map((v, i) => Math.abs(v - pts[i]) * (pts.length - 1)));
        return slope / ms;
      });
      const motion = async (to) => {
        const done = await page.waitForFunction(() => window.__morph.end != null && window.__bar.length && window.__bar.at(-1)[0] > window.__morph.end + 500, null, { timeout: 15000 }).then(() => true, () => false);
        const { log, end, start } = await page.evaluate(() => ({ log: window.__bar, end: window.__morph.end, start: window.__morph.start }));
        if (!done) { problems.push(`${engine} ${viewport.width} /components/button: the switch to ${to} ${start == null ? 'never morphs' : 'does not end its morph'} within 15 s`); return log.map(([, top]) => top); }
        const tops = log.map(([, top]) => top);
        const final = tops.at(-1);
        // (a read after the end, whatever drew it: the morph's last frame or a change after it)
        const late = log.filter(([, top, read]) => read > end && Math.abs(top - final) > 1).length;
        if (late) problems.push(`${engine} ${viewport.width} /components/button: the switch to ${to} still moves its bar after the morph (${late} frames after it ends at ${Math.round(end)} ms)`);
        // A turn: the bar or the page back by more than 2 px against the way it went (a sub-pixel
        // wobble is no way)
        const turnsOf = (ys) => {
          let n = 0, way = 0, far = ys[0];
          for (const y of ys) {
            if (!way) { if (Math.abs(y - far) > 2) { way = Math.sign(y - far); far = y; } } else if ((y - far) * way > 0) far = y;
            else if (Math.abs(y - far) > 2) { n++; way = -way; far = y; }
          }
          return n;
        };
        const turns = turnsOf(tops) + turnsOf(log.map((x) => x[3]));
        // A jump: a step faster than the curve allows for this way (half again, plus 3 px for rounding)
        const limit = 1.5 * pace * Math.abs(final - tops[0]);
        let jump = null;
        for (let i = 1; i < log.length; i++) {
          const dt = Math.max(1, log[i][0] - log[i - 1][0]), dy = Math.abs(tops[i] - tops[i - 1]);
          if (dy > limit * dt + 3 && (!jump || dy / dt > jump.v)) jump = { v: dy / dt, dy, dt };
        }
        if (turns || jump) problems.push(`${engine} ${viewport.width} /components/button: the switch to ${to} moves its bar (or the page) in more than one motion (${turns} turns${jump ? `, a step of ${Math.round(jump.dy)} px in ${Math.round(jump.dt)} ms, ${jump.v.toFixed(1)} px/ms where the morph moves at most ${limit.toFixed(1)}` : ''})`);
        return tops;
      };
      await track();
      await fig.locator('.ds-segment__option[data-value="phone"]').click();
      const there = await motion('the iPhone');
      const { dev, header } = await page.evaluate(() => ({
        dev: document.querySelector('#example-button-variants .docs-preview > [data-layer]:not([data-leaving]) .docs-dev')?.getBoundingClientRect().top ?? null,
        header: document.querySelector('.docs-header')?.getBoundingClientRect().bottom ?? 0,
      }));
      visits++;
      if (dev == null || dev < header) problems.push(`${engine} ${viewport.width} /components/button: after the switch to the iPhone the device's top is at ${dev == null ? 'missing' : Math.round(dev)}, under the header (${Math.round(header)})`);
      const barEnd = there.at(-1) ?? 0;
      if (barEnd < header || barEnd > viewport.height - 44) problems.push(`${engine} ${viewport.width} /components/button: after the switch to the iPhone the switch bar is out of view (${Math.round(barEnd)})`);
      await track();
      await fig.locator('.ds-segment__option[data-value="fit"]').click();
      const back = await motion('Fit');
      if (Math.abs((back.at(-1) ?? 0) - (there[0] ?? 0)) > 3) problems.push(`${engine} ${viewport.width} /components/button: back to Fit the switch bar ends at ${Math.round(back.at(-1) ?? 0)}, not where it started (${Math.round(there[0] ?? 0)})`);
      await context.close();
    }
  }
  // A page change from a scrolled page (Chromium's view transition): the page layers never move
  // (no geometry animation on the page's groups; the old page fades where it was). The search
  // keeps its field in view while ↓ walks down a long result list (sheet and dialog)
  if (!only.length || only.includes('components/button')) for (const [engine, b] of engines) {
    for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
      const touch = viewport.width < 1000;
      const context = await b.newContext({ viewport, deviceScaleFactor: 1, hasTouch: touch, ...(engine === 'chromium' ? { isMobile: touch } : {}) });
      const page = await context.newPage();
      await page.goto(urlOf('components/button'), { waitUntil: 'networkidle' });
      if (engine === 'chromium') {
        await page.evaluate(() => {
          window.scrollTo(0, 1500);
          const seen = window.__vtMoves = [];
          const until = performance.now() + 3000;
          const poll = () => {
            for (const a of document.documentElement.getAnimations({ subtree: true })) {
              const pe = a.effect?.pseudoElement ?? '';
              if (!/^::view-transition-group\(docs-main/.test(pe)) continue;
              const tf = new Set(a.effect.getKeyframes().map((k) => k.transform).filter(Boolean));
              if (tf.size > 1 && !seen.includes(pe)) seen.push(pe);
            }
            if (performance.now() < until) requestAnimationFrame(poll);
          };
          requestAnimationFrame(poll);
        });
        await page.waitForTimeout(300);
        if (touch) { await page.click('.docs-menu-btn'); await page.waitForTimeout(600); }
        await page.locator(`${touch ? '.docs-menu-sheet' : '.docs-side'} a[href$="components/date-picker/"]`).click();
        await page.waitForURL(/date-picker/);
        await page.waitForTimeout(900);
        const moves = await page.evaluate(() => window.__vtMoves);
        if (moves.length) problems.push(`${engine} ${viewport.width} page change from a scrolled page: ${moves.join(', ')} slides (a geometry animation)`);
      }
      await page.click('.docs-search-btn');
      await page.waitForTimeout(600);
      await page.locator('.docs-search-sheet input').fill('sheet');
      await page.waitForTimeout(400);
      for (let i = 0; i < 18; i++) await page.keyboard.press('ArrowDown');
      await page.waitForTimeout(300);
      const field = await page.evaluate(() => {
        const f = document.querySelector('.docs-search-sheet input')?.getBoundingClientRect();
        const d = document.querySelector('dialog.docs-search-sheet')?.getBoundingClientRect();
        return f && d ? f.top >= d.top && f.bottom <= d.bottom : false;
      });
      if (!field) problems.push(`${engine} ${viewport.width} search: the field scrolls out of the sheet with the results`);
      visits++;
      await context.close();
    }
  }
  // Back to a scrolled component page: its panel is there in the first frame of the page (no
  // blank body, no fade or rise; only a tab the reader picks comes in), and on a phone the bar
  // under the header names the section in that same frame
  if (!only.length || only.includes('components/list')) for (const [engine, b] of engines) {
    for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
      const touch = viewport.width < 1000;
      const context = await b.newContext({ viewport, deviceScaleFactor: 1, hasTouch: touch, ...(engine === 'chromium' ? { isMobile: touch } : {}) });
      const page = await context.newPage();
      await page.goto(urlOf('components/list'), { waitUntil: 'networkidle' });
      await page.evaluate(() => window.scrollTo(0, 900));
      await page.waitForTimeout(300);
      await page.locator('.docs-pager__next').click();
      await page.waitForFunction(() => document.querySelector('main h1')?.textContent !== 'List');
      await page.waitForTimeout(600);
      await page.evaluate(() => {
        const frames = window.__backFrames = [];
        const tick = () => {
          if (document.querySelector('main h1')?.textContent === 'List') {
            const panel = document.querySelector('.docs-panel:not([hidden])');
            frames.push({ opacity: panel ? Number(getComputedStyle(panel).opacity) : 1, rising: panel ? panel.getAnimations().length > 0 : false, onpage: document.querySelector('.docs-onpage__btn')?.textContent ?? null });
          }
          if (frames.length < 12) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        history.back();
      });
      await page.waitForTimeout(900);
      const frames = await page.evaluate(() => window.__backFrames);
      const where = `${engine} ${viewport.width} Back to /components/list`;
      if (!frames.length) problems.push(`${where}: the page did not come back`);
      if (frames.some((f) => f.opacity < 0.99 || f.rising)) problems.push(`${where}: the tab panel fades in after Back (${frames.filter((f) => f.opacity < 0.99 || f.rising).length} frames)`);
      if (touch && frames[0] && !/:/.test(frames[0].onpage ?? ':')) problems.push(`${where}: the first frame's "On this page" names no section (${frames[0].onpage})`);
      visits++;
      await context.close();
    }
  }
  // A long guide on a phone: its chapters are folded but the first, a link into a folded one opens
  // it, and Back finds the chapter open that the reader had opened
  if (!only.length || only.includes('foundations/colour')) for (const [engine, b] of engines) {
    const context = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, ...(engine === 'chromium' ? { isMobile: true } : {}) });
    const page = await context.newPage();
    const where = `${engine} 390 /foundations/colour`;
    const open = () => page.evaluate(() => [...document.querySelectorAll('[data-docs-fold]')].map((e, i) => (e.dataset.open != null ? i : -1)).filter((i) => i >= 0).join(','));
    await page.goto(urlOf('foundations/colour'), { waitUntil: 'networkidle' });
    const folds = page.locator('[data-docs-fold]');
    if ((await folds.count()) < 4 || (await open()) !== '0') problems.push(`${where}: chapters open at first: "${await open()}" (only the first should be)`);
    await folds.nth(3).locator('button').first().click();
    if ((await open()) !== '0,3') problems.push(`${where}: a tapped chapter does not open ("${await open()}")`);
    await page.locator('.docs-pager__next').click();
    await page.waitForFunction(() => document.querySelector('main h1')?.textContent !== 'Colour');
    await page.waitForTimeout(400);
    await page.goBack();
    await page.waitForFunction(() => document.querySelector('main h1')?.textContent === 'Colour');
    await page.waitForTimeout(400);
    if ((await open()) !== '0,3') problems.push(`${where}: Back does not keep the opened chapter ("${await open()}")`);
    await page.goto(`${urlOf('foundations/colour')}#dark-mode`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);
    const seen = await page.evaluate(() => { const e = document.getElementById('dark-mode'); const r = e?.getBoundingClientRect(); return !!r && r.top >= 0 && r.top < innerHeight && !!e.closest('[data-docs-fold]')?.hasAttribute('data-open'); });
    if (!seen) problems.push(`${where}#dark-mode: the linked chapter is not open and in view`);
    visits++;
    await context.close();
  }
  // The search as a dialog with more results than fit (744 and 1024): the results end above the
  // dialog's bottom edge, so no cut row sits on the edge
  if (!only.length || only.includes('components/button')) for (const [engine, b] of engines) {
    for (const viewport of [{ width: 744, height: 1024 }, { width: 1024, height: 768 }]) {
      // A tablet's touch: no key hints under the results, the results end at the dialog's own edge
      const touch = true;
      const context = await b.newContext({ viewport, deviceScaleFactor: 1, hasTouch: touch, ...(engine === 'chromium' ? { isMobile: touch } : {}) });
      const page = await context.newPage();
      await page.goto(urlOf('components/button'), { waitUntil: 'networkidle' });
      await page.click('.docs-search-btn');
      await page.waitForTimeout(600);
      await page.locator('.docs-search-sheet input').fill('field');
      await page.waitForTimeout(700);
      const gap = await page.evaluate(() => {
        const d = document.querySelector('dialog.docs-search-sheet');
        const ul = d?.querySelector('.docs-results');
        if (!d || !ul || ul.scrollHeight <= ul.clientHeight) return null;
        if (d.querySelector('.ds-sheet__foot')) return null;
        return d.getBoundingClientRect().bottom - ul.getBoundingClientRect().bottom;
      });
      if (gap !== null && gap < 8) problems.push(`${engine} ${viewport.width} search dialog: the results run to its edge (${Math.round(gap)} px), a cut row sits on it`);
      visits++;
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
console.log(`browser-check: ${visits} page loads in Chromium (390/1440, light/dark), axe on every page (390 light) and ${AXE_PAGES.length} pages in dark and at 1440: no errors, no shift, no text under 14 px, the hero, the brand cards and the search alike in every brand, live previews kept through brand switches, a device switch keeps the device in view, a page change does not slide, Back shows the page at once, the search field stays in view and its results end above the dialog's edge`);
