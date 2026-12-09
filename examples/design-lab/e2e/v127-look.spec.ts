// Radii and shadow as a person's choice (F164): the steps on /settings ("Darstellung"), applied at
// once and before the first paint after a reload, kept per app and device; every step on every
// device through the design rules (concentric hover, no cut shadow, page margin …), the box edge at
// least as clear as today's line, dark mode without dark clouds.
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { auditPage, formatFindings, installLayoutShiftObserver, settle } from './foundation/phone-audit.ts';
import { designAudit } from './foundation/design-audit.ts';

const SHAPES = ['sharp', 'medium', 'soft', 'round', 'rounder'] as const;
const ELEVATIONS = ['flat', 'raised', 'medium', 'deep', 'floating'] as const;
const RADIUS = { sharp: 6, medium: 10, soft: 18, round: 24, rounder: 28 } as const;
const touch = (info: TestInfo) => Boolean(info.project.use.hasTouch);

async function open(page: Page, query: string, store: Record<string, string> = {}) {
  await page.addInitScript((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, store);
  await installLayoutShiftObserver(page);
  await page.goto(`./?${query}`);
  await page.waitForSelector('.app-shell-main');
  await settle(page);
}
const radius = (page: Page) => page.locator('.ds-content .ds-group').first().evaluate((g) => parseFloat(getComputedStyle(g).borderTopLeftRadius));

test('settings: Rundung and Schatten as pictures, the app default named, a choice applies at once', async ({ page }) => {
  await open(page, 'brand=paper&route=settings&theme=light');
  const shape = page.getByRole('radiogroup', { name: 'Rundung' });
  const shadow = page.getByRole('radiogroup', { name: 'Schatten' });
  await expect(shape.getByRole('radio')).toHaveCount(5);
  await expect(shadow.getByRole('radio')).toHaveCount(5);
  await expect(shape.getByRole('radio', { checked: true })).toHaveText('Knapp');
  await expect(shadow.getByRole('radio', { checked: true })).toHaveText('Aus');
  await expect(page.locator('.ds-lookpick__head').first()).toContainText('Standard: Knapp');
  expect(await radius(page)).toBe(10);
  // the pictures keep their place: choosing moves nothing
  const before = await shape.evaluate((g) => g.getBoundingClientRect().height);
  await shape.getByRole('radio', { name: 'Weich' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-ds-shape-choice', 'soft');
  expect(await radius(page)).toBe(18);
  expect(await shape.evaluate((g) => g.getBoundingClientRect().height)).toBe(before);
  await shadow.getByRole('radio', { name: /Schwe/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-ds-elevation-choice', 'floating');
  expect(await page.evaluate(() => [localStorage.getItem('profile.shape'), localStorage.getItem('profile.elevation')])).toEqual(['soft', 'floating']);
  // arrow keys move the choice
  await shape.getByRole('radio', { name: 'Weich' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(shape.getByRole('radio', { checked: true })).toHaveText('Rund');
  // the app's own step clears the choice: the person follows the app again
  await shape.getByRole('radio', { name: 'Knapp' }).click();
  await expect(page.locator('html')).not.toHaveAttribute('data-ds-shape-choice', /./);
  expect(await page.evaluate(() => localStorage.getItem('profile.shape'))).toBeNull();
});

test('a stored choice is on <html> before the app renders (no flash, no shift), over the brand preset', async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      (window as unknown as { __early: unknown }).__early = [document.documentElement.getAttribute('data-ds-shape-choice'), document.documentElement.getAttribute('data-ds-elevation-choice'), document.querySelector('.ds-group') == null];
    });
  });
  // omni's brand is soft (18): the person's sharp wins
  await open(page, 'brand=omni&route=home&theme=light', { 'profile.shape': 'sharp', 'profile.elevation': 'deep' });
  expect(await page.evaluate(() => (window as unknown as { __early: unknown }).__early)).toEqual(['sharp', 'deep', true]);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ds-radius-surface').trim())).toBe('6px');
  const cls = await page.evaluate(() => (window as unknown as { __phoneAuditShifts: { entries: { value: number }[] } }).__phoneAuditShifts.entries.reduce((a, e) => a + e.value, 0));
  expect(cls).toBeLessThan(0.01);
});

test('brand presets: the old words keep working (soft is Weich, raised is Leise)', async ({ page }) => {
  await open(page, 'brand=paper&route=home&theme=light&shape=soft&shadow=on');
  expect(await radius(page)).toBe(18);
  expect(await page.locator('.ds-content .ds-group').first().evaluate((g) => getComputedStyle(g).boxShadow)).toMatch(/0px 10px 24px -10px/);
  // the settings name the brand's steps as the app's own
  await open(page, 'brand=omni&route=settings&theme=light');
  await expect(page.locator('.ds-lookpick__head').first()).toContainText('Standard: Weich');
});

// Every step on every device of the matrix: the design rules (hover concentric with the box, no
// shadow cut by a scroller or a clipping box, margins, overlap) on the screens with boxes.
for (const [i, shape] of SHAPES.entries()) {
  const elevation = ELEVATIONS[i]!;
  test(`step ${shape} / ${elevation}: the design rules hold on every screen`, async ({ page }, info) => {
    test.setTimeout(180_000);
    for (const route of ['home', 'list', 'detail', 'settings', 'kit'] as const) {
      await open(page, `brand=${route === 'kit' ? 'finance' : 'paper'}&route=${route}&theme=light`, { 'profile.shape': shape, 'profile.elevation': elevation });
      expect(await radius(page), route).toBe(RADIUS[shape]);
      const found = await auditPage(page, designAudit({ axe: false, skip: ['layout-shift', ...(touch(info) ? [] : ['tap-target'])] }));
      expect(found, `${route}: ${formatFindings(found)}`).toEqual([]);
    }
  });
}

/** The strongest contrast between the box surface and a pixel just outside its edge (left side
 *  and bottom, 6 px each way), from a screenshot. */
async function edges(page: Page) {
  const box = page.locator('.ds-content .ds-group').first();
  // Both edges in the open middle of the window, never under the top bar or the tab bar: the side
  // with the box centred, the bottom edge moved up to the window's middle
  const at = (where: 'side' | 'bottom') => box.evaluate((e, w) => {
    e.scrollIntoView({ block: 'center' });
    if (w === 'bottom') {
      let s: Element | null = e.parentElement;
      while (s && !(s.scrollHeight > s.clientHeight && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement;
      (s ?? document.scrollingElement!).scrollBy(0, e.getBoundingClientRect().bottom - innerHeight / 2);
    }
  }, where);
  // The box must stand still (a top bar that settles after the scroll, a busy machine): its
  // rectangle the same over three frames 100 ms apart, before and after the screenshot
  const rect = () => box.evaluate((e) => new Promise<string>((done) => requestAnimationFrame(() => requestAnimationFrame(() => {
    const b = e.getBoundingClientRect();
    done(JSON.stringify([b.x, b.y, b.width, b.height]));
  }))));
  const steady = async () => {
    let last = '';
    for (let same = 0, k = 0; same < 3 && k < 50; k++) {
      const now = await rect();
      same = now === last ? same + 1 : 0;
      last = now;
      if (same < 3) await page.waitForTimeout(100);
    }
    const [x, y, width, height] = JSON.parse(last) as number[];
    return { x: x!, y: y!, width: width!, height: height!, key: last };
  };
  const read = async (clip: { x: number; y: number; width: number; height: number }) => {
    const png = await page.screenshot({ clip, scale: 'css', animations: 'disabled' });
    return page.evaluate(async (b64) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const x = c.getContext('2d')!;
      x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, img.width, img.height).data;
      const px: number[][] = [];
      for (let k = 0; k < d.length; k += 4) px.push([d[k]!, d[k + 1]!, d[k + 2]!]);
      return px;
    }, png.toString('base64'));
  };
  const lum = ([r0, g, b]: number[]) => { const f = (c: number) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r0!) + 0.7152 * f(g!) + 0.0722 * f(b!); };
  const ratio = (a: number[], b: number[]) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
  // One line of pixels across an edge, read again if the box moved meanwhile
  const across = async (where: 'side' | 'bottom') => {
    for (let k = 0; ; k++) {
      await at(where);
      const r = await steady();
      const clip = where === 'side'
        ? { x: Math.round(r.x) - 6, y: Math.round(r.y + r.height / 2), width: 12, height: 1 }
        : { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height) - 6, width: 1, height: 12 };
      const px = await read(clip);
      if ((await rect()) === r.key || k === 4) return px;
    }
  };
  const same = (a: number[], b: number[]) => a.every((c, k) => Math.abs(c - b[k]!) <= 1);
  // Outside the box: every pixel from the first one that is not the box surface (the line can
  // fall on either side of a rounded pixel edge)
  const side = await across('side');
  const inside = side[side.length - 1]!;
  let s = side.length - 1;
  while (s > 0 && same(side[s]!, inside)) s--;
  const bottom = await across('bottom');
  let b = 0;
  while (b < bottom.length - 1 && same(bottom[b]!, bottom[0]!)) b++;
  return {
    side: Math.max(...side.slice(0, s + 1).map((p) => ratio(p, inside))),
    bottom: Math.max(...bottom.slice(b).map((p) => ratio(p, bottom[0]!))),
    page: ratio(side[0]!, inside),
  };
}

