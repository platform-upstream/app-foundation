// Module `design` in a real Chromium: the design rules of the phone audit (design-audit.ts) pass a
// page built from the module's own classes, in light and dark, and trip on each defect. Needs the
// Playwright library (PHONE_AUDIT_PLAYWRIGHT) and a Chromium (CHROME, or Playwright's own).
// Started by TestDesignAudit with the sources directory as argument.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const sources = resolve(process.argv[2]);
const audit = await import(pathToFileURL(join(sources, 'phone-audit', 'phone-audit.ts')).href);
const design = await import(pathToFileURL(join(sources, 'design', 'design-audit.ts')).href);
const playwright = await import(pathToFileURL(join(process.env.PHONE_AUDIT_PLAYWRIGHT, 'index.mjs')).href);
const { chromium } = playwright.default ?? playwright;
const ORIGIN = 'https://app.example.org';
const css = ['design/tokens.css', 'design/components.css'].map((f) => readFileSync(join(sources, f), 'utf8')).join('\n');

const page = (theme, body) => `<!doctype html><html lang="de" data-theme="${theme}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}
body { margin: 0; background: var(--ds-color-bg-page); color: var(--ds-color-text); font-family: var(--ds-font); }</style></head>
<body><main class="ds-content">${body}</main></body></html>`;

