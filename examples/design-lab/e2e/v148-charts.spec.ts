// Fundament v1.48.0: charts to read values from (DesignChart.tsx) on the Finance screens and in the kit.
import { expect, test, type Locator, type Page } from '@playwright/test';

declare const process: { env: Record<string, string | undefined> }; // Node, without @types/node

const devices = ['desktop-chromium-1440', 'iphone-402'];
const only = (name: string, one?: string) => test.skip(one ? name !== one : !devices.includes(name), 'one phone and one desktop tell');
const home = '?brand=finance&route=home';
const hero = (page: Page) => page.locator('.ds-figure .ds-amount--hero');
const slider = (page: Page) => page.locator('.ds-chart [role=slider]').first();
const settled = (page: Page) => expect(page.locator('.ds-chart[data-moving]')).toHaveCount(0);
async function open(page: Page, query: string) {
  await page.goto(`./${query}`);
  await page.waitForSelector('.ds-chart');
}
/** One finger over the chart, as pointer events (WebKit has no real drag in Playwright). */
const finger = (on: Locator, type: string, fx: number, dy = 0) => on.evaluate((el, [t, x, y]) => {
  const b = el.getBoundingClientRect();
  el.dispatchEvent(new PointerEvent(t as string, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: b.left + b.width * (x as number), clientY: b.top + b.height / 2 + (y as number) }));
}, [type, fx, dy] as const);

test('mouse and keys read line, point, value and date; leaving, Escape and blur put the figure back', async ({ page }, info) => {
  only(info.project.name);
  await open(page, home);
  await expect(hero(page)).toHaveText(/170’537/);
  const s = slider(page);
  await expect(s).toHaveAttribute('aria-label', /^Nettovermögen, 6\. Dezember 2025 146’048 € bis 6\. Dezember 2026 170’537 €, Tief .+, Hoch .+/);
  const height = () => page.locator('.ds-figure').evaluate((f) => f.getBoundingClientRect().height);
  const before = await height();
  await s.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.ds-figure__delta')).toHaveText('5. Dezember 2026');
  await expect(s).toHaveAttribute('aria-valuetext', /^5\. Dezember 2026, /);
  await page.keyboard.press('Home');
  await expect(hero(page)).toHaveText(/146’048/);
  await expect(page.locator('.ds-chart__cursor')).toBeVisible();
  expect(await height(), 'reading moves nothing').toBe(before);
  await page.keyboard.press('Shift+ArrowRight');
  await expect(page.locator('.ds-figure__delta')).toHaveText('16. Dezember 2025');
  await page.keyboard.press('Escape');
  await expect(hero(page)).toHaveText(/170’537/);
  await expect(page.locator('.ds-chart__cursor')).toHaveCount(0);
  if (info.project.name.startsWith('iphone')) return;
  const b = (await s.boundingBox())!;
  await page.mouse.move(b.x + 0.2, b.y + 60);
  await expect(hero(page)).toHaveText(/146’048/);
  const line = (await page.locator('.ds-chart__cursor').boundingBox())!;
  expect(Math.abs(line.x - b.x)).toBeLessThanOrEqual(2);
  await page.mouse.move(b.x + b.width / 2, b.y - 60);
  await expect(hero(page)).toHaveText(/170’537/);
});

