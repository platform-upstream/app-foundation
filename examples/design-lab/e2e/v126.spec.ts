// The building blocks and fixes of v1.26.0: the trend for costs and amounts with its context, logo
// tiles like the App Store's, setting hints that wrap, stat bands whose columns do not follow the
// values (shrinking a value that is too wide, loading in their final size, the hairline in the gap),
// the inspector above the tab bar with a stage that shrinks, its stops and its resting content, and
// the shell heights written before the frame's style recalculation.
import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, query: string) {
  await page.goto(`./?${query}`);
  await page.waitForSelector('.app-shell-main');
}
const width = (page: Page) => page.viewportSize()?.width ?? 0;
const kit = (page: Page) => open(page, 'brand=paper&route=kit&theme=light');
const sample = (page: Page, name: 'trend' | 'hint-switch' | 'narrow-stats') => page.locator(`[data-kit="${name}"]`);

test('trend: good="down" swaps the colours, the app writes the amount, a context beside it (F146)', async ({ page }) => {
  await kit(page);
  const pills = sample(page, 'trend').locator('.ds-trend');
  await expect(pills).toHaveCount(3);
  const [rendite, kosten, schulden] = [pills.nth(0), pills.nth(1), pills.nth(2)];
  const bg = (l: typeof rendite) => l.evaluate((e) => getComputedStyle(e).backgroundColor);
  const tone = (name: string) => page.evaluate((n) => { const p = document.createElement('i'); p.style.background = `var(${n})`; document.body.append(p); const c = getComputedStyle(p).backgroundColor; p.remove(); return c; }, name);
  expect(await bg(rendite)).toBe(await tone('--ds-color-positive-soft'));
  // costs up: red (the pill's own red ground, 6 % since F173), the arrow still up
  expect(await bg(kosten)).toBe(await tone('--ds-trend-negative-bg'));
  await expect(kosten).toHaveAttribute('data-tone', 'up');
  await expect(kosten).toContainText('1’234 CHF');
  // debt down: green
  expect(await bg(schulden)).toBe(await tone('--ds-color-positive-soft'));
  await expect(sample(page, 'trend').locator('.ds-trendline__context').nth(1)).toHaveText('ggü. 2025');
  await expect(sample(page, 'trend').locator('.ds-trendline .ds-sr').nth(1)).toHaveText('Kosten: plus 1’234 CHF');
});

test('logo tiles: one size, the App Store corner, a ring only on light ones (F149)', async ({ page }) => {
  await kit(page);
  // A plain selector: in Firefox the role-scoped chain (region, then list) crashed the page here
  const list = page.locator('[aria-label="Logos"]');
  await list.scrollIntoViewIfNeeded();
  const tiles = list.locator('.ds-ichip--logo');
  await expect(tiles).toHaveCount(4);
  await page.waitForFunction(() => [...document.querySelectorAll<HTMLImageElement>('[aria-label="Logos"] .ds-ichip--logo img')].every((i) => i.complete));
  await expect(tiles.nth(0)).toHaveAttribute('data-light', '');
  const info = await tiles.evaluateAll((els) => els.map((e) => {
    const s = getComputedStyle(e);
    const r = e.getBoundingClientRect();
    return { w: r.width, h: r.height, radius: s.borderTopLeftRadius.endsWith('%') ? parseFloat(s.borderTopLeftRadius) / 100 * r.width : parseFloat(s.borderTopLeftRadius), ring: getComputedStyle(e, '::after').boxShadow, light: e.hasAttribute('data-light'), img: e.querySelector('img')!.getBoundingClientRect().width };
  }));
  for (const t of info) {
    expect(t.w).toBe(info[0]!.w);
    expect(t.h).toBe(t.w);
    expect(Math.abs(t.radius - 0.225 * t.w)).toBeLessThanOrEqual(0.5);
  }
  // white app icon: a ring of 1.25 px in blue-grey; dark and coloured: none; the site icon on white: ring
  expect(info.map((t) => t.light)).toEqual([true, false, false, true]);
  expect(info[0]!.ring).toMatch(/1\.25px/);
  expect(info[0]!.ring).toMatch(/rgba\(40, 60, 100, 0\.2\)|rgb\(40 60 100 \/ 0\.2\)/);
  expect(info[1]!.ring === 'none' || info[1]!.ring === '').toBe(true);
  // an app icon fills the tile to its edge
  expect(info[1]!.img).toBe(info[1]!.w);
});