const clean = `
<div class="ds-section ds-section--lg"><h2><span>Demnächst</span><span class="ds-count">3</span></h2></div>
<dl class="ds-stats"><div class="ds-stat"><dt class="ds-stat__label">Im Eingang</dt><dd class="ds-stat__value">8</dd></div>
<div class="ds-stat"><dt class="ds-stat__label">Überfällig</dt><dd class="ds-stat__value" data-tone="negative">1</dd></div></dl>
<ul class="ds-group">
  <li><a class="ds-row" href="#a"><span class="ds-row__lead"><span class="ds-ichip" data-color="1" aria-hidden="true"></span></span>
    <span class="ds-row__body"><span class="ds-row__title"><span>Rechnung Strom mit einem sehr langen Titel, der gekürzt wird</span></span>
    <span class="ds-row__subtitle"><span>Example Energie AG</span><span>12.10.2026</span></span></span>
    <span class="ds-row__end"><span class="ds-row__value"><span class="ds-amount"><span class="ds-amount__unit ds-amount__unit--first">CHF</span><span class="ds-amount__value">−84.60</span></span></span></span></a></li>
  <li><div class="ds-row"><span class="ds-row__body"><span class="ds-row__title"><span>Miete</span></span></span>
    <span class="ds-row__end"><span class="ds-row__meta" data-tone="warning">in 3 Tagen</span></span></div></li>
</ul>
<div class="ds-ki" aria-busy="false"><span class="ds-ki__edge" aria-hidden="true"></span><div class="ds-ki__card"><span data-ki-done="">3 Vorschläge</span></div></div>
<p class="ds-note">Leise Notiz in gedämpfter Farbe.</p>
<div class="ds-actions"><button class="ds-btn ds-btn--primary" type="button">Speichern</button><button class="ds-btn ds-btn--tinted" type="button">Annehmen</button></div>
<p>Woche: <span style="display: inline-flex"><span><span aria-hidden="true">●</span><span class="ds-sr">Noah</span></span><span>So</span></span></p>
<p style="display: flex">Seite: <span><span>Haushalt</span><span class="ds-sr">2 offen</span></span><span>Besorgungen</span></p>
<p style="display: flex">Zähler: <span>Besorgungen</span><span class="ds-sr">2 offen</span><span>Einkauf</span></p>
<p style="display: flex; width: 200px"><span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0">Ablegen in Ordner mit sehr langem Namen Datei.pdf</span><span>schon dort</span></p>
<p>Formel <span><span style="position: absolute; clip: rect(1px, 1px, 1px, 1px); width: 1px; height: 1px; overflow: hidden">J</span><span>A</span></span></p>
<pre style="overflow-x: auto; margin: 0; padding: 0 12px; background: var(--ds-color-bg-surface)"><code style="background: var(--ds-color-bg-fill); padding: 0 12px">const eineSehrLangeZeileDieSeitlichScrollt = berechneDieSummeAllerBuchungenImMonat(konto, monat, jahr);</code></pre>
<div class="ds-pane"><div class="ds-chips-wrap ds-chips-wrap--wrap"><div class="ds-chips ds-chips--wrap" role="group" aria-label="Tage"><span>Mo</span><span>Di</span></div></div></div>
<ul class="ds-group">
  <li><div class="ds-row"><span class="ds-row__lead"><span style="position: relative; display: inline-grid"><span class="ds-initials" style="--ds-initials-size: 32px" aria-hidden="true">JP</span><span style="position: absolute; inset-inline-end: -8px; inset-block-end: -6px"><span class="ds-ichip ds-ichip--sm" data-color="2" aria-hidden="true"></span></span></span></span>
    <span class="ds-row__body"><span class="ds-row__title"><span>Zugang erbeten</span></span></span></div></li>
  <li><div class="ds-row ds-row--nolead"><span class="ds-row__body"><span class="ds-row__title"><span>Familie</span></span>
    <span class="ds-row__subtitle"><span>Ein sehr langer Untertitel, der mit einer Ellipse endet und sonst unter die Endspalte reichen würde</span></span></span>
    <span class="ds-row__end"><span class="ds-ichip" data-color="3" aria-hidden="true"></span><span class="ds-ichip" data-color="4" aria-hidden="true"></span></span></div></li>
  <li><div class="ds-row ds-row--nolead"><span class="ds-row__body"><span class="ds-row__title"><span style="-webkit-line-clamp: 2">Eine Schlagzeile, die über vier Zeilen laufen würde, aber nach der zweiten Zeile geklemmt wird, damit die Quelle darunter frei bleibt und lesbar ist</span></span>
    <span class="ds-row__subtitle"><span class="ds-ichip ds-ichip--sm" data-color="1" aria-hidden="true"></span><span>Quelle</span></span></span></div></li>
</ul>
<p style="line-height: 24px">Saldo <span role="img" aria-label="CHF 42" style="display: inline-flex"><span>CHF</span><span style="position: relative; display: inline-block; overflow: hidden; height: 24px"><span style="color: transparent">4</span><span style="position: absolute; left: 0; top: -96px; display: flex; flex-direction: column"><span>0</span><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span></span></span><span style="position: relative; display: inline-block; overflow: hidden; height: 24px"><span style="color: transparent">2</span><span style="position: absolute; left: 0; top: -48px; display: flex; flex-direction: column"><span>0</span><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span></span></span></span></p>
<div class="ds-table-wrap" data-more-end=""><table class="ds-table" aria-label="Zugänge" style="width: 640px"><thead><tr><th scope="col">Person</th><th scope="col">Lesen</th><th scope="col">Schreiben</th><th scope="col">Verwalten</th><th scope="col">Zuletzt</th></tr></thead><tbody><tr><td>Anna</td><td>ja</td><td>ja</td><td>nein</td><td>gestern</td></tr></tbody></table></div>
<div class="ds-segment" role="group" aria-label="Hinweise"><span class="ds-segment__thumb" aria-hidden="true"></span><button type="button" class="ds-segment__option" aria-pressed="true"><span class="ds-segment__label">Alle <span class="ds-segment__count">2</span></span></button><button type="button" class="ds-segment__option" aria-pressed="false"><span class="ds-segment__label">Achtung <span class="ds-segment__count">1</span></span></button><button type="button" class="ds-segment__option" aria-pressed="false"><span class="ds-segment__label">Gut zu wissen <span class="ds-segment__count">1</span></span></button></div>
<details><summary style="display: flex; align-items: center; min-height: 44px">Weitere Angaben</summary><p style="margin: -48px 0 0">Der Inhalt einer geschlossenen Faltung</p><p>und noch eine Zeile</p></details>
<p>Text unter der Faltung</p>`;