test('a finger sideways reads at once, up and down never does, a still one after a moment, a tap for a moment', async ({ page }, info) => {
  only(info.project.name, 'iphone-402');
  await open(page, home);
  const s = slider(page);
  await finger(s, 'pointerdown', 0.5);
  await expect(hero(page), 'not on touch down: it may be a scroll').toHaveText(/170’537/);
  await finger(s, 'pointermove', 0.45);
  await expect(hero(page)).not.toHaveText(/170’537/);
  await finger(s, 'pointermove', -0.2);
  await expect(hero(page), 'outside the box: the end').toHaveText(/146’048/);
  await finger(s, 'pointerup', 0);
  await expect(hero(page)).toHaveText(/170’537/);
  await finger(s, 'pointerdown', 0.3);
  await finger(s, 'pointermove', 0.31, 20);
  await finger(s, 'pointermove', 0.8, 40);
  await page.waitForTimeout(350);
  await expect(hero(page), 'a scroll reads nothing').toHaveText(/170’537/);
  await finger(s, 'pointercancel', 0.8);
  await finger(s, 'pointerdown', 0);
  await expect(hero(page), 'held still').toHaveText(/146’048/);
  await finger(s, 'pointerup', 0);
  await expect(hero(page)).toHaveText(/170’537/);
  const b = (await s.boundingBox())!;
  await page.touchscreen.tap(b.x + 30, b.y + 60);
  await expect(page.locator('.ds-chart__cursor')).toBeVisible();
  await expect(page.locator('.ds-chart__cursor')).toHaveCount(0, { timeout: 4000 });
});

test('real touch in Chromium: a drag down scrolls the page, a drag sideways reads and keeps it still', async ({ browser, baseURL }, info) => {
  only(info.project.name, 'desktop-chromium-1440');
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  await page.goto(`${baseURL}${home}`);
  await page.waitForSelector('.ds-chart');
  const cdp = await context.newCDPSession(page);
  const touch = (type: string, x?: number, y?: number) => cdp.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: x == null ? [] : [{ x, y: y! }] });
  const top = () => page.evaluate(() => document.querySelector('.app-shell-main')!.scrollTop);
  const b = (await slider(page).boundingBox())!;
  const x = b.x + 150, y = b.y + 120;
  await touch('touchStart', x, y);
  for (let i = 1; i <= 10; i++) await touch('touchMove', x - 60 - i * 5, y - i * 9);
  await expect(page.locator('.ds-chart__cursor')).toBeVisible();
  expect(await top(), 'once it reads, the page keeps still').toBe(0);
  await touch('touchEnd');
  await expect(page.locator('.ds-chart__cursor')).toHaveCount(0);
  await touch('touchStart', x, y);
  for (let i = 1; i <= 10; i++) { await touch('touchMove', x + i, y - i * 12); await page.waitForTimeout(16); }
  await expect(page.locator('.ds-chart__cursor')).toHaveCount(0);
  await touch('touchEnd');
  await expect.poll(top).toBeGreaterThan(60);
  await context.close();
});