test('setting row: the hint wraps, never cut (F151)', async ({ page }) => {
  await kit(page);
  const sub = sample(page, 'hint-switch').locator('.ds-settings__group .ds-row__subtitle').first();
  await expect(sub).toHaveClass(/ds-row__subtitle--wrap/);
  // every line of the hint inside the row's text column, no nowrap (no ellipsis)
  const cut = await sub.evaluate((e) => {
    const box = e.getBoundingClientRect();
    const r = document.createRange();
    r.selectNodeContents(e);
    return [...r.getClientRects()].some((l) => l.right > box.right + 1) || [...e.querySelectorAll('span')].some((t) => getComputedStyle(t).whiteSpace === 'nowrap');
  });
  expect(cut).toBe(false);
  if (width(page) < 744) {
    const lines = await sub.evaluate((e) => e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight));
    expect(lines).toBeGreaterThan(1.5);
  }
});

test('stat band: a value too wide for its column shrinks, never runs over (F148)', async ({ page }) => {
  await kit(page);
  await sample(page, 'narrow-stats').getByRole('button', { name: 'Daten zeigen' }).click();
  const band = sample(page, 'narrow-stats').locator('.ds-kit-narrow .ds-stats');
  await expect(band).not.toHaveAttribute('aria-busy', 'true');
  await page.waitForTimeout(200);
  const r = await band.evaluate((dl) => [...dl.querySelectorAll<HTMLElement>('.ds-stat__num')].map((n) => ({ need: n.getBoundingClientRect().width, room: n.parentElement!.clientWidth, font: parseFloat(getComputedStyle(n).fontSize) })));
  for (const v of r) {
    expect(v.need, JSON.stringify(r)).toBeLessThanOrEqual(v.room + 1);
    expect(v.font).toBeGreaterThanOrEqual(13.9);
  }
  // one size for the band
  expect(new Set(r.map((v) => v.font)).size).toBe(1);
});

test('stat band: loads in its final size, the columns do not follow the values (F155)', async ({ page }) => {
  await kit(page);
  const band = sample(page, 'narrow-stats').locator('.ds-kit-narrow .ds-stats');
  await expect(band).toHaveAttribute('aria-busy', 'true');
  const shape = () => band.evaluate((dl) => ({ h: dl.getBoundingClientRect().height, cols: [...dl.children].map((c) => { const b = c.getBoundingClientRect(); return `${Math.round(b.left)}/${Math.round(b.top - dl.getBoundingClientRect().top)}/${Math.round(b.width)}`; }) }));
  const loading = await shape();
  await sample(page, 'narrow-stats').getByRole('button', { name: 'Daten zeigen' }).click();
  await expect(band).not.toHaveAttribute('aria-busy', 'true');
  await page.waitForTimeout(200);
  const loaded = await shape();
  expect(loaded.cols).toEqual(loading.cols);
  expect(Math.abs(loaded.h - loading.h)).toBeLessThanOrEqual(1);
  // four figures in a narrow column: two a row; the one that starts the second row has its hairline in
  // the gap, clipped (not at its own edge)
  const lefts = await band.evaluate((dl) => [...dl.children].map((c) => [Math.round(c.getBoundingClientRect().top), parseFloat(getComputedStyle(c, '::before').left)]));
  expect(lefts[2]![0]).toBeGreaterThan(lefts[0]![0]);
  expect(lefts[2]![1]).toBeLessThan(0);
});

