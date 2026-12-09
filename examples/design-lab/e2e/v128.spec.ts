// The fixes of v1.28.0 (fundament register F168-F175): a top bar that mounts with its page reads
// no layout in the commit, an app list's missing icon without a console error, the full swipe at
// half the row, a swiping row that keeps its ground while it springs back, a red trend pill at
// 4.5:1 on every ground, and room for a deep shadow in the module's own scrollers and clips.
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { auditPage, formatFindings, installLayoutShiftObserver, settle } from './foundation/phone-audit.ts';
import { designAudit } from './foundation/design-audit.ts';

async function open(page: Page, query: string, store: Record<string, string> = {}) {
  if (Object.keys(store).length) await page.addInitScript((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, store);
  await page.goto(`./?${query}`);
  await page.waitForSelector('.app-shell-main');
}
const width = (page: Page) => page.viewportSize()?.width ?? 0;
const touch = (info: TestInfo) => Boolean(info.project.use.hasTouch);

test('top bar: a bar that mounts with its page reads no layout in the navigation task (F168)', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __f168: { armed: boolean; reads: string[] } };
    w.__f168 = { armed: false, reads: [] };
    const rect = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function (this: Element) {
      if (w.__f168.armed && this.closest('.ds-topbar__bar')) w.__f168.reads.push(this.className || this.tagName);
      return rect.call(this);
    };
    const range = Range.prototype.getBoundingClientRect;
    Range.prototype.getBoundingClientRect = function (this: Range) {
      const at = this.startContainer instanceof Element ? this.startContainer : this.startContainer.parentElement;
      if (w.__f168.armed && at?.closest('.ds-topbar__bar')) w.__f168.reads.push('range');
      return range.call(this);
    };
    const style = window.getComputedStyle;
    window.getComputedStyle = function (el: Element, pseudo?: string | null) {
      if (w.__f168.armed && el.closest?.('.ds-topbar__bar')) w.__f168.reads.push('style:' + (el.className || el.tagName));
      return style.call(window, el, pseudo);
    } as typeof window.getComputedStyle;
    // From the tap until the next frame's animation callbacks: the navigation's task (the commit
    // and its layout effects), before the frame's own layout
    addEventListener('click', () => {
      w.__f168.armed = true;
      requestAnimationFrame(() => { w.__f168.armed = false; });
    }, true);
  });
  // "Zustände" has a page top bar of its own (PageTopBar); Home the shell's TopBar: a new bar
  await open(page, 'brand=paper&route=states&theme=light');
  await page.waitForTimeout(300);
  // The bar of this page, marked: after the tap a new one must stand there
  await page.locator('.ds-topbar__bar').first().evaluate((b) => { (b as HTMLElement & { __old?: boolean }).__old = true; });
  if (width(page) < 900) await page.locator('.ds-tabbar .ds-tab').first().click();
  else await page.locator('.ds-sidebar__scroll :is(a, button)').first().click();
  await expect(page).toHaveURL(/route=home/);
  await expect(page.locator('.ds-largetitle')).toBeVisible();
  await page.waitForTimeout(200);
  const seen = await page.evaluate(() => (window as unknown as { __f168: { reads: string[] } }).__f168.reads);
  expect(seen, 'layout read of the new top bar in the navigation task').toEqual([]);
  expect(await page.locator('.ds-topbar__bar').first().evaluate((b) => Boolean((b as HTMLElement & { __old?: boolean }).__old)), 'a new bar mounted').toBe(false);
  // The probe sees reads at all: armed by hand, the bar's own measuring is recorded
  const probe = await page.evaluate(() => new Promise<number>((done) => {
    const w = window as unknown as { __f168: { armed: boolean; reads: string[] } };
    w.__f168.armed = true;
    document.querySelector('.ds-topbar__bar')!.getBoundingClientRect();
    w.__f168.armed = false;
    done(w.__f168.reads.length);
  }));
  expect(probe, 'the probe records a read').toBeGreaterThan(0);
  // The bar is still measured, in the coming frame
  await expect.poll(() => page.locator('.ds-topbar__bar').first().evaluate((b) => (b as HTMLElement).style.getPropertyValue('--ds-topbar-need'))).not.toBe('');
});

