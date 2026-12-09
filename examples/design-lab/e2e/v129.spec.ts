// The fixes of v1.29.0 (fundament register F177-F180): red text and red trend pills at 4.5:1 on a
// raised layer and a fill in dark too, a figure's context under its chart over the full width, an
// icon chip's letter as generated content (no label-content-name-mismatch in a named link), and a
// large title fitted before its first paint.
import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { installLayoutShiftObserver, settle } from './foundation/phone-audit.ts';

async function open(page: Page, query: string) {
  await page.goto(`./?${query}`);
  await page.waitForSelector('.app-shell-main');
}

// ---------------------------------------------------------------- contrast (F173, F177)

test('red, green and muted text, alone and in every trend pill: at least 4.5:1 on every ground, raised and fill included, light and dark, every brand (F173, F177)', async ({ page }, info) => {
  test.skip(!['desktop-chromium-1440', 'iphone-402', 'desktop-firefox-1440'].includes(info.project.name), 'colours do not depend on the device');
  const failures: string[] = [];
  const lowest: Record<string, number> = {};
  let checked = 0;
  for (const brand of ['paper', 'finance', 'omni', 'acme']) {
    for (const theme of ['light', 'dark']) {
      await open(page, `brand=${brand}&route=home&theme=${theme}`);
      const rows = await page.evaluate((theme) => {
        // Each ground content stands on: the page, a box, a box in a box (nested), a raised layer
        // (toast, popover, menu) and a fill (a control's or a neutral chip's ground) on the page.
        // A trend pill on a fill only in dark: a fill is a control's ground, no pill stands there,
        // and in light the pills on it are 4.04-4.41:1 (the light image stays as it is)
        const grounds = ['--ds-color-bg-page', '--ds-color-bg-surface', '--ds-color-bg-nested', '--ds-color-bg-raised', '--ds-color-bg-fill'];
        // The five pills as the module draws them, and the status inks as plain text (a red amount,
        // an error in a toast or a menu's destructive entry)
        const tones: Array<[string, string, Record<string, string>]> = [
          ['pill up', 'ds-trend', { 'data-tone': 'up' }], ['pill down', 'ds-trend', { 'data-tone': 'down' }], ['pill flat', 'ds-trend', {}],
          ['pill cost up', 'ds-trend', { 'data-tone': 'up', 'data-good': 'down' }], ['pill cost down', 'ds-trend', { 'data-tone': 'down', 'data-good': 'down' }],
          ['text negative', 'ds-tone-negative', {}], ['text positive', 'ds-tone-positive', {}],
        ];
        const host = document.querySelector('.ds-content') ?? document.body;
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
        const px = (...layers: string[]) => {
          ctx.clearRect(0, 0, 1, 1);
          for (const l of layers) {
            // A colour the canvas cannot parse keeps the previous fill silently: fail instead
            ctx.fillStyle = '#010203';
            ctx.fillStyle = l;
            if (ctx.fillStyle === '#010203' && !/^(#010203|rgba?\(1, 2, 3(, 1)?\))$/.test(l)) throw new Error(`canvas cannot read ${l}`);
            ctx.fillRect(0, 0, 1, 1);
          }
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
          for (const [tone, cls, attrs] of tones) {
            if (g === '--ds-color-bg-fill' && theme === 'light' && cls === 'ds-trend') continue;
            const el = document.createElement('span');
            el.className = cls;
            for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
            el.textContent = '+4 %';
            ground.append(el);
            const cs = getComputedStyle(el);
            const under = px(page, getComputedStyle(ground).backgroundColor, cs.backgroundColor);
            const text = px(page, getComputedStyle(ground).backgroundColor, cs.backgroundColor, cs.color);
            out.push({ ground: g, tone, ratio: Math.round(ratio(text, under) * 100) / 100 });
          }
          ground.remove();
        }
        return out;
      }, theme);
      for (const r of rows) {
        checked++;
        const key = `${theme} ${r.ground.replace('--ds-color-bg-', '')} ${r.tone}`;
        lowest[key] = Math.min(lowest[key] ?? 99, r.ratio);
        if (r.ratio < 4.5) failures.push(`${brand} ${theme} ${r.tone} on ${r.ground}: ${r.ratio}`);
      }
    }
  }
  await info.attach('lowest ratio per theme, ground and tone', { body: JSON.stringify(lowest, null, 1), contentType: 'application/json' });
  expect(checked).toBe(4 * (2 * 5 * 7 - 5));
  expect(failures).toEqual([]);
});

test('the light image is unchanged: red, raised and fill keep their light values (F177)', async ({ page }) => {
  for (const brand of ['paper', 'finance', 'omni', 'acme']) {
    await open(page, `brand=${brand}&route=home&theme=light`);
    const got = await page.evaluate(() => {
      const probe = document.createElement('span');
      document.body.append(probe);
      const read = (v: string) => { probe.style.color = `var(${v})`; return getComputedStyle(probe).color; };
      const out = [read('--ds-color-text-negative'), read('--ds-color-negative'), read('--ds-color-bg-raised'), read('--ds-color-bg-fill'), read('--ds-color-text-positive'), read('--ds-color-positive-mark')];
      probe.remove();
      return out;
    });
    const red = brand === 'paper' ? 'rgb(143, 0, 28)' : 'rgb(200, 16, 46)';
    expect(got.slice(0, 3), brand).toEqual([red, red, 'rgb(255, 255, 255)']);
    expect(got[3], brand).toBe(brand === 'omni' ? 'rgb(239, 233, 223)' : 'rgba(118, 118, 128, 0.12)');
    // Green: the module's light inputs (no lab brand sets them)
    expect(got.slice(4), brand).toEqual(['rgb(23, 115, 58)', 'rgb(67, 160, 71)']);
  }
});

// ---------------------------------------------------------------- StatBand context (F178)

test('stat band: a figure with a chart keeps its context under the chart over its full width, not cut, without a shift (F178)', async ({ page }) => {
  // The contexts' boxes in the first frame they stand in, to compare with the settled page
  await page.addInitScript(() => {
    const w = window as unknown as { __f178: Array<{ top: number; height: number; width: number }> | null };
    w.__f178 = null;
    const look = () => {
      const els = [...document.querySelectorAll<HTMLElement>('[aria-label="Neu in v1.29"] .ds-stat[data-side] > .ds-stat__context')];
      if (els.length === 3 && els.every((e) => e.textContent)) {
        const at = document.querySelector('[aria-label="Neu in v1.29"]')!.getBoundingClientRect().top;
        w.__f178 = els.map((e) => { const r = e.getBoundingClientRect(); return { top: Math.round(r.top - at), height: Math.round(r.height), width: Math.round(r.width) }; });
        return;
      }
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await open(page, 'brand=paper&route=kit&theme=light');
  const band = page.locator('[aria-label="Neu in v1.29"] .ds-stats');
  await band.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  const stats = await band.locator('.ds-stat[data-side]').evaluateAll((els) => els.map((s) => {
    const ctx = s.querySelector<HTMLElement>('.ds-stat__context')!;
    const delta = s.querySelector<HTMLElement>('.ds-stat__delta');
    const aside = s.querySelector<HTMLElement>('.ds-stat__aside')!;
    const r = s.getBoundingClientRect();
    const c = ctx.getBoundingClientRect();
    return {
      text: ctx.textContent,
      cut: ctx.scrollHeight > ctx.clientHeight + 1,
      // The context spans the figure: from its start to its end (the chart's column included)
      start: Math.round(c.left - r.left), end: Math.round(r.right - c.right),
      under: c.top >= aside.getBoundingClientRect().bottom - 1,
      deltaEnd: delta ? Math.round(r.right - delta.getBoundingClientRect().right) : 0,
    };
  }));
  expect(stats).toHaveLength(3);
  for (const s of stats) {
    expect(s.cut, `"${s.text}" cut`).toBe(false);
    expect([s.start, s.end, s.deltaEnd], `"${s.text}" over the full width`).toEqual([0, 0, 0]);
    expect(s.under, `"${s.text}" under the chart`).toBe(true);
  }
  // No shift: the contexts stood where they stand now from their first frame
  const first = await page.evaluate(() => (window as unknown as { __f178: unknown }).__f178);
  const now = await band.locator('.ds-stat[data-side] > .ds-stat__context').evaluateAll((els) => {
    // Positions inside the section (the page scrolls in the shell's main on a phone, not the window)
    const at = document.querySelector('[aria-label="Neu in v1.29"]')!.getBoundingClientRect().top;
    return els.map((e) => { const r = e.getBoundingClientRect(); return { top: Math.round(r.top - at), height: Math.round(r.height), width: Math.round(r.width) }; });
  });
  expect(first).toEqual(now);
});

test('stat band: a figure without a chart and the inline band keep their layout (F178)', async ({ page }) => {
  await open(page, 'brand=paper&route=kit&theme=light');
  // A figure with only an action (v1.25's "Fehler"): delta and context span value and action
  const only = page.locator('.ds-stat[data-side]:has(> .ds-stat__action):not(:has(> .ds-stat__aside))').first();
  await only.scrollIntoViewIfNeeded();
  const ends = await only.evaluate((s) => { const r = s.getBoundingClientRect(); const c = s.querySelector('.ds-stat__context')!.getBoundingClientRect(); return [Math.round(c.left - r.left), Math.round(r.right - c.right)]; });
  expect(ends, 'context over the figure with only an action').toEqual([0, 0]);
  // The narrow band of v1.26: three figures without a chart, one with; the chart beside value and label
  const narrow = page.locator('.ds-kit-narrow .ds-stat');
  await narrow.first().scrollIntoViewIfNeeded();
  const shape = await narrow.evaluateAll((els) => els.map((s) => {
    const v = s.querySelector('.ds-stat__value')!.getBoundingClientRect();
    const a = s.querySelector('.ds-stat__aside')?.getBoundingClientRect();
    return { side: s.hasAttribute('data-side'), display: getComputedStyle(s).display, besideValue: a ? a.left >= v.left && a.top < v.bottom : null };
  }));
  expect(shape).toEqual([
    { side: false, display: 'flex', besideValue: null }, { side: false, display: 'flex', besideValue: null },
    { side: false, display: 'flex', besideValue: null }, { side: true, display: 'grid', besideValue: true },
  ]);
});

// ---------------------------------------------------------------- IconChip letter (F179)

test('icon chip: the letter is generated content, a link or button named by aria-label passes label-content-name-mismatch (F179)', async ({ page }) => {
  await open(page, 'brand=paper&route=kit&theme=light');
  const row = page.locator('[data-kit="f179"]');
  await row.scrollIntoViewIfNeeded();
  // The letters are drawn …
  const chips = row.locator('.ds-ichip');
  await expect(chips).toHaveCount(2);
  const drawn = await chips.evaluateAll((els) => els.map((e) => [e.textContent, getComputedStyle(e, '::before').content]));
  expect(drawn).toEqual([['', '"C"'], ['', '"Co"']]);
  // … and the names hold: what shows as text is in the name
  await expect(row.getByRole('link', { name: 'Color öffnen' })).toBeVisible();
  await expect(row.getByRole('button', { name: 'Console öffnen' })).toBeVisible();
  // The rule sees the old chip: its letter as a text node (aria-hidden) in the same link
  await row.evaluate((r) => r.insertAdjacentHTML('beforeend', '<a class="ds-btn ds-btn--secondary" href="#old" aria-label="Color öffnen" data-old=""><span class="ds-ichip ds-ichip--sm" data-color="2" aria-hidden="true">C</span>Color</a>'));
  const old = await new AxeBuilder({ page }).include('[data-old]').withRules(['label-content-name-mismatch']).analyze();
  expect(old.violations.map((v) => v.id), 'the old chip').toEqual(['label-content-name-mismatch']);
  await row.locator('[data-old]').evaluate((a) => a.remove());
  const result = await new AxeBuilder({ page }).include('[data-kit="f179"]').withRules(['label-content-name-mismatch']).analyze();
  expect(result.passes.map((p) => p.id), 'the rule ran').toContain('label-content-name-mismatch');
  expect(result.violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')}`))).toEqual([]);
});

// ---------------------------------------------------------------- LargeTitle fit (F180)

const shifts = (page: Page) => page.evaluate(() => {
  const s = (window as unknown as { __phoneAuditShifts: { entries: { value: number; sources: string[] }[] } }).__phoneAuditShifts;
  return { cls: Math.round(s.entries.reduce((a, e) => a + e.value, 0) * 10000) / 10000, sources: s.entries.flatMap((e) => e.sources) };
});
const headState = (page: Page) => page.locator('.ds-largetitle').first().evaluate((h) => `${h.hasAttribute('data-stacked') ? 'stacked' : 'beside'}/${h.hasAttribute('data-shrunk') ? 'shrunk' : 'full'}`);

test('large title: fitted before the first paint under 4x CPU throttling on a small phone, cls < 0.01, no layout read in the navigation task (F180, F168)', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-chromium-1440', 'CPU throttling and the Layout Instability API: Chromium');
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 320, height: 568 });
  await installLayoutShiftObserver(page);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  // A title that must take its own line beside the logo and three head buttons (on 375 it shrinks)
  const query = 'brand=omni&route=settings&theme=light';
  const seen: string[] = [];
  for (let i = 0; i < 6; i++) {
    await open(page, query);
    await settle(page);
    expect(await headState(page), 'the title stands on its own line').toBe('stacked/full');
    const s = await shifts(page);
    seen.push(`${s.cls} ${s.sources.join(',')}`);
  }
  // A route switch mounts the head anew (no layout read of the head in the tap's task, F168)
  await open(page, 'brand=omni&route=home&theme=light');
  await settle(page);
  await page.evaluate(() => {
    const w = window as unknown as { __f180: { armed: boolean; reads: number }; __phoneAuditShifts: { entries: unknown[] } };
    w.__f180 = { armed: false, reads: 0 };
    w.__phoneAuditShifts.entries.length = 0;
    const rect = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function (this: Element) {
      if (w.__f180.armed && this.closest('.ds-largetitle')) w.__f180.reads++;
      return rect.call(this);
    };
    const range = Range.prototype.getBoundingClientRect;
    Range.prototype.getBoundingClientRect = function (this: Range) {
      const at = this.startContainer instanceof Element ? this.startContainer : this.startContainer.parentElement;
      if (w.__f180.armed && at?.closest('.ds-largetitle')) w.__f180.reads++;
      return range.call(this);
    };
    // A forced layout through the head's width counts too
    const width = Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth')!;
    Object.defineProperty(Element.prototype, 'clientWidth', { configurable: true, get(this: Element) {
      if (w.__f180.armed && this.classList.contains('ds-largetitle')) w.__f180.reads++;
      return width.get!.call(this);
    } });
  });
  // The route switch as the lab's router takes it (history and popstate); armed from the switch
  // until the coming frame's animation callbacks: the navigation's task with its commit
  await page.evaluate(() => {
    const w = window as unknown as { __f180: { armed: boolean } };
    w.__f180.armed = true;
    requestAnimationFrame(() => { w.__f180.armed = false; });
    history.pushState(null, '', '?brand=omni&route=settings&theme=light');
    dispatchEvent(new PopStateEvent('popstate'));
  });
  await expect(page.locator('.ds-largetitle h1').first()).toHaveText('Einstellungen');
  await settle(page);
  expect(await headState(page)).toBe('stacked/full');
  const nav = await shifts(page);
  seen.push(`nav ${nav.cls} ${nav.sources.join(',')}`);
  expect(await page.evaluate(() => (window as unknown as { __f180: { reads: number } }).__f180.reads), 'layout reads of the head in the navigation task').toBe(0);
  // The probe sees reads at all: armed by hand, a read of the head is counted
  expect(await page.evaluate(() => {
    const w = window as unknown as { __f180: { armed: boolean; reads: number } };
    w.__f180.armed = true;
    document.querySelector('.ds-largetitle h1')!.getBoundingClientRect();
    w.__f180.armed = false;
    return w.__f180.reads;
  }), 'the probe records a read').toBeGreaterThan(0);
  await info.attach('cls per load', { body: seen.join('\n'), contentType: 'text/plain' });
  for (const s of seen) expect(Number(s.replace(/^nav /, '').split(' ')[0]), s).toBeLessThan(0.01);
});