const defects = `
<p id="fine" style="font-size: 11px">Kleingedrucktes</p>
<div id="tight" style="background: var(--ds-color-bg-surface); width: 200px">Text am Rand</div>
<details open><summary>Offen</summary><p style="margin: -40px 0 0">Offene Faltung überlappt</p></details>
<div style="position: relative; height: 40px"><span id="o1" style="position: absolute; left: 20px">Überlappung eins</span><span id="o2" style="position: absolute; left: 40px">Überlappung zwei</span></div>
<p id="faint" style="color: var(--ds-gray-200)">Kaum lesbar</p>
<div class="ds-row" style="display: block; position: relative"><span class="ds-avatar" style="display: inline-block; width: 64px; height: 64px; background: #ccc"></span><span style="position: relative; margin-left: -40px">Name im Bild</span></div>
<ul class="ds-group" id="edge" style="margin-inline: -16px"><li><div class="ds-row"><span class="ds-row__body"><span class="ds-row__title"><span>Zu nah am Rand</span></span></span></div></li></ul>
<div class="ds-table-wrap" id="cut" style="overflow-x: hidden"><table class="ds-table" aria-label="Zugänge" style="width: 640px"><thead><tr><th scope="col">Person</th><th scope="col">Lesen</th><th scope="col">Schreiben</th><th scope="col">Verwalten</th><th scope="col">Zuletzt</th></tr></thead><tbody><tr><td>Anna</td><td>ja</td><td>ja</td><td>nein</td><td>gestern</td></tr></tbody></table></div>
<div class="ds-table-wrap" id="bare" style="scrollbar-width: none"><table class="ds-table" aria-label="Zugänge" style="width: 640px"><thead><tr><th scope="col">Person</th><th scope="col">Lesen</th><th scope="col">Schreiben</th><th scope="col">Verwalten</th><th scope="col">Zuletzt</th></tr></thead><tbody><tr><td>Anna</td><td>ja</td><td>ja</td><td>nein</td><td>gestern</td></tr></tbody></table></div>
<div style="overflow: hidden; padding: 4px 0; margin-inline: 20px"><ul class="ds-group" id="clipped" style="--ds-group-ring: 0 18px 30px -6px rgb(15 23 42 / 0.3); margin: 0"><li><div class="ds-row"><span class="ds-row__body"><span class="ds-row__title"><span>Schatten abgeschnitten</span></span></span></div></li></ul></div>
<div class="ds-segment" role="group" aria-label="Lose Wörter" style="--ds-segment-divider: transparent"><span class="ds-segment__thumb" aria-hidden="true"></span><button type="button" class="ds-segment__option" aria-pressed="true"><span class="ds-segment__label">Alle <span class="ds-segment__count">2</span></span></button><button type="button" class="ds-segment__option" aria-pressed="false"><span class="ds-segment__label">Achtung <span class="ds-segment__count">1</span></span></button><button type="button" class="ds-segment__option" aria-pressed="false"><span class="ds-segment__label">Gut zu wissen <span class="ds-segment__count">1</span></span></button></div>`;
// A page without its content column: settings flush with the window (outside main.ds-content)
const loose = (theme) => page(theme, '').replace('<main class="ds-content"></main>', '<div class="ds-settings"><ul class="ds-group"><li><div class="ds-row"><span class="ds-row__body"><span class="ds-row__title"><span>Sprache</span></span></span></div></li></ul></div>');

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
async function run(html, viewport) {
  const context = await browser.newContext({ ...audit.phoneContextOptions(viewport), baseURL: ORIGIN });
  await context.route(ORIGIN + '/**', (route) => route.fulfill({ contentType: 'text/html', body: html }));
  const p = await context.newPage();
  await audit.installLayoutShiftObserver(p);
  await audit.openRoute(p, '/');
  const findings = await audit.auditPage(p, design.designAudit({ axe: false }));
  await context.close();
  return findings;
}

const options = design.designAudit({ skip: ['layout-shift'], controls: '.app-button' });
assert.ok(options.skip.includes('small-text') && options.skip.includes('layout-shift'), 'the built-in small-text gives way to ds-small-text');
assert.ok(options.controls.includes('.ds-chip') && options.controls.includes('.app-button'));
assert.deepEqual(design.designRules().map((r) => r.name), ['ds-small-text', 'ds-text-inset', 'ds-overlap', 'ds-contrast', 'ds-page-margin', 'ds-head-overlap', 'ds-sheet-foot', 'ds-sheet-overflow', 'ds-field-overflow', 'ds-lead-air', 'ds-action-gap', 'ds-sidebar-cut', 'ds-tab-shift', 'ds-hover-radius', 'ds-head-actions', 'ds-section-proximity', 'ds-overlay', 'ds-overlay-scroll', 'ds-double-scroll', 'ds-glued-text', 'ds-segment-cut', 'ds-text-on-image', 'ds-segment-parts', 'ds-label-break', 'ds-desktop-block', 'ds-table-reach', 'ds-shadow-clip', 'ds-no-glass']);
assert.ok(!design.designAudit({ skip: ['ds-overlap'] }).platformRules.some((r) => r.name === 'ds-overlap'));