test('a period zooms: every label stands on its own value in every frame, old marks go, the text follows', async ({ page }, info) => {
  only(info.project.name);
  await open(page, home);
  // Per frame: each value label's height must be linear in its value, each date's place in its time
  await page.evaluate(() => {
    const w = window as unknown as { frames: Array<{ y: number[][]; x: number[][]; moving: boolean }>; stop: boolean };
    w.frames = []; w.stop = false;
    const look = () => {
      const chart = document.querySelector<HTMLElement>('.ds-chart')!;
      const at = (sel: string, key: string, axis: string) => [...chart.querySelectorAll<HTMLElement>(sel)].filter((e) => e.style.visibility !== 'hidden' && e.dataset[key]).map((e) => [Number(e.dataset[key]), Number(e.style.getPropertyValue(axis))]);
      w.frames.push({ y: at('.ds-chart__y [data-v], .ds-chart__grid', 'v', '--ds-chart-y'), x: at('.ds-chart__x [data-t], .ds-chart__dot', 't', '--ds-chart-x'), moving: chart.hasAttribute('data-moving') });
      if (!w.stop) requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await page.getByRole('radio', { name: '5 J' }).or(page.getByRole('button', { name: '5 J' })).first().click();
  await expect(page.locator('.ds-figure__delta')).toHaveText(/in 5 Jahren/);
  await page.waitForTimeout(500);
  await settled(page);
  const frames = await page.evaluate(() => { const w = window as unknown as { frames: Array<{ y: number[][]; x: number[][]; moving: boolean }>; stop: boolean }; w.stop = true; return w.frames; });
  expect(frames.filter((f) => f.moving).length, 'it moves (a busy machine draws few frames)').toBeGreaterThan(0);
  for (const f of frames) for (const marks of [f.y, f.x]) {
    const s = [...marks].sort((a, b) => a[0]! - b[0]!), [v0, p0] = s[0]!, [v1, p1] = s[s.length - 1]!;
    for (const [v, p] of s) if (v1 !== v0) expect(Math.abs(p! - (p0! + ((p1! - p0!) * (v! - v0!)) / (v1! - v0!)))).toBeLessThan(0.002);
  }
  await expect(page.locator('.ds-chart [data-fade]')).toHaveCount(0);
  await expect(slider(page)).toHaveAttribute('aria-label', /Nettovermögen, \d+\. Dezember 2021/);
});

test('reduced motion: the new period is there at once', async ({ page }, info) => {
  only(info.project.name);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, home);
  const moved = await page.evaluate(async () => {
    const chart = document.querySelector('.ds-chart')!;
    let seen = false;
    new MutationObserver(() => { seen ||= chart.hasAttribute('data-moving'); }).observe(chart, { attributes: true });
    [...document.querySelectorAll<HTMLElement>('.ds-figure .ds-segment *')].find((e) => e.textContent === '5 J' && !e.children.length)!.click();
    await new Promise((r) => setTimeout(r, 400));
    return seen;
  });
  expect(moved).toBe(false);
  await expect(page.locator('.ds-figure__delta')).toHaveText(/in 5 Jahren/);
});

test('account: the balance follows, masked it tells nothing', async ({ page }, info) => {
  only(info.project.name);
  await open(page, '?brand=finance&route=detail');
  const value = page.locator('.ds-hero__value');
  await expect(value).toHaveText(/8’240\.10/);
  await slider(page).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(value).toHaveText(/8’282\.20/);
  await page.getByRole('button', { name: 'Tarnen' }).click();
  await expect(page.locator('.ds-chart [role=img]')).toHaveAttribute('aria-label', 'Saldo Privatkonto, Werte verborgen');
  expect(await page.locator('.ds-chart').innerText()).not.toMatch(/\d’\d/);
  await expect(page.locator('.ds-chart [role=slider]')).toHaveCount(0);
});

test('kit: every chart and edge case fits its box, has a name; the table opens; bars and legend answer', async ({ page }, info) => {
  only(info.project.name);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await open(page, '?brand=finance&route=kit');
  const kit = page.locator('.ds-chart-samples');
  expect(await kit.locator('[role=slider], [role=img], [role=progressbar]').evaluateAll((els) => els.filter((e) => !e.getAttribute('aria-label')).length)).toBe(0);
  const out = await kit.locator('.ds-pane').evaluateAll((panes) => panes.flatMap((p) => {
    const b = p.getBoundingClientRect();
    return [...p.querySelectorAll('span, b, i, button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 1 && getComputedStyle(e).visibility !== 'hidden' && (r.left < b.left || r.right > b.right + 1); }).map((e) => `${p.querySelector('h2, h3')?.textContent}: ${e.textContent}`);
  }));
  expect(out).toEqual([]);
  // No two dates touch
  const touching = await kit.locator('.ds-chart__x').evaluateAll((rows) => rows.flatMap((r) => { const s = [...r.children].map((c) => c.getBoundingClientRect()).sort((a, b) => a.left - b.left); return s.filter((c, i) => i > 0 && c.left < s[i - 1]!.right + 4); }).length);
  expect(touching).toBe(0);
  expect(await kit.innerHTML()).not.toMatch(/NaN|Infinity|undefined/);
  await kit.getByRole('button', { name: 'Als Tabelle' }).first().click();
  await expect(kit.getByRole('table', { name: 'Vermögen' }).getByRole('row')).toHaveCount(54);
  const bars = kit.getByRole('slider', { name: /^Übrig je Monat/ });
  const reading = kit.locator('.ds-bars', { has: page.getByRole('slider', { name: /^Übrig je Monat/ }) }).locator('.ds-chart__read');
  await bars.scrollIntoViewIfNeeded();
  const b = (await bars.boundingBox())!;
  const spot = [b.x + b.width * 2.5 / 6, b.y + 40] as const;
  if (info.project.name.startsWith('iphone')) await page.touchscreen.tap(...spot); else await page.mouse.click(...spot);
  await expect(reading).toHaveText(/Sept\.CHF −380/);
  const extra = kit.getByRole('button', { name: 'Nebenverdienst' });
  await extra.click();
  await expect(extra).toHaveAttribute('aria-pressed', 'false');
  await expect(kit.getByRole('slider', { name: /^Einnahmen/ })).toHaveAttribute('aria-valuetext', 'Dez., CHF 6’200');
  await expect(kit.getByRole('slider', { name: /^Schritte/ })).toHaveAttribute('aria-label', /Tief 0 \(.+\), Hoch 11’020/);
  expect(errors).toEqual([]);
});

// A measurement, not a gate for the parallel matrix: LAB_PERF=1, one worker
test('perf: reading and zooming at 4x CPU', async ({ browser, baseURL }, info) => {
  test.skip(!process.env.LAB_PERF || info.project.name !== 'desktop-chromium-1440', 'measured alone, in Chromium');
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  await page.goto(`${baseURL}${home}`);
  await page.waitForSelector('.ds-chart');
  await page.waitForTimeout(1500);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable');
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const start = () => page.evaluate(() => {
    const w = window as unknown as { gaps: number[]; on: boolean; long: number[] };
    w.gaps = []; w.long = []; w.on = true;
    new PerformanceObserver((l) => w.long.push(...l.getEntries().map((e) => e.duration))).observe({ entryTypes: ['longtask'] });
    let last = performance.now();
    const tick = (t: number) => { w.gaps.push(t - last); last = t; if (w.on) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  const stop = () => page.evaluate(() => { const w = window as unknown as { gaps: number[]; on: boolean; long: number[] }; w.on = false; const g = w.gaps.slice(2).sort((a, b) => a - b); return { frames: g.length, median: g[g.length >> 1]!, p95: g[Math.floor(g.length * 0.95)]!, max: g[g.length - 1]!, long: w.long.length }; });
  const busy = async () => { const m = (await cdp.send('Performance.getMetrics')).metrics; const v = (n: string) => m.find((k) => k.name === n)!.value * 1000; return { task: v('TaskDuration'), script: v('ScriptDuration'), layout: v('LayoutDuration') + v('RecalcStyleDuration') }; };
  const b = (await slider(page).boundingBox())!;
  const touch = (type: string, x?: number) => cdp.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: x == null ? [] : [{ x, y: b.y + 90 }] });
  await touch('touchStart', b.x + 10);
  await touch('touchMove', b.x + 25);
  await start();
  const t0 = await busy();
  for (let i = 0; i < 240; i++) { await touch('touchMove', b.x + 25 + (b.width - 40) * (0.5 - Math.cos(i / 20) / 2)); await page.waitForTimeout(8); }
  const t1 = await busy(), drag = await stop();
  await touch('touchEnd');
  const per = (k: 'task' | 'script' | 'layout') => ((t1[k] - t0[k]) / drag.frames).toFixed(1);
  await start();
  await page.locator('.ds-figure').getByText('5 J', { exact: true }).click();
  await page.waitForTimeout(420);
  const zoom = await stop();
  console.log(`drag 4x: ${JSON.stringify(drag)}, main thread per frame ${per('task')} ms (script ${per('script')}, style+layout ${per('layout')}); zoom 4x: ${JSON.stringify(zoom)}`);
  expect(drag.p95).toBeLessThan(34);
  await context.close();
});
