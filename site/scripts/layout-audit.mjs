#!/usr/bin/env node
// The built site (dist/) judged like a designer would at a glance, in Chromium (and WebKit with
// LAYOUT_ENGINES=chromium,webkit): every page at 320, 390, 744 and 1440 (light; 390 and 1440 also
// dark; 390 also in every other brand), the example frames at 390, and the open states (pages
// sheet, search with results, the agent menu, the playground's controls).
//
// The module's own phone audit (phone-audit + design-audit: text overflow, tap targets, overlap,
// text inset, contrast, small text, torn labels, glued text …) runs on every view, plus the
// site's checks:
//   pill-inset      text in a chip, badge, pill, tag, button or segment closer than 6 px to its
//                   side, or its inline (> 2 px) or block (> 2 px) air uneven
//   clipped         text cut off by its box (scrollWidth over clientWidth): an ellipsis where the
//                   element does not mean to truncate (TRUNCATES), or a hard clip
//   orphan          a short label (button, chip, tab, nav entry, table head, heading) whose last
//                   line holds one word
//   under-icon      a label that wrapped below its own icon
//   word-break      a word torn across two lines (no hyphen; auto hyphenation in German counts as one), in prose and code too
//   page-scroll     the page scrolls sideways
//   uneven-gap      siblings of one kind on one line (chips, buttons, tags) with gaps that differ
//
// `node scripts/layout-audit.mjs [slug …]`; LAYOUT_GATE=1 (in `pnpm check`) runs 390 light only and fails only on
// broken text or boxes (HARD), LAYOUT_FULL=1 runs every brand at every width;
// LAYOUT_SHOTS=<dir> saves a full-page screenshot of each view; LAYOUT_JSON=<file> the findings.
// Without a Chromium for Playwright it says so and passes, unless SITE_BROWSER=required.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './lib/static-server.mjs';
// The audits are TypeScript: a Node without type stripping (the CI image's Debian Node 20) skips,
// like a missing Playwright does; SITE_BROWSER=required makes it fail.
if (!process.features?.typescript) {
  if (process.env.SITE_BROWSER === 'required') { console.error('layout-audit: this Node cannot load .ts'); process.exit(1); }
  console.log(`layout-audit: Node ${process.version} cannot load .ts; skipped`); process.exit(0);
}
const { auditPage, installLayoutShiftObserver, settle } = await import('../../frontendregistry/sources/phone-audit/phone-audit.ts');
const { designAudit } = await import('../../frontendregistry/sources/design/design-audit.ts');

const site = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const base = process.env.SITE_BASE ?? '/app-foundation/';
const nav = JSON.parse(readFileSync(join(site, 'src', 'generated', 'nav.json'), 'utf8'));
const only = process.argv.slice(2);
// The section overviews (components/ …) too: the sections with more than one page
const sectionPages = nav.sections.map((s) => s.id).filter((id) => nav.pages.filter((p) => p.section === id).length > 1);
const slugs = only.length ? only : ['', ...sectionPages, ...nav.pages.map((p) => p.slug)];
const engines = (process.env.LAYOUT_ENGINES ?? 'chromium').split(',');
const full = process.env.LAYOUT_FULL === '1';
const gate = process.env.LAYOUT_GATE === '1';
// What fails the gate: text or boxes that are visibly broken. The rest is reported for review.
const HARD = new Set(['ds-overlap', 'page-overflow', 'page-scroll', 'wide-element', 'word-break', 'clipped', 'text-overflow', 'ds-segment-cut', 'ds-table-reach', 'escapes-box']);
const shots = process.env.LAYOUT_SHOTS;
const BRANDS = ['finance', 'paper', 'omni', 'acme'];

// Elements that truncate on purpose (one line with an ellipsis, the full text elsewhere)
const TRUNCATES = '.ds-row__title--clip, .docs-results__path, .ds-media__name, .ds-field__value--clip, [data-truncate], [data-kind="dont"] *';
// (a don't may show the defect on purpose, as seven tabs cut their labels)
// What the site's own checks leave out: read-out-only text, the colour specimens, code that scrolls
const SKIP = '.docs-thumb, .docs-thumb *, .docs-marquee, .docs-marquee *, .docs-sr, .ds-sr, [aria-hidden="true"], .docs-swatch__chip, .docs-typescale__sample, .docs-vtype__sample, .docs-vfloor__sample, script, style, template, dialog:not([open])';