for (const viewport of audit.PHONE_VIEWPORTS) {
  for (const theme of ['light', 'dark']) {
    const found = await run(page(theme, clean), viewport);
    assert.deepEqual(found, [], `clean page (${theme}) at ${viewport.name}:\n${audit.formatFindings(found)}`);
  }
}

// The look steps a person or a brand chooses (F164): every radius keeps the hover concentric, a
// shadow reaches past nothing (light and dark)
for (const [shape, elevation] of [['rounder', 'floating'], ['sharp', 'deep'], ['soft', 'raised']]) {
  for (const theme of ['light', 'dark']) {
    const html = page(theme, clean).replace('<html lang="de"', `<html lang="de" data-ds-shape-choice="${shape}" data-ds-elevation="${elevation}"`);
    const steps = await run(html, audit.PHONE_VIEWPORTS[1]);
    assert.deepEqual(steps, [], `clean page with ${shape}/${elevation} (${theme}):\n${audit.formatFindings(steps)}`);
  }
}

// F70: read-out-only text (.ds-sr) glued to visible text on either side is no glued text, also
// inside the element before or as the element after (a sidebar count's label "2 offen|Besorgungen");
// the same words visible are
{
  const glued = await run(page('light', '<p style="display: flex">Seite: <span><span>Haushalt</span><span>2 offen</span></span><span>Besorgungen</span></p>'), audit.PHONE_VIEWPORTS[1]);
  assert.ok(glued.some((f) => f.check === 'ds-glued-text' && (f.text ?? '').includes('2 offen|Besorgungen')), `visible text glued: expected ds-glued-text\n${audit.formatFindings(glued)}`);
}

// A radiogroup of dots named by read-out-only text (an app's own sr class: absolute, 1 px, clipped)
// with a hit area past the button (::after, inset -6px) is no cut segment; the same option with
// its name shown and wider than the button is
{
  const sr = 'position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap';
  const dots = (name) => `<style>.dot::after { content: ''; position: absolute; inset: -6px; }</style><div role="radiogroup" aria-label="Marke" style="display: flex; gap: 12px; padding: 8px">${['Finance', 'Paper', 'Omni'].map((b, i) => `<button type="button" role="radio" class="dot" aria-checked="${i === 0}" style="position: relative; display: grid; place-items: center; width: 28px; height: 28px; padding: 0; border: 0; overflow: hidden; white-space: nowrap"><span aria-hidden="true" style="width: 16px; height: 16px; border-radius: 50%; background: var(--ds-color-accent)"></span><span style="${name === 'sr' ? sr : ''}">${b} Beispiele</span></button>`).join('')}</div>`;
  const hidden = (await run(page('light', dots('sr')), audit.PHONE_VIEWPORTS[1])).filter((f) => f.check === 'ds-segment-cut');
  assert.deepEqual(hidden, [], `read-out-only names: no ds-segment-cut\n${audit.formatFindings(hidden)}`);
  const shown = await run(page('light', dots('shown')), audit.PHONE_VIEWPORTS[1]);
  assert.ok(shown.some((f) => f.check === 'ds-segment-cut' && (f.text ?? '').includes('Marke')), `shown names wider than the button: expected ds-segment-cut\n${audit.formatFindings(shown)}`);
}

