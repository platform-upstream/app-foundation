// Slider (design module): a tap on the track sets one value and keeps it while a slow save
// answers; a drag moves monotone without a jump back; keys step; the scale sits under the
// thumb's centre. Touch projects drive it with touch pointers, the others with the mouse.
import { expect, test, type Locator, type Page, type TestInfo } from '@playwright/test';

const touch = (info: TestInfo) => Boolean(info.project.use.hasTouch);

async function open(page: Page) {
  await page.goto('./?brand=finance&route=kit&theme=light');
  const slider = page.getByRole('slider', { name: 'Lohnentwicklung pro Jahr' });
  await slider.scrollIntoViewIfNeeded();
  // Every value the slider shows, in order (aria-valuenow), from now on.
  await slider.evaluate((el) => {
    const w = window as unknown as { __seen: number[] };
    w.__seen = [];
    new MutationObserver(() => w.__seen.push(Number(el.getAttribute('aria-valuenow')))).observe(el, { attributes: true, attributeFilter: ['aria-valuenow'] });
  });
  return slider;
}
const seen = (page: Page) => page.evaluate(() => (window as unknown as { __seen: number[] }).__seen);

/** x of a value's thumb centre on the slider. */
async function xOf(slider: Locator, f: number) {
  return slider.evaluate((el, f) => {
    const r = el.getBoundingClientRect();
    const thumb = (el.querySelector('.ds-slider__thumb') as HTMLElement).offsetWidth;
    return { x: r.left + thumb / 2 + (r.width - thumb) * f, y: r.top + r.height / 2 };
  }, f);
}

/** A press, moves and release with touch pointers (WebKit has no touch drag in Playwright). */
async function touchDrag(slider: Locator, points: Array<{ x: number; y: number }>) {
  await slider.evaluate(async (el, points) => {
    const fire = (type: string, p: { x: number; y: number }) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX: p.x, clientY: p.y }));
    fire('pointerdown', points[0]!);
    for (const p of points.slice(1)) {
      await new Promise((r) => requestAnimationFrame(r));
      fire('pointermove', p);
    }
    fire('pointerup', points[points.length - 1]!);
  }, points);
}

test('a tap on the track sets one value and keeps it while the save answers late', async ({ page }, info) => {
  const slider = await open(page);
  const at = await xOf(slider, 0.75);
  if (touch(info)) await touchDrag(slider, [at]);
  else await page.mouse.click(at.x, at.y);
  await expect(slider).toHaveAttribute('aria-valuenow', '3');
  await page.waitForTimeout(1200); // the lab's save answers after 600 ms
  expect(await seen(page), 'one value, no jump back and forth').toEqual([3]);
  await expect(slider).toHaveAttribute('aria-valuetext', '3.0 %');
  await expect(page.locator('.ds-slider-field__value', { hasText: '3.0 %' })).toBeVisible();
});

test('a drag moves monotone, without a jump back after the release', async ({ page }, info) => {
  const slider = await open(page);
  const points = [];
  for (let f = 0.05; f <= 0.95; f += 0.05) points.push(await xOf(slider, f));
  if (touch(info)) await touchDrag(slider, points);
  else {
    await page.mouse.move(points[0]!.x, points[0]!.y);
    await page.mouse.down();
    for (const p of points.slice(1)) await page.mouse.move(p.x, p.y, { steps: 2 });
    await page.mouse.up();
  }
  await page.waitForTimeout(1200);
  const values = await seen(page);
  expect(values.length).toBeGreaterThan(3);
  for (let i = 1; i < values.length; i++) expect(values[i]!, `step ${i}: ${values.join(', ')}`).toBeGreaterThanOrEqual(values[i - 1]!);
  await expect(slider).toHaveAttribute('aria-valuenow', String(values[values.length - 1]));
});

test('keys: arrows step, Page Up and Down a tenth, Home and End the ends', async ({ page }) => {
  const slider = await open(page);
  await slider.focus();
  const now = async () => Number(await slider.getAttribute('aria-valuenow'));
  const start = await now();
  await page.keyboard.press('ArrowRight');
  expect(await now()).toBeCloseTo(start + 0.1, 5);
  await page.keyboard.press('ArrowLeft');
  expect(await now()).toBeCloseTo(start, 5);
  await page.keyboard.press('End');
  expect(await now()).toBe(4);
  await page.keyboard.press('PageDown');
  expect(await now()).toBeCloseTo(3.6, 5);
  await page.keyboard.press('Home');
  expect(await now()).toBe(0);
});

test('the scale: min and max labelled under the track, each tick under its value, the mark stands out', async ({ page }, info) => {
  const slider = await open(page);
  const field = slider.locator('xpath=ancestor::div[contains(@class,"ds-slider-field")][1]');
  const ticks = field.locator('.ds-slider__scale > span');
  await expect(ticks).toHaveText(['0.0 %', '1.0 %', '2.0 %', '3.0 %', '4.0 %']);
  const box = (await slider.boundingBox())!;
  const first = (await ticks.first().boundingBox())!;
  const last = (await ticks.last().boundingBox())!;
  expect(Math.abs(first.x - box.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(last.x + last.width - (box.x + box.width))).toBeLessThanOrEqual(1);
  const mid = (await ticks.nth(2).boundingBox())!;
  const centre = await xOf(slider, 0.5);
  expect(Math.abs(mid.x + mid.width / 2 - centre.x)).toBeLessThanOrEqual(1);
  await expect(field.locator('.ds-slider__scale > span[data-mark]')).toHaveText('1.0 %');
  expect((await slider.boundingBox())!.height, 'the target height (44 on touch, 36 with a mouse)').toBeGreaterThanOrEqual(touch(info) ? 44 : 36);
});

test('the −/+ buttons step once each and save once after they rest', async ({ page }) => {
  const slider = await open(page);
  const start = Number(await slider.getAttribute('aria-valuenow'));
  // Two presses in a row (inside the 400 ms rest): two steps, one save.
  await page.getByRole('button', { name: 'Lohnentwicklung höher' }).click({ clickCount: 2 });
  expect(Number(await slider.getAttribute('aria-valuenow'))).toBeCloseTo(start + 0.2, 5);
  await page.waitForTimeout(1200);
  await expect(page.getByTestId('slider-saves')).toHaveText('1');
});