/** A view: a width, theme and brand, the slugs and the state to open. */
function views() {
  const out = [];
  const add = (width, theme, brand, list) => out.push({ width, theme, brand, slugs: list });
  // The gate in `pnpm check`: the main phone width only, every page and state
  if (gate) { add(390, 'light', 'finance', slugs); return out; }
  for (const w of [320, 390, 744, 1440]) add(w, 'light', 'finance', slugs);
  add(390, 'dark', 'finance', slugs);
  add(1440, 'dark', 'finance', slugs);
  for (const b of BRANDS.slice(1)) {
    if (full) { for (const w of [320, 390, 744, 1440]) for (const t of ['light', 'dark']) add(w, t, b, slugs); }
    else add(390, b === 'omni' ? 'dark' : 'light', b, slugs);
  }
  return out;
}

/** Open states: each runs on a loaded page, returns the selector the audit looks at (or null: the whole page). */
const STATES = [
  { name: 'pages-sheet', slug: 'components/button', maxWidth: 899, run: async (p) => { await p.click('.docs-menu-btn'); await p.waitForSelector('.docs-menu-sheet [aria-current="page"]'); } },
  { name: 'menu-section', slug: 'components/button', maxWidth: 899, run: async (p) => { await p.click('.docs-menu-btn'); await p.click('.docs-menu-chip:has-text("Foundations")'); await p.waitForSelector('.docs-menu-pages[data-dir]'); } },
  { name: 'search-start', slug: 'components/button', run: async (p) => { await p.click('.docs-search-btn'); await p.waitForSelector('.docs-results li[role="option"]'); } },
  { name: 'section-filter', slug: 'components', run: async (p) => { await p.fill('.docs-section__tools input', 'feld'); await p.waitForTimeout(200); } },
  { name: 'search', slug: '', run: async (p) => { await p.click('.docs-search-btn'); await p.keyboard.type('chip'); await p.waitForSelector('.docs-results li'); } },
  { name: 'search-empty', slug: '', run: async (p) => { await p.click('.docs-search-btn'); await p.keyboard.type('zzzqx'); await p.waitForTimeout(300); } },
  { name: 'agent-menu', slug: 'components/chips', run: async (p) => { await p.click('.docs-split__more'); await p.waitForSelector('[role="menu"]'); } },
  { name: 'playground', slug: 'components/button', run: async (p) => {
    // Every choice of every segment in the playground, one after the other; the audit sees the last
    for (const seg of await p.$$('.docs-playground .ds-segment')) for (const opt of await seg.$$('[role="radio"], button')) await opt.click().catch(() => {});
  } },
];