test('stat band: up to three plain figures share a row on a phone (F155)', async ({ page }) => {
  test.skip(width(page) >= 744, 'the phone rule');
  await kit(page);
  const band = page.locator('.ds-stats:not(.ds-stats--inline)').filter({ hasNot: page.locator('[data-side]') }).filter({ has: page.locator('.ds-stat:nth-child(3):last-child') }).first();
  const tops = await band.evaluate((dl) => [...dl.children].map((c) => Math.round(c.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1);
});

test('inspector: resting content while nothing is chosen, two stops on a phone (F153)', async ({ page }) => {
  await kit(page);
  const stage = page.getByRole('region', { name: 'Plan mit Panel' });
  await stage.scrollIntoViewIfNeeded();
  const rest = stage.getByRole('complementary', { name: 'Übersicht' });
  await expect(rest).toBeVisible();
  await expect(rest.getByRole('button', { name: 'Schliessen' })).toHaveCount(0);
  await expect(rest.locator('.ds-stats')).toBeVisible();
  await stage.getByRole('button', { name: 'Steckdose wählen' }).click();
  const panel = stage.getByRole('complementary', { name: 'Steckdose Küche' });
  await expect(panel).toBeVisible();
  if (width(page) < 900) {
    const grow = panel.getByRole('button', { name: 'Panel vergrössern' });
    const before = (await panel.boundingBox())!.height;
    await grow.click();
    await expect(panel).toHaveAttribute('data-stop', 'large');
    // the large stop: 82 % of the stage (was 50 %)
    expect(await panel.evaluate((e) => getComputedStyle(e).maxHeight)).toBe('82%');
    expect((await panel.boundingBox())!.height).toBeGreaterThanOrEqual(before);
    await panel.getByRole('button', { name: 'Panel verkleinern' }).click();
    await expect(panel).not.toHaveAttribute('data-stop', 'large');
  } else {
    await expect(panel.locator('.ds-inspector__grab')).toBeHidden();
  }
  // closing goes back to rest, no fade-out of the panel
  await panel.getByRole('button', { name: 'Schliessen' }).click();
  await expect(stage.getByRole('complementary', { name: 'Übersicht' })).toBeVisible();
  // the page margin inside the panel (F152)
  const pad = await stage.locator('.ds-inspector__body').evaluate((e) => parseFloat(getComputedStyle(e).paddingLeft));
  expect(pad).toBe(20);
});

test('inspector window: above the tab bar and the page ends above it on a phone; bottom right from 900 (F152)', async ({ page }) => {
  await kit(page);
  await page.getByRole('button', { name: 'Panel am Fensterrand' }).click();
  const panel = page.getByRole('complementary', { name: 'Steckdose Küche' });
  await expect(panel).toBeVisible();
  await page.waitForTimeout(400);
  const box = (await panel.boundingBox())!;
  const view = page.viewportSize()!;
  if (view.width < 900) {
    const nav = (await page.locator('.app-shell-nav').boundingBox())!;
    expect(Math.abs(box.y + box.height - nav.y)).toBeLessThanOrEqual(1);
    const main = (await page.locator('.app-shell-main').boundingBox())!;
    expect(main.y + main.height).toBeLessThanOrEqual(box.y + 1);
    // no tab under the panel
    const covered = await page.locator('.ds-tabbar .ds-tab').evaluateAll((tabs) => tabs.some((t) => { const r = t.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !t.contains(hit); }));
    expect(covered).toBe(false);
  } else {
    expect(view.height - (box.y + box.height)).toBeLessThanOrEqual(16);
    expect(view.width - (box.x + box.width)).toBeLessThanOrEqual(16);
    // as high as its content, the page head stays free
    expect(box.y).toBeGreaterThan(view.height / 3);
  }
  await panel.getByRole('button', { name: 'Schliessen' }).click();
  await expect(page.locator('.ds-inspector--window')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.style.getPropertyValue('--ds-inspector-block'))).toBe('');
});

test('shell heights: a page that drops the footer writes 0 before its first paint (F150)', async ({ page }) => {
  test.skip(width(page) >= 900, 'the phone footer');
  await open(page, 'brand=paper&route=detail&theme=light');
  await expect(page.locator('.app-shell-footer')).toBeVisible();
  await page.waitForTimeout(300);
  const footer = await page.evaluate(() => document.documentElement.style.getPropertyValue('--shell-footer-height'));
  expect(parseFloat(footer)).toBeGreaterThan(0);
  const first = await page.evaluate(() => new Promise<string>((resolve) => {
    // Right after the commit that removed the footer (layout effects done, nothing painted yet)
    const watch = new MutationObserver(() => {
      if (document.querySelector('.app-shell-footer')) return;
      watch.disconnect();
      resolve(document.documentElement.style.getPropertyValue('--shell-footer-height'));
    });
    watch.observe(document.body, { childList: true, subtree: true });
    history.pushState(null, '', '?brand=paper&route=home&theme=light');
    dispatchEvent(new PopStateEvent('popstate'));
  }));
  expect(first).toBe('0px');
});

test('trend at a row end: every line of the pill and its context ends flush with the row end', async ({ page }) => {
  await kit(page);
  const lines = sample(page, 'trend').locator('.ds-row__end .ds-trendline');
  await expect(lines).toHaveCount(2);
  for (const box of await lines.all()) {
    const gaps = await box.evaluate((el) => {
      const end = el.closest('.ds-row__end')!.getBoundingClientRect().right;
      // Items on one line overlap vertically (the pill is taller than its context); a wrapped one starts below
      const lines: { bottom: number; right: number }[] = [];
      for (const c of el.children) {
        const r = c.getBoundingClientRect();
        if (getComputedStyle(c).position === 'absolute' || r.width <= 1) continue;
        const line = lines.find((l) => r.top < l.bottom - 2);
        if (line) { line.right = Math.max(line.right, r.right); line.bottom = Math.max(line.bottom, r.bottom); } else lines.push({ bottom: r.bottom, right: r.right });
      }
      return lines.map((l) => Math.abs(end - l.right));
    });
    for (const g of gaps) expect(g).toBeLessThanOrEqual(1);
  }
});
