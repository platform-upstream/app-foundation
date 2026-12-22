// Fundament v1.49.0: gestures that can be turned round, nothing lost by a stray tap, the focus after a page change.
// The finger is synthetic (PointerEvents), so the same path runs in WebKit and Chromium.
import { expect, test, type Page } from '@playwright/test';

const phone = (name: string) => test.skip(name !== 'iphone-402', 'a finger on a phone');
type Step = { x?: number; y?: number; wait?: number; end?: 'pointerup' | 'pointercancel' };
/** Presses `selector` in the middle and moves by the steps (from the start), one per frame or after `wait` ms. */
async function finger(page: Page, selector: string, steps: Step[], nth = 0) {
  await page.locator(selector).nth(nth).evaluate(async (el, steps) => {
    const r = el.getBoundingClientRect();
    const x0 = r.left + r.width / 2, y0 = r.top + r.height / 2;
    // The finger has its own clock (16 ms a step, or `wait`): its speed must not depend on how busy the machine is
    let t = performance.now();
    const send = (type: string, x: number, y: number) => {
      const event = new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x0 + x, clientY: y0 + y });
      Object.defineProperty(event, 'timeStamp', { value: t });
      el.dispatchEvent(event);
    };
    let x = 0, y = 0;
    send('pointerdown', 0, 0);
    for (const s of steps) {
      await new Promise((done) => (s.wait ? setTimeout(done, s.wait) : requestAnimationFrame(done)));
      t += s.wait ?? 16;
      x = s.x ?? x; y = s.y ?? y;
      send(s.end ?? 'pointermove', x, y);
    }
  }, steps);
}
const row = 'li:has(> .ds-swipe__acts)';
const toasts = '.ds-toast:not([data-leaving])';
const swipeX = (page: Page) => page.locator(row).first().evaluate((li) => Number.parseFloat((li as HTMLElement).style.getPropertyValue('--ds-swipe-x')) || 0);

test('swipe row: a swipe the system breaks off runs nothing; a flick opens; a flick back closes', async ({ page }, info) => {
  phone(info.project.name);
  await page.goto('./?brand=paper&route=list');
  await page.waitForSelector(row);
  await finger(page, row, [{ x: -60 }, { x: -160 }, { x: -260 }, { x: -260, end: 'pointercancel' }]);
  await expect.poll(() => swipeX(page)).toBe(0);
  await expect(page.locator(toasts)).toHaveCount(0);
  await finger(page, row, [{ x: -12 }, { x: -24 }, { x: -36 }, { x: -36, end: 'pointerup' }]);
  expect(await swipeX(page), 'a short flick opens the actions').toBeLessThan(-40);
  await page.locator(row).nth(3).dispatchEvent('pointerdown', { pointerType: 'touch', pointerId: 9 });
  await expect.poll(() => swipeX(page)).toBe(0);
  await finger(page, row, [{ x: -160 }, { x: -260 }, { x: -260, wait: 200 }, { x: -230 }, { x: -200 }, { x: -170, end: 'pointerup' }]);
  expect(await swipeX(page), 'pushed back at the end').toBe(0);
  await expect(page.locator(toasts)).toHaveCount(0);
});

test('toasts: archiving in a row is one message with one undo; a finger swipes it away', async ({ page }, info) => {
  phone(info.project.name);
  await page.goto('./?brand=finance&route=list');
  await page.waitForSelector(row);
  for (let i = 0; i < 4; i++) await finger(page, row, [{ x: -120 }, { x: -260 }, { x: -300, wait: 150 }, { x: -300, wait: 150, end: 'pointerup' }], i);
  await expect(page.locator(toasts)).toHaveText([/^4 archiviert/]);
  await finger(page, toasts, [{ y: 10 }, { y: 20, wait: 200 }, { y: 20, wait: 200, end: 'pointerup' }]);
  await expect(page.locator(toasts), 'too short: it stays').toHaveCount(1);
  await finger(page, toasts, [{ y: 20 }, { y: 50 }, { y: 60, end: 'pointerup' }]);
  await expect(page.locator(toasts)).toHaveCount(0);
});