function siteRules({ skip, truncates }) {
  const out = [];
  const add = (check, el, detail, text) => out.push({ check, selector: name(el), text: (text ?? el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 50), detail });
  function name(el) {
    const parts = [];
    for (let n = el; n && n !== document.body && parts.length < 3; n = n.parentElement) {
      const cls = typeof n.className === 'string' ? n.className.trim().split(/\s+/).filter(Boolean).slice(0, 2) : [];
      parts.unshift(n.tagName.toLowerCase() + cls.map((c) => '.' + c).join(''));
    }
    return parts.join(' > ');
  }
  const shown = (el) => {
    if (el.closest(skip)) return null;
    if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return null;
    const r = el.getBoundingClientRect();
    return r.width >= 1 && r.height >= 1 ? r : null;
  };
  const textRects = (el) => {
    const rects = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim() || n.parentElement.closest(skip)) continue;
      const pe = n.parentElement;
      if (!pe.checkVisibility({ visibilityProperty: true })) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) if (r.width > 0.5 && r.height > 0.5) rects.push(r);
    }
    return rects;
  };
  const union = (rects) => rects.reduce((u, r) => ({ left: Math.min(u.left, r.left), right: Math.max(u.right, r.right), top: Math.min(u.top, r.top), bottom: Math.max(u.bottom, r.bottom) }), { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity });
  const lines = (rects) => {
    const tops = [];
    for (const r of [...rects].sort((a, b) => a.top - b.top)) if (!tops.some((t) => Math.abs(t - (r.top + r.height / 2)) < r.height / 2)) tops.push(r.top + r.height / 2);
    return tops.length;
  };
  const page = getComputedStyle(document.body).backgroundColor;
  const boxed = (s) => {
    const bg = s.backgroundColor;
    const filled = bg && bg !== page && !/rgba\([^)]*,\s*0\)$/.test(bg) && !/\/\s*0\)$/.test(bg) && bg !== 'transparent';
    const framed = parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none' && parseFloat(s.borderLeftWidth) > 0;
    const ring = s.boxShadow !== 'none' && /\b0px 0px 0px [1-9]/.test(s.boxShadow);
    return filled || framed || ring;
  };

  // page-scroll
  if (document.documentElement.scrollWidth > window.innerWidth + 1) {
    out.push({ check: 'page-scroll', detail: `page ${document.documentElement.scrollWidth} px wide in a ${window.innerWidth} px window` });
  }

  const PILLS = '.ds-chip, .ds-badge, .ds-tag, .ds-pill, .ds-btn, .ds-button, button, .ds-segment__option, .ds-status, [class*="badge"], [class*="pill"], [class*="chip"]:not(.ds-ichip), kbd, .docs-version, .docs-status, .ds-tabs__tab, .ds-menu__item, .ds-textaction';
  for (const el of document.querySelectorAll(PILLS)) {
    const r = shown(el);
    if (!r || r.height > 120 || el.matches('.ds-ichip, .ds-avatar, input, select, textarea')) continue;
    const s = getComputedStyle(el);
    if (!boxed(s)) continue;
    const rects = textRects(el);
    if (!rects.length) continue;
    const t = union(rects);
    // Content edges: text and its icons (svg) together
    const icons = [...el.querySelectorAll('svg, img')].filter((i) => !i.closest(skip)).map((i) => i.getBoundingClientRect()).filter((i) => i.width > 1);
    const c = union([...rects, ...icons]);
    const left = c.left - r.left, right = r.right - c.right, top = t.top - r.top, bottom = r.bottom - t.bottom;
    const round = parseFloat(s.borderTopLeftRadius) >= r.height / 2 - 1;
    const min = round ? 8 : 6;
    if (Math.min(left, right) < min - 0.5) add('pill-inset', el, `text ${left.toFixed(1)}/${right.toFixed(1)} px from the sides (floor ${min})`);
    else if (Math.abs(left - right) > 2.5 && Math.max(left, right) < 28 && s.textAlign !== 'left' && s.textAlign !== 'start' && s.justifyContent !== 'flex-start' && s.justifyContent !== 'start' && s.justifyContent !== 'space-between') add('pill-inset', el, `uneven inline air ${left.toFixed(1)} left, ${right.toFixed(1)} right`);
    // Block air only where the text is the content: a tile with an icon above its label is laid out that way
    const iconAbove = [...el.querySelectorAll('svg, img')].map((i) => i.getBoundingClientRect()).some((i) => i.width > 1 && i.bottom <= t.top + 1);
    if (lines(rects) === 1 && !iconAbove && Math.abs(top - bottom) > 2.5) add('pill-inset', el, `uneven block air ${top.toFixed(1)} top, ${bottom.toFixed(1)} bottom`);
  }

  // escapes-box: a filled or framed element that sticks out of the filled or framed box it sits in
  for (const el of document.querySelectorAll('.docs-main *, .ds-sheet *, .docs-frame *')) {
    const s = getComputedStyle(el);
    if (s.position === 'absolute' || s.position === 'fixed' || !boxed(s)) continue;
    const r = shown(el);
    if (!r) continue;
    let box = el.parentElement;
    while (box && box !== document.body) {
      const bs = getComputedStyle(box);
      if (bs.overflowX !== 'visible' || bs.position === 'fixed') { box = null; break; }
      if (boxed(bs)) break;
      box = box.parentElement;
    }
    if (!box || box === document.body) continue;
    const b = box.getBoundingClientRect();
    const past = Math.max(b.left - r.left, r.right - b.right, b.top - r.top, r.bottom - b.bottom);
    if (past > 1.5) add('escapes-box', el, `${past.toFixed(0)} px outside its box ${name(box).split(' > ').pop()}`);
  }

  // clipped and ellipsis
  for (const el of document.querySelectorAll('body *')) {
    if (el.children.length > 4 || el.matches('pre, pre *, code, textarea, input, select, svg, svg *, iframe, img, .docs-table-wrap, .ds-table-wrap, [data-ds-scroll], .docs-code, .docs-code *')) continue;
    const s = getComputedStyle(el);
    const ellipsis = s.textOverflow === 'ellipsis';
    const clamp = s.webkitLineClamp && s.webkitLineClamp !== 'none';
    if (!ellipsis && !clamp && s.overflowX === 'visible' && s.overflowY === 'visible') continue;
    if (s.overflowX === 'auto' || s.overflowX === 'scroll') continue;
    const r = shown(el);
    if (!r || !el.textContent.trim()) continue;
    // Visually hidden on purpose (a screen reader's text, as RAC's calendar heading): clipped by design
    if (el.clientWidth <= 1 && el.clientHeight <= 1) continue;
    const over = el.scrollWidth > el.clientWidth + 1 || (clamp && el.scrollHeight > el.clientHeight + 1);
    if (!over) continue;
    if (!textRects(el).length) continue;
    if (el.closest(truncates)) continue;
    add('clipped', el, ellipsis ? `ellipsis cuts the text (${el.scrollWidth} in ${el.clientWidth})` : clamp ? 'line clamp cuts the text' : `text clipped (${el.scrollWidth} in ${el.clientWidth})`);
  }

  // orphan and under-icon: short labels
  const LABELS = 'button, .ds-btn, .ds-chip, .ds-badge, .ds-tag, .ds-segment__option, .ds-tabs__tab, .ds-tab, th, .docs-nav a, .docs-toc a, .ds-menu__item, .ds-textaction, .docs-pager a, h1, h2, h3, h4, .ds-row__title, label, dt, .docs-entry__title, .ds-option, .ds-tile__title, a.ds-btn';
  for (const el of document.querySelectorAll(LABELS)) {
    const r = shown(el);
    if (!r) continue;
    const rects = textRects(el);
    if (rects.length < 2) continue;
    const text = el.textContent.trim().replace(/\s+/g, ' ');
    const words = text.split(' ');
    const n = lines(rects);
    if (n < 2) continue;
    const heading = /^H[1-4]$/.test(el.tagName);
    if (words.length <= (heading ? 12 : 8)) {
      // The words on the last line: the text nodes' rects on the lowest line
      const bottom = Math.max(...rects.map((x) => x.top));
      const last = rects.filter((x) => Math.abs(x.top - bottom) < 2);
      const range = document.createRange();
      let lastText = '';
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        for (let i = 0; i < t.length; i++) {
          range.setStart(t, i); range.setEnd(t, i + 1);
          const cr = range.getClientRects()[0];
          if (cr && Math.abs(cr.top - bottom) < 2) lastText += t.data[i];
        }
      }
      const lastWords = lastText.trim().split(/\s+/).filter(Boolean);
      if (last.length && lastWords.length === 1 && words.length > 3 && !el.matches('.ds-row')) add('orphan', el, `${n} lines, the last holds only "${lastWords[0]}"`, text);
    }
    const icon = [...el.querySelectorAll(':scope > svg, :scope > .ds-i, :scope > span > svg')].map((i) => i.getBoundingClientRect()).find((i) => i.width > 1);
    // Only a label that started beside its icon and wrapped under it; a label set under its icon starts there
    if (icon && rects[0].top < icon.bottom - 1 && rects.some((x) => x.top >= icon.bottom - 1 && x.left < icon.right)) add('under-icon', el, 'the label wrapped below its icon', text);
  }

  // word-break: a word torn across lines
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const seen = new Set();
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    const el = t.parentElement;
    if (!el || seen.has(el) || !t.data.trim() || el.closest(skip) || el.closest('pre')) continue;
    if (!el.checkVisibility({ visibilityProperty: true })) continue;
    const re = /[^\s­-]{4,}/g;
    for (let m = re.exec(t.data); m; m = re.exec(t.data)) {
      range.setStart(t, m.index); range.setEnd(t, m.index + m[0].length);
      const rects = [...range.getClientRects()].filter((x) => x.width > 0.5);
      if (rects.length > 1 && lines(rects) > 1) {
        // Find where the line changes: a break between two letters or digits tears a word; a break
        // after punctuation ("(optional)", a tag, a comma in code) is a legitimate place to wrap
        let at = -1, top = null;
        for (let i = 0; i < m[0].length; i++) {
          range.setStart(t, m.index + i); range.setEnd(t, m.index + i + 1);
          const r = range.getBoundingClientRect();
          if (r.width < 0.5) continue;
          if (top === null) top = r.top; else if (r.top > top + 2) { at = i; break; }
        }
        if (at < 1 || !/[\p{L}\p{N}]/u.test(m[0][at - 1]) || !/[\p{L}\p{N}]/u.test(m[0][at])) continue;
        // Hyphenation in a language the browser knows draws a hyphen at the break (lang="de": "Strom-rechnung")
        const hy = getComputedStyle(el);
        if ((hy.hyphens === 'auto' || hy.webkitHyphens === 'auto') && el.closest('[lang]')?.getAttribute('lang') !== 'en') continue;
        seen.add(el);
        add('word-break', el, `"${m[0].slice(0, 30)}" torn across lines`, m[0]);
        break;
      }
    }
  }

  // uneven-gap: same-kind siblings on one line in a flex or grid row
  for (const parent of document.querySelectorAll('body *')) {
    const s = getComputedStyle(parent);
    if (!/flex|grid/.test(s.display) || parent.children.length < 3 || parent.closest(skip)) continue;
    const kids = [...parent.children].filter((k) => k.checkVisibility() && getComputedStyle(k).position !== 'absolute');
    const byLine = new Map();
    for (const k of kids) {
      const r = k.getBoundingClientRect();
      if (r.width < 1) continue;
      const key = `${k.tagName}.${k.className}|${Math.round(r.top)}`;
      if (!byLine.has(key)) byLine.set(key, []);
      byLine.get(key).push(r);
    }
    for (const [key, rs] of byLine) {
      if (rs.length < 3) continue;
      rs.sort((a, b) => a.left - b.left);
      const gaps = rs.slice(1).map((r, i) => r.left - rs[i].right);
      if (gaps.some((g) => g < -0.5)) continue;
      const spread = Math.max(...gaps) - Math.min(...gaps);
      if (spread > 1.5 && s.justifyContent !== 'space-between' && s.justifyContent !== 'space-around' && s.justifyContent !== 'space-evenly') add('uneven-gap', parent, `gaps ${gaps.map((g) => g.toFixed(1)).join(', ')} between ${key.split('|')[0]}`, '');
    }
  }
  return out;
}

