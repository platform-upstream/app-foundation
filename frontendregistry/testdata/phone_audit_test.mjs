// Runs the phone audit (argv[2], TypeScript through Node's type stripping) in Chromium against two
// fixture pages: clean.html must pass every check, defects.html must trip each one. Needs the
// Playwright library (PHONE_AUDIT_PLAYWRIGHT, a path to the `playwright` package) and a Chromium
// (CHROME, or Playwright's own). Started by TestPhoneAudit; exits non-zero on the first failure.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const audit = await import(pathToFileURL(process.argv[2]).href);
const { chromium } = (await import(pathToFileURL(join(process.env.PHONE_AUDIT_PLAYWRIGHT, 'index.mjs')).href)).default ?? (await import(pathToFileURL(join(process.env.PHONE_AUDIT_PLAYWRIGHT, 'index.mjs')).href));
const fixtures = join(dirname(fileURLToPath(import.meta.url)), 'phone-audit');
const ORIGIN = 'https://app.example.org';

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const noGlass = audit.forbidComputedStyle('no-glass', 'backdrop-filter');

async function run(file, viewport, extra = {}, options = {}) {
  const context = await browser.newContext({ ...audit.phoneContextOptions(viewport), baseURL: ORIGIN, ...extra });
  await context.route(ORIGIN + '/**', (route) => route.fulfill({ contentType: 'text/html', body: readFileSync(join(fixtures, file)) }));
  const page = await context.newPage();
  await audit.installLayoutShiftObserver(page);
  await audit.openRoute(page, '/', undefined, extra.reducedMotion === 'reduce' ? { animations: false } : undefined);
  const findings = extra.reducedMotion === 'reduce'
    ? await audit.auditReducedMotion(page, options)
    : await audit.auditPage(page, { axe: false, platformRules: [noGlass], ...options });
  await context.close();
  return findings;
}

const [se, phone] = audit.PHONE_VIEWPORTS;
assert.deepEqual([se.width, se.height, phone.width, phone.height], [375, 667, 390, 844]);
const options = audit.phoneContextOptions(phone);
assert.equal(options.hasTouch, true);
assert.equal(options.isMobile, true);
assert.equal(options.serviceWorkers, 'block');

for (const viewport of audit.PHONE_VIEWPORTS) {
  const clean = await run('clean.html', viewport);
  assert.deepEqual(clean, [], `clean.html at ${viewport.name}:\n${audit.formatFindings(clean)}`);
  const reduced = await run('clean.html', viewport, { reducedMotion: 'reduce' });
  assert.deepEqual(reduced, [], `clean.html under reduced motion at ${viewport.name}:\n${audit.formatFindings(reduced)}`);
}

// A refetch that pushes the content down is a layout shift.
const shift = (page) => page.evaluate(() => {
  const banner = document.createElement('div');
  banner.style.height = '120px';
  banner.textContent = 'Neu geladen';
  document.getElementById('content').prepend(banner);
});
const found = await run('defects.html', phone, {}, { refetch: shift });
const report = audit.formatFindings(found);
const has = (check, selector) => found.some((f) => f.check === check && (!selector || (f.selector ?? '').includes(selector)));
for (const [check, selector] of [
  ['autofocus', 'input#search'],
  ['page-overflow'],
  ['wide-element', '#wide'],
  ['text-overflow', '#cramped'],
  ['text-overflow', '#stuffed'],
  ['number-split', '#split'],
  ['tap-target', '#tiny'],
  ['input-font', '#small-input'],
  ['small-text', '#fine-print'],
  ['no-glass', '.glass'],
  ['layout-shift'],
  ['sideways-pan'],
]) assert.ok(has(check, selector), `defects.html: expected ${check} ${selector ?? ''}\n${report}`);
// The reported tap target names its size.
assert.match(found.find((f) => f.check === 'tap-target' && f.selector.includes('#tiny')).detail, /^24 x 24 under 44 x 44$/);

// In-flow content wider than its control still counts after leaving out positioned children.
assert.match(found.find((f) => f.check === 'text-overflow' && f.selector.includes('#stuffed')).detail, /^content 100px wide in 50px$/);