// F181: a text scrolled out of a scroller (below its end) is not glued to the text beside the
// scroller on the same line (a sheet's last row under the body's end beside the foot's button);
// the same text inside the scroller's view is
{
  const side = (height) => `<div style="display: flex; align-items: flex-start; font-size: 16px; line-height: 20px"><div style="overflow: hidden; block-size: ${height}; inline-size: 120px; text-align: end"><div style="block-size: 60px"></div><span>Bezahlt</span></div><span style="padding-block-start: 60px">Hinzufügen</span></div>`;
  const hidden = (await run(page('light', side('40px')), audit.PHONE_VIEWPORTS[1])).filter((f) => f.check === 'ds-glued-text');
  assert.deepEqual(hidden, [], `scrolled out below the scroller's end: no ds-glued-text\n${audit.formatFindings(hidden)}`);
  const shown = await run(page('light', side('80px')), audit.PHONE_VIEWPORTS[1]);
  assert.ok(shown.some((f) => f.check === 'ds-glued-text' && (f.text ?? '').includes('Bezahlt|Hinzufügen')), `inside the view: expected ds-glued-text\n${audit.formatFindings(shown)}`);
}

// F172: at the deepest step the module's own scrollers and clips leave a box's shadow room (a
// sheet's body, an open disclosure), a page locked by a sheet (overflow: hidden on the scroller)
// judges a box below the fold by what it scrolls, and a box in the top layer (a modal dialog
// inside a clipping group) is not judged by the page around the dialog
{
  const box = (t) => `<ul class="ds-group"><li><div class="ds-row"><span class="ds-row__body"><span class="ds-row__title"><span>${t}</span></span></span></div></li></ul>`;
  const body = `
<div class="ds-sheet__body" style="block-size: 260px">${box('Im Sheet')}${box('Zweite Gruppe')}</div>
<section class="ds-disclosure" data-open=""><h3 class="ds-disclosure__h"><button type="button" class="ds-disclosure__head"><span class="ds-disclosure__text"><span class="ds-disclosure__title">Grundlagen</span></span></button></h3>
  <div class="ds-disclosure__panel"><div class="ds-disclosure__clip"><div class="ds-disclosure__body">${box('Aufgeklappt')}</div></div></div></section>
<div id="locked" data-scroll-locked="" style="overflow: hidden; block-size: 240px; margin-inline: -20px"><div class="ds-content"><div style="block-size: 420px"></div>${box('Unter dem Rand')}</div></div>
<ul class="ds-group" style="overflow: hidden"><li><div class="ds-row"><span class="ds-row__body"><span class="ds-row__title"><span>Einstellung</span></span></span></div>
  <dialog id="top" style="padding: 56px; border: 0; overflow: visible; background: var(--ds-color-bg-surface)">${box('Im Dialog')}</dialog></li></ul>
<script>document.getElementById('top').showModal(); document.getElementById('locked').scrollTop = 0;</script>`;
  for (const [shape, elevation] of [['rounder', 'floating'], ['medium', 'flat']]) {
    const html = page('light', body).replace('<html lang="de"', `<html lang="de" data-ds-shape-choice="${shape}" data-ds-elevation-choice="${elevation}"`);
    const cut = (await run(html, audit.PHONE_VIEWPORTS[1])).filter((f) => f.check === 'ds-shadow-clip');
    assert.deepEqual(cut, [], `module scrollers and clips with ${shape}/${elevation}:\n${audit.formatFindings(cut)}`);
  }
  // Flat stays the picture of today: the sheet body keeps 16 at its sides and 32 at its end, the
  // disclosure clip no room
  const ctx = await browser.newContext({ ...audit.phoneContextOptions(audit.PHONE_VIEWPORTS[1]), baseURL: ORIGIN });
  await ctx.route(ORIGIN + '/**', (route) => route.fulfill({ contentType: 'text/html', body: page('light', body) }));
  const p = await ctx.newPage();
  await p.goto(ORIGIN + '/');
  const flat = await p.evaluate(() => {
    const b = getComputedStyle(document.querySelector('.ds-sheet__body'));
    const c = getComputedStyle(document.querySelector('.ds-disclosure__clip'));
    return [b.paddingLeft, b.paddingRight, b.paddingBottom, c.paddingLeft, c.paddingBottom, c.marginLeft, c.marginBottom];
  });
  assert.deepEqual(flat, ['16px', '16px', '32px', '0px', '0px', '0px', '0px'], 'flat: the module\'s own room as before');
  await ctx.close();
}