// The module's audit, for a docs page: the site is no app shell (no tab bar, no .app-shell-main)
const audit = designAudit({
  // Inline code in running text is a text style, not a pill: its 6 px side air is checked by the site's own rule
  ignore: '.docs-thumb, .docs-marquee, .docs-tile__art, .docs-card__screen, .docs-split__label, .docs-swatch__chip, .docs-sr, .docs-typescale__sample, .docs-vtype__sample, .docs-vfloor__sample, .docs-skip, [data-kind="dont"] *, :is(.docs-prose, .docs-pair, .docs-agents, .docs-table, .docs-changes, .docs-example__desc, .docs-props, .docs-rule) code',
  scroller: 'html',
  axe: false,
  skip: ['axe', 'sideways-pan', 'covered-target', 'layout-shift', 'autofocus', 'nav-on-focus', 'ds-page-margin', 'ds-desktop-block', 'cls'],
});

let launch;
try {
  launch = await import('playwright');
} catch (err) {
  if (process.env.SITE_BROWSER === 'required') { console.error(`layout-audit: no Playwright (${err.message})`); process.exit(1); }
  console.log('layout-audit: no Playwright; skipped'); process.exit(0);
}
const server = await startServer({ port: 0, base });
const origin = `http://127.0.0.1:${server.address().port}`;
const urlOf = (slug) => `${origin}${base}${slug ? `${slug}/` : ''}`;
const findings = [];
if (shots) mkdirSync(shots, { recursive: true });