test('app icon: "no icon" (204) shows the fallback without a console error, a 404 logs one (F169)', async ({ page }, info) => {
  const messages: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') messages.push(`${m.type()}: ${m.text()}`); });
  page.on('requestfailed', (r) => messages.push(`failed: ${r.url()}`));
  // As appicon.Serve answers: 204 without a body when the app has no icon
  await page.route('**/api/v1/apps/none/icon', (r) => r.fulfill({ status: 204, headers: { 'cache-control': 'private, max-age=300' } }));
  await page.route('**/api/v1/apps/missing/icon', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{"error":"no icon"}' }));
  await open(page, 'brand=paper&route=home&theme=light');
  await page.waitForTimeout(300);
  messages.length = 0;
  const load = (key: string) => page.evaluate((k) => new Promise<string>((done) => {
    const img = new Image();
    img.onload = () => done('load');
    img.onerror = () => done('error');
    img.src = `api/v1/apps/${k}/icon`;
    document.body.append(img);
  }), key);
  // The picture fails (LogoTile switches to its fallback on the error event) …
  expect(await load('none')).toBe('error');
  await page.waitForTimeout(300);
  // … and nothing is logged
  expect(messages, 'console after a 204').toEqual([]);
  // The old answer: the same failure, but a console error (Chromium names the status)
  if (info.project.name === 'desktop-chromium-1440') {
    expect(await load('missing')).toBe('error');
    await expect.poll(() => messages.some((m) => m.includes('404'))).toBe(true);
  }
});

// ---------------------------------------------------------------- swipe

const touchOnly = (page: Page) => page.evaluate(() => navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches);
/** A synthetic finger on the kit's task row: down, moves to `dx` in steps, up (unless `hold`). */
const finger = (page: Page, dx: number, opts: { steps?: number; hold?: boolean } = {}) => page.locator('li[data-task="wash"]').evaluate(async (li, { dx, steps, hold }) => {
  const row = li.querySelector('.ds-row')!;
  const r = li.getBoundingClientRect();
  const y = r.top + r.height / 2;
  const x0 = r.left + (dx > 0 ? r.width * 0.1 : r.width * 0.9);
  const ev = (type: string, x: number) => row.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 11, pointerType: 'touch', clientX: x, clientY: y, isPrimary: true }));
  ev('pointerdown', x0);
  for (let i = 1; i <= steps; i++) { ev('pointermove', x0 + (dx * i) / steps); await new Promise((res) => setTimeout(res, 16)); }
  if (!hold) ev('pointerup', x0 + dx);
}, { dx, steps: opts.steps ?? 10, hold: opts.hold ?? false });
const lift = (page: Page, dx: number) => page.locator('li[data-task="wash"]').evaluate((li, dx) => {
  const r = li.getBoundingClientRect();
  const x = r.left + r.width * 0.1 + dx;
  li.querySelector('.ds-row')!.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 11, pointerType: 'touch', clientX: x, clientY: r.top + r.height / 2, isPrimary: true }));
}, dx);

test('swipe: a full swipe commits past half the row, as in Mail (F170)', async ({ page }) => {
  await open(page, 'brand=paper&route=kit&theme=light');
  test.skip(!(await touchOnly(page)), 'a finger');
  const li = page.locator('li[data-task="wash"]');
  await li.scrollIntoViewIfNeeded();
  const check = li.locator('.ds-checkbtn');
  const w = (await li.boundingBox())!.width;
  await expect(check).toHaveAttribute('aria-checked', 'false');
  // Short of half: not armed, the release opens the actions and runs nothing
  await finger(page, w * 0.44, { hold: true });
  await expect(li).not.toHaveAttribute('data-armed', '');
  await lift(page, w * 0.44);
  await expect(li).toHaveAttribute('data-open', '');
  await expect(check).toHaveAttribute('aria-checked', 'false');
  await page.locator('.ds-largetitle, .ds-content').first().click({ position: { x: 4, y: 4 } });
  await expect(li).not.toHaveAttribute('data-open', '');
  await expect(li).not.toHaveAttribute('data-settling', '', { timeout: 1000 });
  // Past half (55 %, short of the old 60 %): armed, the release runs the first action
  await finger(page, w * 0.55, { hold: true });
  await expect(li).toHaveAttribute('data-armed', '');
  await lift(page, w * 0.55);
  await expect(check).toHaveAttribute('aria-checked', 'true');
  await expect(li).not.toHaveAttribute('data-settling', '', { timeout: 1000 });
});