// skip leaves a check out.
const skipped = await run('defects.html', phone, {}, { skip: ['small-text', 'layout-shift', 'sideways-pan'] });
assert.ok(!skipped.some((f) => ['small-text', 'layout-shift', 'sideways-pan'].includes(f.check)), audit.formatFindings(skipped));
// ignore hides an element and what is inside it.
// The waits end early only when nothing more can come: a shift that comes late in the window is
// found whatever brings it, and a page with nothing left to do is done long before its end.
for (const [name, late] of Object.entries({
  timer: () => setTimeout(window.pushDown, 1100),
  'chained timers': () => setTimeout(() => setTimeout(window.pushDown, 500), 500),
  'slow answer': () => fetch('/slow').then(window.pushDown),
  'timer after an answer': () => fetch('/slow').then(() => setTimeout(window.pushDown, 400)),
  interval: () => { let n = 0; const id = setInterval(() => { if (++n === 3) { clearInterval(id); window.pushDown(); } }, 350); },
  'end of an animation': () => { document.body.animate([{ opacity: 0.9 }, { opacity: 1 }], 900).onfinish = window.pushDown; },
})) {
  const lateShift = await run('clean.html', phone, {}, {
    skip: ['sideways-pan'],
    refetch: async (page) => {
      await page.context().route('**/slow', async (route) => { await new Promise((resolve) => setTimeout(resolve, 800)); await route.fulfill({ body: 'ok' }); });
      await page.evaluate(() => {
        window.pushDown = () => { const banner = document.createElement('div'); banner.style.height = '120px'; document.body.prepend(banner); };
      });
      await page.evaluate(late);
    },
  });
  assert.ok(lateShift.some((f) => f.check === 'layout-shift'), `a shift by ${name}, late in the window: ${audit.formatFindings(lateShift)}`);
}
for (const [name, late] of Object.entries({
  timer: () => addEventListener('touchend', () => setTimeout(() => { location.hash = 'away'; }, 300)),
  answer: () => addEventListener('touchend', () => fetch('/soon').then(() => { location.hash = 'away'; })),
  'the last swipe': () => { let n = 0; addEventListener('touchend', () => { if (++n === 6) fetch('/soon').then(() => { location.hash = 'away'; }); }); },
  transition: () => addEventListener('touchend', () => { document.body.animate([{ opacity: 0.9 }, { opacity: 1 }], 300).onfinish = () => { location.hash = 'away'; }; }),
})) {
  const lateSwipe = await run('clean.html', phone, {}, {
    refetch: async (page) => {
      await page.context().route('**/soon', async (route) => { await new Promise((resolve) => setTimeout(resolve, 200)); await route.fulfill({ body: 'ok' }); });
      await page.evaluate(late);
    },
  });
  assert.ok(lateSwipe.some((f) => f.check === 'sideways-pan' && /navigated/.test(f.detail)), `a swipe that navigates by ${name}: ${audit.formatFindings(lateSwipe)}`);
}
{
  const only = (check) => ({ skip: ['cls', 'autofocus', 'nav-on-focus', 'covered-target', 'layout-shift', 'sideways-pan'].filter((c) => c !== check) });
  const took = async (options) => { const start = Date.now(); await run('clean.html', phone, {}, options); return Date.now() - start; };
  const base = await took(only(''));
  const window = await took({ ...only('layout-shift'), refetchWindowMs: 10_000 });
  assert.ok(window - base < 5000, `a quiet page sat out its refetch window: ${window - base} ms`);
}