// Findings reviewed and kept on purpose (report-only checks): each with the reason, so the report
// lists what still needs a look. A finding is left out when its check matches and every given
// field (selector, text, page) does.
const INTENDED = [
  // The pager's labels stand under their arrow (direction, then the page and its section)
  { check: 'under-icon', selector: /docs-pager__(prev|next)/ },
  { check: 'orphan', selector: /docs-pager__(prev|next)/ },
  // Measurement pills and labels of the foundation charts (ratios, redline keys, curves): read-outs, not controls
  { check: 'ds-text-inset', selector: /docs-vratio|docs-ratio|docs-vred__key|docs-vease/ },
  // Inline code is a text style (6 px, 4 px in the spacing scale's narrow column), not a pill
  { check: 'ds-text-inset', selector: /(^|> )code$/ },
  // The contrast matrix scrolls sideways under its sticky first column (headers meet that column's edge)
  { check: 'ds-text-inset', page: /^\/foundations\/colour$/, selector: /(^|> )(th|div\.docs-table-wrap)$/ },
  // The icon tiles' names break into camelCase pieces (arrow|Up), a piece per line where narrow
  { check: 'ds-text-inset', page: /^\/foundations\/icons$/, selector: /(^|> )button$/ },
  { check: 'ds-glued-text', text: /^[a-z]+\|[A-Z][A-Za-z]*$/ },
  // The shell's do/don't: seven tabs that cut and crowd their labels on purpose
  { check: 'ds-glued-text', page: /^\/components\/shell$/, text: /^Eingang\|Mappen$/ },
  // The examples' width switch: the track's own tone and the icons part the options (no hairlines)
  { check: 'ds-segment-parts', text: /^Width of / },
  // A choice card's picture (an emoji) stands above its word; a count badge is a circle round one digit
  { check: 'pill-inset', selector: /button\.ds-choice$/ },
  { check: 'pill-inset', selector: /ds-badge|nav-badge/, text: /^\d$/ },
  // The icon sizes stand in groups (a wider gap between two sizes)
  { check: 'uneven-gap', page: /^\/foundations\/icons$/, selector: /docs-vtiles__sizes/ },
  // The pages sheet's section chips scroll sideways in the sheet: a chip row
  { check: 'ds-overlay-scroll', selector: /docs-menu-sections/ },
];
const intended = (f) => INTENDED.some((i) => i.check === f.check && (!i.selector || i.selector.test(f.selector ?? '')) && (!i.text || i.text.test(f.text ?? '')) && (!i.page || i.page.test(f.page ?? '')));