test('swipe: the row keeps its ground while it springs back, the actions hide once it is back (F174)', async ({ page }) => {
  await open(page, 'brand=paper&route=kit&theme=light');
  test.skip(!(await touchOnly(page)), 'a finger');
  const li = page.locator('li[data-task="wash"]');
  await li.scrollIntoViewIfNeeded();
  await finger(page, 70);
  await expect(li).toHaveAttribute('data-open', '');
  await li.evaluate((e) => {
    const w = window as unknown as { __f174: { settling: string[]; after: string[] } };
    w.__f174 = { settling: [], after: [] };
    const alpha = (c: string) => { const m = /rgba?\(([^)]*)\)/.exec(c); const p = m ? m[1]!.split(/[\s,/]+/).filter(Boolean) : []; return p.length > 3 ? parseFloat(p[3]!) : c === 'transparent' ? 0 : 1; };
    const look = () => {
      const parts = [...e.querySelectorAll<HTMLElement>(':scope > :is(.ds-row, .ds-row-after)')];
      return parts.map((p) => alpha(getComputedStyle(p).backgroundColor)).join(',');
    };
    let was = false;
    new MutationObserver(() => {
      const now = e.hasAttribute('data-settling');
      if (now && !was) { requestAnimationFrame(() => w.__f174.settling.push(look())); setTimeout(() => w.__f174.settling.push(look()), 60); }
      if (!now && was) requestAnimationFrame(() => w.__f174.after.push([...e.querySelectorAll<HTMLElement>(':scope > .ds-swipe__acts')].map((a) => getComputedStyle(a).visibility).join(',')));
      was = now;
    }).observe(e, { attributes: true, attributeFilter: ['data-settling'] });
  });
  // A tap on the action runs it and springs the row back
  await li.locator('.ds-swipe__acts--start .ds-swipe__btn').click();
  await expect(li).not.toHaveAttribute('data-open', '');
  await expect(li).not.toHaveAttribute('data-settling', '', { timeout: 1000 });
  await page.waitForTimeout(100);
  const seen = await page.evaluate(() => (window as unknown as { __f174: { settling: string[]; after: string[] } }).__f174);
  expect(seen.settling.length, 'looks while settling').toBeGreaterThan(0);
  for (const s of seen.settling) for (const a of s.split(',')) expect(Number(a), 'the row covers the actions while it springs back').toBeGreaterThan(0.99);
  expect(seen.after, 'the actions hidden in the frame after the row is back').toEqual([expect.stringMatching(/^hidden(,hidden)*$/)]);
});

// ---------------------------------------------------------------- trend pill contrast (F173)

test('trend pills: every tone at least 4.5:1 on every content ground, light and dark, every brand (F173)', async ({ page }, info) => {
  test.skip(!['desktop-chromium-1440', 'iphone-402', 'desktop-firefox-1440'].includes(info.project.name), 'colours do not depend on the device');
  const failures: string[] = [];
  let checked = 0;
  for (const brand of ['paper', 'finance', 'omni', 'acme']) {
    for (const theme of ['light', 'dark']) {
      await open(page, `brand=${brand}&route=home&theme=${theme}`);
      const rows = await page.evaluate(() => {
        // The pill as the module draws it, on each ground content stands on: the page, a box, a box
        // in a box (nested). Not a raised layer: in dark the red text alone is 4.5:1 there at best
        // (register F177); not a fill (controls, no content ground)
        const grounds = ['--ds-color-bg-page', '--ds-color-bg-surface', '--ds-color-bg-nested'];
        const tones: Array<[string, Record<string, string>]> = [['up', { 'data-tone': 'up' }], ['down', { 'data-tone': 'down' }], ['flat', {}], ['cost up', { 'data-tone': 'up', 'data-good': 'down' }], ['cost down', { 'data-tone': 'down', 'data-good': 'down' }]];
        const host = document.querySelector('.ds-content') ?? document.body;
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
        const px = (...layers: string[]) => {
          ctx.clearRect(0, 0, 1, 1);
          for (const l of layers) { ctx.fillStyle = l; ctx.fillRect(0, 0, 1, 1); }
          return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
        };
        const lum = (c: number[]) => { const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]!) + 0.7152 * f(c[1]!) + 0.0722 * f(c[2]!); };
        const ratio = (a: number[], b: number[]) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
        const page = getComputedStyle(document.body).backgroundColor;
        const out: Array<{ ground: string; tone: string; ratio: number }> = [];
        for (const g of grounds) {
          const ground = document.createElement('div');
          ground.style.background = `var(${g})`;
          host.append(ground);
          for (const [tone, attrs] of tones) {
            const pill = document.createElement('span');
            pill.className = 'ds-trend';
            for (const [k, v] of Object.entries(attrs)) pill.setAttribute(k, v);
            pill.textContent = '+4 %';
            ground.append(pill);
            const cs = getComputedStyle(pill);
            const under = px(page, getComputedStyle(ground).backgroundColor, cs.backgroundColor);
            const text = px(page, getComputedStyle(ground).backgroundColor, cs.backgroundColor, cs.color);
            out.push({ ground: g, tone, ratio: Math.round(ratio(text, under) * 100) / 100 });
          }
          ground.remove();
        }
        return out;
      });
      for (const r of rows) {
        checked++;
        if (r.ratio < 4.5) failures.push(`${brand} ${theme} ${r.tone} on ${r.ground}: ${r.ratio}`);
      }
    }
  }
  expect(checked).toBe(4 * 2 * 3 * 5);
  expect(failures).toEqual([]);
});