test('the box edge: each shadow step at least as clear as today\'s line where it lifts the box, never weaker than the page alone; dark keeps the line', async ({ page }) => {
  const today = { light: { side: 0, bottom: 0, page: 0 }, dark: { side: 0, bottom: 0, page: 0 } };
  for (const theme of ['light', 'dark'] as const) {
    for (const elevation of ELEVATIONS) {
      await open(page, `brand=paper&route=home&theme=${theme}`, { 'profile.elevation': elevation });
      const e = await edges(page);
      test.info().annotations.push({ type: 'edge', description: `${theme} ${elevation}: side ${e.side.toFixed(2)}, bottom ${e.bottom.toFixed(2)}` });
      if (elevation === 'flat') { today[theme] = e; continue; }
      const t = today[theme];
      expect(Math.max(e.side, e.bottom), `${theme} ${elevation}`).toBeGreaterThanOrEqual(Math.max(t.side, t.bottom) - 0.02);
      expect(e.side, `${theme} ${elevation} side`).toBeGreaterThanOrEqual(e.page - 0.02);
      // dark: the line of today, no shadow (no darker band under the box)
      if (theme === 'dark') expect(Math.abs(e.bottom - t.bottom), `${theme} ${elevation} bottom`).toBeLessThan(0.05);
    }
  }
});

test('app icons (F165): a logo tile and its fallback glyph are one size, the loaded tile leaves the skeleton', async ({ page }) => {
  await open(page, 'brand=paper&route=kit&theme=light');
  const list = page.locator('[aria-label="App-Icons"]');
  await list.scrollIntoViewIfNeeded();
  const tiles = list.locator('.ds-row__lead .ds-ichip');
  await expect(tiles).toHaveCount(3);
  await expect(tiles.nth(0)).toHaveClass(/ds-ichip--logo/);
  await expect(tiles.nth(0)).not.toHaveClass(/ds-ichip--loading/);
  await expect(tiles.nth(1)).not.toHaveClass(/ds-ichip--logo/);
  // The letters as generated content since v1.29 (F179)
  await expect(tiles.nth(2)).toHaveAttribute('data-text', 'Fi');
  const sizes = await tiles.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
  expect(new Set(sizes.map((s) => s.join('x'))).size).toBe(1);
});