// The views' base findings, so an open state reports only what it adds
const baseKeys = new Set();
const keyOf = (w, f) => `${w.engine}|${w.width}|${w.theme}|${w.brand}|${f.check}|${f.selector ?? ''}|${f.text ?? ''}`;
async function look(page, where, touch) {
  // A component page's views (tabs): all of them shown at once, so every view is looked at
  if (!where.state) await page.evaluate(() => { for (const p of document.querySelectorAll('[data-docs-panel][hidden]')) p.hidden = false; }).catch(() => {});
  const options = touch ? audit : { ...audit, minTarget: 24, minInputFont: 0 };
  const found = [...await auditPage(page, options), ...await page.evaluate(siteRules, { skip: SKIP, truncates: TRUNCATES })];
  for (const f of found) {
    if (intended({ ...where, ...f })) continue;
    const key = keyOf(where, f);
    if (!where.state) baseKeys.add(key);
    // A menu or sheet floats over the page by design
    else if (baseKeys.has(key) || f.check === 'ds-overlap') continue;
    findings.push({ ...where, ...f });
  }
}

let loads = 0;
try {
  for (const engineName of engines) {
    let browser;
    try { browser = await launch[engineName].launch(); } catch (err) {
      const msg = `layout-audit: no ${engineName} for Playwright (${String(err.message).split('\n')[0]})`;
      if (process.env.SITE_BROWSER === 'required') { console.error(msg); process.exit(1); }
      console.log(`${msg}; skipped`); continue;
    }
    for (const v of views()) {
      const phone = v.width < 900;
      const context = await browser.newContext({ viewport: { width: v.width, height: v.width < 600 ? 844 : v.width < 1000 ? 1133 : 900 }, ...(engineName !== 'firefox' && phone ? { isMobile: engineName === 'chromium', hasTouch: true } : {}), colorScheme: v.theme, deviceScaleFactor: 1 });
      await context.addInitScript(([theme]) => { try { localStorage.setItem('docs.theme', theme); } catch { /* */ } }, [v.theme]);
      // The brand through the switch once (it applies and stores the brand's presets)
      if (v.brand !== 'finance') {
        const p = await context.newPage();
        await p.goto(urlOf(''), { waitUntil: 'networkidle' });
        // The home page's brand switch (visible at every width) applies and stores the brand's presets
        await p.click(`.docs-brandcard[data-brand-card="${v.brand}"]`);
        await p.close();
      }
      for (const slug of v.slugs) {
        const page = await context.newPage();
        await installLayoutShiftObserver(page);
        await page.goto(urlOf(slug), { waitUntil: 'domcontentloaded' });
        await settle(page);
        const where = { engine: engineName, width: v.width, theme: v.theme, brand: v.brand, page: `/${slug}`, state: '' };
        await look(page, where, phone);
        loads++;
        if (shots) await page.screenshot({ path: join(shots, `${engineName}-${v.width}-${v.theme}-${v.brand}-${slug.replace(/\//g, '_') || 'home'}.png`), fullPage: true });
        await page.close();
      }
      // The open states, in the first brand's light and dark views
      if (v.brand === 'finance') for (const st of STATES) {
        if (only.length && !only.includes(st.slug)) continue;
        if (st.maxWidth && v.width > st.maxWidth) continue;
        const page = await context.newPage();
        await page.goto(urlOf(st.slug), { waitUntil: 'networkidle' });
        await settle(page);
        try { await st.run(page); await settle(page); } catch (err) { findings.push({ engine: engineName, width: v.width, theme: v.theme, brand: v.brand, page: `/${st.slug}`, state: st.name, check: 'state', detail: `could not open: ${String(err.message).split('\n')[0]}` }); await page.close(); continue; }
        await look(page, { engine: engineName, width: v.width, theme: v.theme, brand: v.brand, page: `/${st.slug}`, state: st.name }, phone);
        if (shots) await page.screenshot({ path: join(shots, `${engineName}-${v.width}-${v.theme}-${v.brand}-state-${st.name}.png`) });
        await page.close();
      }
      await context.close();
    }
    await browser.close();
  }
} finally {
  server.close();
}