// ---------------------------------------------------------------- deep shadows (F172, F175)

const DEEP = { 'profile.shape': 'rounder', 'profile.elevation': 'floating' };
const clips = async (page: Page, info: TestInfo) => {
  const found = await auditPage(page, designAudit({ axe: false, skip: ['layout-shift', ...(touch(info) ? [] : ['tap-target'])] }));
  return found.filter((f) => f.check === 'ds-shadow-clip');
};

test('deepest step: no shadow cut in an open sheet, a locked page, an open disclosure and the panes of a split (F172, F175)', async ({ page }, info) => {
  test.setTimeout(180_000);
  await installLayoutShiftObserver(page);
  // Sheets over a locked page: a tall one with a list, a form, the More sheet with its groups
  await open(page, 'brand=paper&route=sheets&theme=light', DEEP);
  await expect(page.locator('html')).toHaveAttribute('data-ds-elevation-choice', 'floating');
  for (const title of ['Grosses Sheet', 'Formular-Sheet', 'Info-Sheet']) {
    await page.getByRole('button', { name: new RegExp(`^${title}`) }).first().click();
    const sheet = page.locator('dialog[open]').last();
    await expect(sheet).toBeVisible();
    await settle(page);
    const found = await clips(page, info);
    expect(found, `${title}: ${formatFindings(found)}`).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  }
  await open(page, 'brand=paper&route=home&theme=light&sheet=more', DEEP);
  await expect(page.locator('dialog[open]').last()).toBeVisible();
  await settle(page);
  let found = await clips(page, info);
  expect(found, `More: ${formatFindings(found)}`).toEqual([]);
  // Every disclosure of the kit open (a box inside the first)
  await open(page, 'brand=finance&route=kit&theme=light', DEEP);
  const closed = page.locator('.ds-disclosure:not([data-open]) > .ds-disclosure__h > .ds-disclosure__head');
  for (let i = 0; i < 10 && (await closed.count()) > 0; i++) {
    await closed.first().scrollIntoViewIfNeeded();
    await closed.first().click();
  }
  await expect(page.locator('.ds-disclosure:not([data-open])')).toHaveCount(0);
  await page.locator('.ds-disclosure__clip .ds-group').first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  found = await clips(page, info);
  expect(found, `kit, disclosures open: ${formatFindings(found)}`).toEqual([]);
  // The list in panes beside its detail (from 1024), both scrolled to their ends
  await open(page, 'brand=paper&route=list&theme=light&split=panes', DEEP);
  await settle(page);
  found = await clips(page, info);
  expect(found, `split in panes: ${formatFindings(found)}`).toEqual([]);
  await page.locator('.ds-split__list, .ds-split__scroll').evaluateAll((els) => els.forEach((e) => e.scrollTo(0, e.scrollHeight)));
  await page.waitForTimeout(200);
  found = await clips(page, info);
  expect(found, `split in panes, at the end: ${formatFindings(found)}`).toEqual([]);
});

test('flat (the default) keeps today\'s room: sheet body 16/32, panes as before, the disclosure clip none (F172, F175)', async ({ page }) => {
  await open(page, 'brand=paper&route=sheets&theme=light');
  await page.getByRole('button', { name: /^Grosses Sheet/ }).first().click();
  const body = page.locator('dialog[open] .ds-sheet__body').last();
  await expect(body).toBeVisible();
  const [left, right] = await body.evaluate((b) => { const cs = getComputedStyle(b); return [cs.paddingLeft, cs.paddingRight]; });
  expect([left, right]).toEqual(['16px', '16px']);
  await page.keyboard.press('Escape');
  await open(page, 'brand=finance&route=kit&theme=light');
  const clip = await page.locator('.ds-disclosure__clip').first().evaluate((c) => { const cs = getComputedStyle(c); return [cs.paddingLeft, cs.paddingBottom, cs.marginLeft, cs.marginBottom]; });
  expect(clip).toEqual(['0px', '0px', '0px', '0px']);
  if (width(page) >= 1024) {
    await open(page, 'brand=paper&route=list&theme=light&split=panes');
    const list = await page.locator('.ds-split__list').evaluate((l) => { const cs = getComputedStyle(l); return [cs.marginLeft, cs.paddingLeft, cs.paddingRight, cs.paddingBottom]; });
    expect(list).toEqual(['0px', '0px', expect.stringMatching(/^(20|24)px$/), '32px']);
    const scroll = await page.locator('.ds-split__scroll').evaluate((l) => { const cs = getComputedStyle(l); return [cs.marginRight, cs.paddingRight, cs.paddingBottom]; });
    expect(scroll).toEqual(['0px', '0px', '32px']);
  }
});