const ignoring = await run('defects.html', phone, {}, { ignore: '#tiny, #fine-print', skip: ['layout-shift', 'sideways-pan'] });
assert.ok(!ignoring.some((f) => /#tiny|#fine-print/.test(f.selector ?? '')), audit.formatFindings(ignoring));

// nav-on-focus: only the field whose focus drops the nav, never a checkbox; the focus is restored.
// A field whose focus scrolls the page anyway (WebKit ignores preventScroll) leaves the page where
// it was and calm: the checks after it (axe) must not catch a title half-way through its fade.
{
  const calm = {
    name: 'calm-after-focus',
    run: (page) => page.evaluate(() => {
      const main = document.querySelector('.app-shell-main');
      const running = document.getAnimations().filter((a) => a.playState === 'running').length;
      return running || main.scrollTop ? [{ check: 'calm-after-focus', detail: `scrollTop ${main.scrollTop}, ${running} running` }] : [];
    }),
  };
  const navFocus = await run('nav-focus.html', phone, {}, { skip: ['layout-shift', 'sideways-pan', 'covered-target'], platformRules: [calm] });
  const ids = navFocus.filter((f) => f.check === 'nav-on-focus').map((f) => f.selector);
  assert.deepEqual(ids, ['input#hides'], audit.formatFindings(navFocus));
  assert.deepEqual(navFocus.filter((f) => f.check === 'calm-after-focus'), [], audit.formatFindings(navFocus));
}

// covered-target: a veil over a button and a fixed nav over the page's last button are covers; a
// button the sticky header passes over while scrolling and a pointer-events: none icon are not.
// The error gate (watchErrors) sees the console error, the exception and the failed request, not
// the request the page aborted itself.
{
  const context = await browser.newContext({ ...audit.phoneContextOptions(phone), baseURL: ORIGIN });
  await context.route(ORIGIN + '/**', (route) => route.fulfill({ contentType: 'text/html', body: readFileSync(join(fixtures, 'covered.html')) }));
  await context.route(ORIGIN + '/api/broken', (route) => route.abort('failed'));
  await context.route(ORIGIN + '/api/slow', async (route) => { await new Promise((resolve) => setTimeout(resolve, 300)); await route.fulfill({ json: {} }).catch(() => {}); });
  const page = await context.newPage();
  const errors = audit.watchErrors(page);
  await audit.installLayoutShiftObserver(page);
  await audit.openRoute(page, '/');
  const covered = await audit.auditPage(page, { axe: false, skip: ['layout-shift', 'sideways-pan', 'small-text'] });
  const coverReport = audit.formatFindings(covered);
  const coveredIds = covered.filter((f) => f.check === 'covered-target').map((f) => f.selector).sort();
  assert.deepEqual(coveredIds, ['button#last', 'button#under-veil'], coverReport);
  assert.match(covered.find((f) => f.selector === 'button#under-veil').detail, /^on load, a tap at \d+,\d+ lands on div\.veil(:nth-of-type\(1\))?$/, coverReport);
  assert.match(covered.find((f) => f.selector === 'button#last').detail, /^after scrolling \d+px, a tap at \d+,\d+ lands on nav \("Start"\)$/, coverReport);
  assert.equal(covered.find((f) => f.selector === 'button#last').text, 'Mehr laden');
  // The audit leaves the page where it was.
  assert.equal(await page.evaluate(() => window.scrollY), 0);
  // ignore leaves out a covered control and a cover.
  const ignoringCovers = await audit.auditPage(page, { axe: false, ignore: '.veil, #last', skip: ['layout-shift', 'sideways-pan', 'small-text'] });
  assert.ok(!ignoringCovers.some((f) => f.check === 'covered-target'), audit.formatFindings(ignoringCovers));
  const seen = errors();
  const kinds = seen.map((f) => f.check).sort();
  assert.deepEqual(kinds, ['console-error', 'console-error', 'page-error', 'request-failed'], audit.formatFindings(seen));
  assert.ok(seen.some((f) => f.check === 'page-error' && f.detail.includes('Boom')), audit.formatFindings(seen));
  assert.ok(seen.some((f) => f.check === 'request-failed' && f.detail.includes('/api/broken')), audit.formatFindings(seen));
  assert.ok(!seen.some((f) => f.detail.includes('/api/slow')), audit.formatFindings(seen));
  // A page that scrolls itself on load (F119): the control above the start position, under the
  // sticky header there, is free when seen from the top; the audit leaves the page where it was.
  await context.unroute(ORIGIN + '/**');
  await context.route(ORIGIN + '/**', (route) => route.fulfill({ contentType: 'text/html', body: readFileSync(join(fixtures, 'selfscroll.html')) }));
  await audit.openRoute(page, '/');
  const startY = await page.evaluate(() => window.scrollY);
  assert.ok(startY > 900, `the fixture scrolled itself: ${startY}`);
  assert.ok(await page.evaluate(() => { const r = document.getElementById('month').getBoundingClientRect(); return r.top < 56; }), 'the month before starts under the header');
  const selfScrolled = await audit.auditPage(page, { axe: false, skip: ['layout-shift', 'sideways-pan', 'small-text'] });
  assert.ok(!selfScrolled.some((f) => f.check === 'covered-target'), audit.formatFindings(selfScrolled));
  assert.equal(await page.evaluate(() => window.scrollY), startY);
  await context.unroute(ORIGIN + '/**');
  await context.route(ORIGIN + '/**', (route) => route.fulfill({ contentType: 'text/html', body: readFileSync(join(fixtures, 'covered.html')) }));
  await context.route(ORIGIN + '/api/broken', (route) => route.abort('failed'));
  await context.route(ORIGIN + '/api/slow', async (route) => { await new Promise((resolve) => setTimeout(resolve, 300)); await route.fulfill({ json: {} }).catch(() => {}); });
  await audit.openRoute(page, '/');
  // allow takes documented noise out.
  const allowed = audit.watchErrors(page, (e) => e.kind === 'console-error');
  await page.reload();
  await audit.settle(page);
  assert.deepEqual(allowed().map((f) => f.check).sort(), ['page-error', 'request-failed']);
  await context.close();
}

// cls: a page that jumps after its first paint (a banner pushes the content down) is over the
// budget and names what moved; a route may skip it, and the budget is the app's to raise.
{
  const html = `<!doctype html><html lang="de"><head><meta name="viewport" content="width=device-width, initial-scale=1">
<style>body { margin: 0; font: 16px/1.5 sans-serif } p { margin: 0 20px 12px }</style></head><body>
<main id="content">${'<p>Eine Zeile Inhalt, die beim Laden nach unten springt.</p>'.repeat(20)}</main>
<script>fetch('/api/late').then(() => { const b = document.createElement('div'); b.id = 'late-banner'; b.style.height = '160px'; b.textContent = 'Spät'; document.body.prepend(b); });</script></body></html>`;
  const jump = async (options) => {
    const context = await browser.newContext({ ...audit.phoneContextOptions(phone), baseURL: ORIGIN });
    await context.route(ORIGIN + '/**', (route) => route.fulfill({ contentType: 'text/html', body: html }));
    // The data comes late: the banner it brings pushes the painted content down
    await context.route(ORIGIN + '/api/late', async (route) => { await new Promise((resolve) => setTimeout(resolve, 600)); await route.fulfill({ json: {} }); });
    const page = await context.newPage();
    await audit.installLayoutShiftObserver(page);
    await audit.openRoute(page, '/');
    const f = await audit.auditPage(page, { axe: false, skip: ['layout-shift', 'sideways-pan', 'covered-target'], ...options });
    await context.close();
    return f;
  };
  const jumped = await jump({});
  const cls = jumped.find((f) => f.check === 'cls');
  assert.ok(cls && /layout shifted by 0\.\d+ from the first paint/.test(cls.detail) && /main#content/.test(cls.selector ?? ''), audit.formatFindings(jumped));
  assert.ok(!(await jump({ skip: ['cls', 'layout-shift', 'sideways-pan', 'covered-target'] })).some((f) => f.check === 'cls'), 'skip: cls leaves it out');
  assert.ok(!(await jump({ clsBudget: 5 })).some((f) => f.check === 'cls'), 'clsBudget raises the budget');
}

// openProfileMenu clicks the card a finger reaches: not the band's see-through copy that comes
// first in the document (opacity 0, no pointer events), but the card in the page head.
{
  const html = `<!doctype html><html lang="de"><head><meta name="viewport" content="width=device-width, initial-scale=1">
<style>body { margin: 0 } header { position: fixed; inset: 0 0 auto 0; height: 56px; pointer-events: none } header > div { opacity: 0 }
.pf-card { width: 44px; height: 44px } main { padding-top: 64px }</style></head><body>
<header><div><button type="button" class="pf-card" id="copy">P</button></div></header>
<main><button type="button" class="pf-card" id="real">P</button></main>
<dialog class="pf-menu" aria-label="Profil"><p>Menü</p></dialog>
<script>document.getElementById('real').onclick = () => document.querySelector('dialog').showModal();
document.getElementById('copy').onclick = () => { throw new Error('the copy was clicked'); };</script></body></html>`;
  const context = await browser.newContext({ ...audit.phoneContextOptions(phone), baseURL: ORIGIN });
  await context.route(ORIGIN + '/**', (route) => route.fulfill({ contentType: 'text/html', body: html }));
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  await audit.openRoute(page, '/');
  await audit.openProfileMenu(page);
  assert.ok(await page.locator('dialog.pf-menu[open]').count(), 'openProfileMenu opens the menu through the reachable card');
  // The reachable card first in the document (index 0) is found too
  await page.evaluate(() => { document.querySelector('dialog').close(); document.querySelector('header').remove(); });
  await audit.openProfileMenu(page);
  assert.ok(await page.locator('dialog.pf-menu[open]').count(), 'openProfileMenu takes the first card when it is reachable');
  await context.close();
}

const spinning = await run('defects.html', phone, { reducedMotion: 'reduce' });
assert.ok(spinning.some((f) => f.check === 'running-animation' && f.selector === 'div.spin' && f.detail.includes('"spin"')), audit.formatFindings(spinning));

// perf-audit (the sibling module): a way's layout shifts are a measured value with a budget.
{
  const nodeModule = await import('node:module');
  const stub = 'data:text/javascript,' + encodeURIComponent('export const expect = () => {}; export const test = { describe() {}, use() {}, skip() {}, info() {} };');
  nodeModule.registerHooks({ resolve: (specifier, context, next) => (specifier === '@playwright/test' ? { url: stub, shortCircuit: true } : next(specifier, context)) });
  const perf = await import(pathToFileURL(join(dirname(process.argv[2]), 'perf-audit.ts')).href);
  const run = (cls) => ({ firstPaint: 50, settle: 200, longTasks: 0, longTaskMax: 0, fullRecalcs: 0, nodes: 100, cls });
  const median = perf.medianResult([run(0), run(0.2), run(0.08)]);
  assert.equal(median.cls, 0.08);
  assert.deepEqual(perf.overBudget(median), ['layout shifted by 0.080, budget 0.05']);
  assert.deepEqual(perf.overBudget(median, { cls: 0.1 }), []);
}

await browser.close();
console.log('phone-audit ok');