const found = await run(page('light', defects), audit.PHONE_VIEWPORTS[1]);
const report = audit.formatFindings(found);
const has = (check, needle) => found.some((f) => f.check === check && `${f.selector ?? ''} ${f.text ?? ''} ${f.detail}`.includes(needle));
for (const [check, needle] of [
  ['ds-small-text', 'Kleingedrucktes'],
  ['ds-text-inset', 'Text am Rand'],
  ['ds-overlap', 'Überlappung eins'],
  ['ds-overlap', 'Offene Faltung'],
  ['ds-contrast', 'Kaum lesbar'],
  ['ds-page-margin', 'ul.ds-group'],
  ['ds-segment-parts', 'Lose Wörter'],
  ['ds-text-on-image', 'Name im Bild'],
  ['ds-table-reach', '#cut'],
  ['ds-table-reach', 'hidden (scrollbar-width: none)'],
  ['ds-table-reach', 'without an end fade'],
  ['ds-shadow-clip', 'Schatten abgeschnitten'],
]) assert.ok(has(check, needle), `defects: expected ${check} (${needle})\n${report}`);

const outside = await run(loose('light'), audit.PHONE_VIEWPORTS[1]);
assert.ok(outside.some((f) => f.check === 'ds-page-margin' && f.detail.includes('outside the content column')), `a page without .ds-content: expected ds-page-margin\n${audit.formatFindings(outside)}`);

// A route's ignore reaches rules built once (designRules() without ignore, run with the audit's)
const ignoredRun = await (async () => {
  const context = await browser.newContext({ ...audit.phoneContextOptions(audit.PHONE_VIEWPORTS[1]), baseURL: ORIGIN });
  await context.route(ORIGIN + '/**', (route) => route.fulfill({ contentType: 'text/html', body: page('light', defects) }));
  const p = await context.newPage();
  await audit.openRoute(p, '/');
  const f = await audit.auditPage(p, { axe: false, skip: ['layout-shift', 'small-text'], ignore: '#fine', platformRules: design.designRules() });
  await context.close();
  return f;
})();
assert.ok(!ignoredRun.some((f) => f.check === 'ds-small-text' && (f.text ?? '').includes('Kleingedrucktes')), `the run's ignore reaches shared design rules\n${audit.formatFindings(ignoredRun)}`);

// The band's copy of the head buttons (TopBar, large mode) is hidden until the title collapses: Tab
// passes it by; collapsed, it is there.
{
  const bar = (collapsed) => page('light', '<button type="button" id="page-btn">Neu</button>').replace('<main', `<header class="ds-topbar"${collapsed ? ' data-collapsed=""' : ''}><div class="ds-topbar__band"><div class="ds-topbar__bar"><span class="ds-topbar__title" aria-hidden="true">Titel</span><div class="ds-topbar__actions"><button type="button" id="copy">Neu</button></div></div></div></header><main`);
  const context = await browser.newContext({ ...audit.phoneContextOptions(audit.PHONE_VIEWPORTS[1]), baseURL: ORIGIN });
  let html = bar(false);
  await context.route(ORIGIN + '/**', (route) => route.fulfill({ contentType: 'text/html', body: html }));
  const p = await context.newPage();
  await audit.openRoute(p, '/');
  await p.keyboard.press('Tab');
  assert.equal(await p.evaluate(() => document.activeElement?.id), 'page-btn', 'Tab skips the band copy of the head buttons before the title collapses');
  html = bar(true);
  await audit.openRoute(p, '/');
  await p.keyboard.press('Tab');
  assert.equal(await p.evaluate(() => document.activeElement?.id), 'copy', 'collapsed, the band copy takes the focus');
  await context.close();
}

