// Navigation motion by kind (motion viewTransition): a tab switches at once on touch, a push lets
// only the incoming page enter (no snapshot), a cross-fade only with a mouse outside WebKit. The
// shell (dock, head) stays painted in every frame: sampled at 30, 70 and 110 ms after the tap with
// elementFromPoint (WebKit lost its named snapshots mid-transition: head and dock vanished).
import { expect, test, type Page, type TestInfo } from '@playwright/test';

const touch = (info: TestInfo) => Boolean(info.project.use.hasTouch);
const phone = (info: TestInfo) => (info.project.use.viewport?.width ?? 0) < 900;

async function open(page: Page, query: string) {
  await page.addInitScript(() => {
    const w = window as unknown as { __vt: number };
    w.__vt = 0;
    const start = Document.prototype.startViewTransition;
    if (start) Document.prototype.startViewTransition = function (this: Document, ...args: Parameters<typeof start>) { w.__vt++; return start.apply(this, args); } as typeof start;
  });
  await page.goto(`./?${query}`);
  await page.waitForSelector('.app-shell-main');
  await page.waitForTimeout(200);
}

/** At 30, 70 and 110 ms after `act`: is the shell element under the dock's centre the dock? */
async function shellFrames(page: Page, act: () => Promise<void>) {
  await page.evaluate(() => {
    const w = window as unknown as { __frames: boolean[]; __mark: number };
    w.__frames = [];
    w.__mark = 0;
    const dock = document.querySelector('.ds-dock')!.getBoundingClientRect();
    const x = dock.left + dock.width / 2;
    const y = dock.top + dock.height / 2;
    const sample = () => {
      const hit = document.elementFromPoint(x, y);
      w.__frames.push(Boolean(hit?.closest('.ds-dock')) && getComputedStyle(document.querySelector('.ds-dock')!).visibility !== 'hidden');
    };
    addEventListener('pointerup', () => {
      for (const ms of [30, 70, 110]) setTimeout(sample, ms);
    }, { once: true, capture: true });
  });
  await act();
  await page.waitForTimeout(250);
  return page.evaluate(() => (window as unknown as { __frames: boolean[] }).__frames);
}

test('a tab on touch switches at once, without a view transition; the dock stays in every frame', async ({ page }, info) => {
  test.skip(!touch(info) || !phone(info), 'touch phones');
  await open(page, 'brand=paper&route=home&theme=light&bar=docked&vt=page');
  const frames = await shellFrames(page, () => page.locator('.ds-dock .ds-tab').nth(1).tap());
  expect(frames).toEqual([true, true, true]);
  expect(await page.evaluate(() => (window as unknown as { __vt: number }).__vt), 'no view transition for a tab on touch').toBe(0);
  await expect(page.locator('.ds-dock .ds-tab').nth(1)).toHaveAttribute('aria-current', 'page');
});

test('a push on touch: only the incoming page enters (data-motion-enter), no snapshot; the dock stays in every frame', async ({ page }, info) => {
  test.skip(!touch(info) || !phone(info), 'touch phones');
  await open(page, 'brand=paper&route=list&theme=light&bar=docked&vt=page');
  const row = page.locator('.ds-group .ds-row').first();
  let marked = false;
  const frames = await shellFrames(page, async () => {
    await row.tap();
    marked = await page.waitForFunction(() => document.querySelector('.app-shell-main')?.getAttribute('data-motion-enter') === 'push', null, { timeout: 500 }).then(() => true, () => false);
  });
  expect(frames).toEqual([true, true, true]);
  expect(marked, 'the page frame is marked for its entrance').toBe(true);
  expect(await page.evaluate(() => (window as unknown as { __vt: number }).__vt), 'no view transition for a push on touch').toBe(0);
  await expect.poll(() => page.evaluate(() => document.querySelector('.app-shell-main')!.hasAttribute('data-motion-enter')), { timeout: 1500 }).toBe(false);
});

test('with a mouse outside WebKit a tab cross-fades; in WebKit it switches at once', async ({ page }, info) => {
  test.skip(touch(info) || phone(info), 'desktop');
  await open(page, 'brand=paper&route=home&theme=light&vt=page');
  await page.locator('.ds-sidebar__item').nth(1).click();
  await page.waitForTimeout(400);
  const n = await page.evaluate(() => (window as unknown as { __vt: number }).__vt);
  const supported = await page.evaluate(() => typeof document.startViewTransition === 'function');
  expect(n).toBe(info.project.use.browserName === 'webkit' || !supported ? 0 : 1);
});