if (process.env.LAYOUT_JSON) writeFileSync(process.env.LAYOUT_JSON, JSON.stringify(findings, null, 1));
// One line per problem and element, with the views it shows in
const grouped = new Map();
for (const f of findings) {
  const key = `${f.check} ${f.page}${f.state ? ` [${f.state}]` : ''} ${f.selector ?? ''} "${f.text ?? ''}"`;
  if (!grouped.has(key)) grouped.set(key, { f, views: new Set() });
  grouped.get(key).views.add(`${f.engine === 'chromium' ? '' : `${f.engine} `}${f.width}${f.theme === 'dark' ? 'd' : ''}${f.brand === 'finance' ? '' : ` ${f.brand}`}`);
}
const counts = {};
for (const { f } of grouped.values()) counts[f.check] = (counts[f.check] ?? 0) + 1;
if (grouped.size) {
  // Broken text or boxes (what fails the gate) first, then what is only reported
  const entries = [...grouped.entries()].sort(([, a], [, b]) => Number(HARD.has(b.f.check)) - Number(HARD.has(a.f.check)));
  const lines = entries.map(([k, { f, views }]) => `${HARD.has(f.check) ? 'HARD ' : ''}${k}: ${f.detail} (${[...views].join(', ')})`);
  console.error(`layout-audit: ${grouped.size} problem(s) in ${loads} page loads (${Object.entries(counts).map(([c, n]) => `${c} ${n}`).join(', ')})\n  ${lines.slice(0, Number(process.env.SHOW ?? 120)).join('\n  ')}`);
  const hard = [...grouped.values()].filter(({ f }) => HARD.has(f.check)).length;
  if (gate && hard) console.error(`layout-audit gate: ${hard} broken text or box finding(s), marked HARD above`);
  if (gate && !hard) { console.log(`layout-audit gate: no broken text or boxes (${grouped.size} finding(s) to review)`); process.exit(0); }
  process.exit(1);
}
console.log(`layout-audit: ${loads} page loads (${engines.join(', ')}; 320/390/744/1440, light/dark, ${full ? 'every brand at every width' : 'each brand at 390'}) and ${STATES.length} open states: nothing found`);