// The toast region without toasts (only its two live regions) has no box that moves: a footer
// that grows above the tab bar (a hint line) shifts nothing; a toast shown
// there moves with it (the test sees a shift)
{
  const toastCss = readFileSync(join(sources, 'toast', 'toast.css'), 'utf8');
  const shell = (toast) => page('light', `<p>Inhalt</p>`).replace('</style>', `${toastCss}</style>`).replace('</main>', `</main>
<div class="toast-region ds-toasts" popover="manual"><div class="toast-live" role="status" aria-atomic="true"></div><div class="toast-live" role="alert" aria-atomic="true"></div>${toast ? '<div class="ds-toast" data-tone="info"><span>Gespeichert</span></div>' : ''}</div>
<script>document.querySelector('.toast-region').showPopover();</script>`);
  const grow = (p) => p.evaluate(() => document.documentElement.style.setProperty('--shell-footer-height', '60px'));
  const shifts = async (html) => {
    const context = await browser.newContext({ ...audit.phoneContextOptions(audit.PHONE_VIEWPORTS[0]), baseURL: ORIGIN });
    await context.route(ORIGIN + '/**', (route) => route.fulfill({ contentType: 'text/html', body: html }));
    const p = await context.newPage();
    await audit.installLayoutShiftObserver(p);
    await audit.openRoute(p, '/');
    const box = await p.evaluate(() => { const r = document.querySelector('.toast-region').getBoundingClientRect(); return r.width * r.height; });
    const f = (await audit.auditPage(p, { axe: false, refetch: grow, refetchWindowMs: 500 })).filter((x) => x.check === 'layout-shift');
    await context.close();
    return { box, f };
  };
  const empty = await shifts(shell(false));
  assert.deepEqual(empty.f, [], `a footer that grows over an empty toast region: no layout shift\n${audit.formatFindings(empty.f)}`);
  assert.equal(empty.box, 0, 'an empty toast region has no area');
  const shown = await shifts(shell(true));
  assert.ok(shown.f.length > 0, 'a shown toast moves with the footer (the test can see a shift)');
}

// Filled Initials keep 4.5:1 in every lab brand, light and dark: the module's own pair (a data
// colour with its -on letters, shaded darker) and a light tint with dark letters (a directory
// face, shaded lighter, not darker)
{
  // The lab's brands where the checkout has them (the CI's browser stage copies only the module
  // sources: there the module's own defaults)
  const brandFile = resolve(sources, '..', '..', 'examples', 'design-lab', 'src', 'brand.css');
  const brandCss = existsSync(brandFile) ? readFileSync(brandFile, 'utf8') : '';
  const faces = [];
  for (let n = 0; n <= 8; n++) {
    faces.push(`<span class="ds-initials ds-initials--filled" data-case="data-${n}" style="--ds-initials-bg: var(--ds-color-data-${n}); --ds-initials-fg: var(--ds-color-data-${n}-on)">AB</span>`);
    faces.push(`<span class="ds-initials ds-initials--filled" data-case="tint-${n}" style="--ds-initials-bg: color-mix(in srgb, var(--ds-color-data-${n}) var(--ds-alpha-12), var(--ds-color-bg-surface)); --ds-initials-fg: color-mix(in srgb, var(--ds-color-data-${n}-text) var(--ds-alpha-72), var(--ds-color-text))">AB</span>`);
  }
  const context = await browser.newContext({ ...audit.phoneContextOptions(audit.PHONE_VIEWPORTS[1]), baseURL: ORIGIN });
  const low = [];
  for (const brand of brandCss ? ['paper', 'finance', 'omni', 'acme'] : ['default']) {
    for (const theme of ['light', 'dark']) {
      const html = page(theme, faces.join('')).replace('</style>', `${brandCss}</style>`).replace('<html lang="de"', `<html lang="de" data-brand="${brand}"`);
      await context.route(ORIGIN + '/**', (route) => route.fulfill({ contentType: 'text/html', body: html }));
      const p = await context.newPage();
      await p.goto(ORIGIN + '/');
      const ratios = await p.evaluate(() => {
        const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        const rgb = (c) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3); };
        const lum = (c) => { const [r, g, b] = rgb(c).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        return [...document.querySelectorAll('[data-case]')].map((e) => {
          const s = getComputedStyle(e);
          const [a, b] = [lum(s.color), lum(s.backgroundColor)].sort((x, y) => y - x);
          return [e.dataset.case, (a + 0.05) / (b + 0.05)];
        });
      });
      await p.close();
      await context.unroute(ORIGIN + '/**');
      for (const [name, ratio] of ratios) if (ratio < 4.5) low.push(`${brand} ${theme} ${name}: ${ratio.toFixed(2)}:1`);
    }
  }
  await context.close();
  assert.deepEqual(low, [], `filled Initials below 4.5:1:\n${low.join('\n')}`);
}

await browser.close();