test('sheet: the last movement decides, a resting finger has no speed, the scrim fades along, no jump on taking it up again', async ({ page }, info) => {
  phone(info.project.name);
  await page.goto('./?brand=finance&route=sheets');
  const open = async () => { await page.getByText('Formular-Sheet').click(); await page.waitForSelector('dialog.ds-sheet[open]'); await page.waitForTimeout(600); };
  const grab = 'dialog[open] .ds-sheet__grab', sheet = page.locator('dialog.ds-sheet[open]');
  await open();
  await finger(page, grab, [{ y: 100 }, { y: 180 }, { y: 180, wait: 150 }, { y: 150 }, { y: 120 }, { y: 90, end: 'pointerup' }]);
  await page.waitForTimeout(400);
  await expect(sheet, 'pushed back up').toHaveCount(1);
  await finger(page, grab, [{ y: 20 }, { y: 40 }, { y: 40, wait: 600, end: 'pointerup' }]);
  await page.waitForTimeout(400);
  await expect(sheet, '40 px and a rest').toHaveCount(1);
  await finger(page, grab, [{ y: 60 }, { y: 200 }]);
  const mid = await sheet.evaluate((d) => ({ part: Number(d.style.getPropertyValue('--sheet-drag-part')), scrim: Number(getComputedStyle(d, '::backdrop').opacity) }));
  expect(mid.part).toBeGreaterThan(0.2);
  if (!Number.isNaN(mid.scrim)) expect(mid.scrim).toBeCloseTo(1 - mid.part, 1);
  const jump = await sheet.evaluate(async (d) => {
    const g = d.querySelector('.ds-sheet__grab')!;
    const send = (type: string, y: number) => g.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: 'touch', clientX: 100, clientY: y }));
    send('pointercancel', 200);
    await new Promise((r) => setTimeout(r, 60));
    const before = d.getBoundingClientRect().top;
    send('pointerdown', 300);
    const after = d.getBoundingClientRect().top;
    send('pointercancel', 300);
    return Math.abs(after - before);
  });
  expect(jump).toBeLessThan(12);
  await finger(page, grab, [{ y: 60 }, { y: 200 }, { y: 200, end: 'pointerup' }]);
  await expect(sheet).toHaveCount(0);
});

test('sheet: closed while it opens it leaves from where it is', async ({ page }, info) => {
  phone(info.project.name);
  await page.goto('./?brand=finance&route=sheets');
  await page.waitForSelector('.ds-row');
  const tops = await page.evaluate(async () => {
    const opener = [...document.querySelectorAll<HTMLElement>('.ds-row')].find((r) => r.textContent!.includes('Formular-Sheet'))!;
    opener.click();
    const frame = () => new Promise((r) => requestAnimationFrame(r));
    let d: HTMLDialogElement | null = null;
    while (!(d = document.querySelector('dialog.ds-sheet[open]'))) await frame();
    for (let i = 0; i < 4; i++) await frame();
    const out = [d.getBoundingClientRect().top];
    d.dispatchEvent(new Event('cancel', { cancelable: true }));
    while (d.open && out.length < 6) { await frame(); if (d.open) out.push(d.getBoundingClientRect().top); }
    return out;
  });
  for (let i = 1; i < tops.length; i++) expect(tops[i]! - tops[i - 1]!, `never back up: ${tops.join(' ')}`).toBeGreaterThan(-60);
});

test('menu: a finger beside it only closes it', async ({ page }, info) => {
  phone(info.project.name);
  await page.goto('./?brand=omni&route=list');
  await page.getByRole('button', { name: 'Aktionen für den Posteingang' }).tap();
  const menu = page.locator('.ds-menu:popover-open');
  await expect(menu).toBeVisible();
  const below = page.locator('button.ds-row, a.ds-row').filter({ visible: true }).last(); // the split's detail holds hidden rows
  await below.scrollIntoViewIfNeeded();
  const before = page.url();
  await below.tap({ force: true });
  await expect(menu).toHaveCount(0);
  await page.waitForTimeout(200);
  expect(page.url()).toBe(before);
  await page.waitForTimeout(700);
  await below.tap();
  await expect.poll(() => page.url(), 'the next tap opens').not.toBe(before);
});

test('page change: the focus goes to the heading, back to the row; the title names the page; the first stop skips the sidebar', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-chromium-1440', 'a keyboard');
  await page.goto('./?brand=finance&route=list');
  await page.waitForSelector('.ds-content button.ds-row, .ds-content [data-clickable]');
  await page.keyboard.press('Tab');
  await expect(page.locator('.ds-skip')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();
  await page.goto('./?brand=finance&route=home');
  const target = page.locator('.ds-content button.ds-row').first();
  const words = await target.textContent();
  await target.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/route=/);
  await expect(page.locator('.app-shell h1')).toBeFocused();
  await expect(page).toHaveTitle(/· Finance$/);
  await page.goBack();
  await expect.poll(() => page.evaluate(() => document.activeElement?.textContent)).toBe(words);
});

test('loading: a skeleton row is as high as a row with two lines', async ({ page }, info) => {
  phone(info.project.name);
  await page.goto('./?brand=finance&probe=rows');
  const h = await page.locator('.ds-row--figure').last().evaluate((r) => {
    const s = document.createElement('div');
    s.className = 'ds-skel-row';
    r.closest('.ds-group')!.append(s);
    return [r.getBoundingClientRect().height, s.getBoundingClientRect().height];
  });
  expect(Math.abs(h[0]! - h[1]!)).toBeLessThanOrEqual(1);
});
