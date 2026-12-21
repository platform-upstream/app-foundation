// The soft keyboard as iOS Safari has it (registry module `keyboard`): the layout viewport keeps its
// height, only window.visualViewport shrinks (and Safari may pan it, offsetTop). Playwright cannot
// open a soft keyboard, so visualViewport is replaced before the page loads by a stand-in whose
// height and offsetTop the test sets, with the resize and scroll events iOS sends. Checked: the
// focused field with its label sits inside the visible part and inside its scroller (page form,
// sheet form, the last field of a long page and of a long sheet, a panned page, the next field),
// the sheet sits on the keyboard, nothing is left over when it closes, and a desktop is untouched.
// Runs at 390×844 with touch in WebKit (iphone-402) and Chromium (desktop-chromium-1440).
import { expect, test, type Locator, type Page } from '@playwright/test';
import { settle, watchErrors } from './foundation/phone-audit.ts';

const PHONE = { width: 390, height: 844 };
const KEYBOARD = 336; // an iPhone keyboard with the suggestion bar
const RUNS = new Set(['iphone-402', 'desktop-chromium-1440']);

test.use({ viewport: PHONE, hasTouch: true, isMobile: true });
test.skip(({ browserName }) => browserName === 'firefox', 'isMobile is not supported in Firefox');

/** visualViewport stand-in: window.__keyboard(height, offsetTop) opens (height > 0), pans or closes it. */
async function fakeKeyboard(page: Page) {
  await page.addInitScript(() => {
    const viewport = new EventTarget();
    const state = { keyboard: 0, top: 0 };
    Object.defineProperties(viewport, {
      height: { get: () => window.innerHeight - state.keyboard },
      width: { get: () => window.innerWidth },
      offsetTop: { get: () => state.top },
      offsetLeft: { get: () => 0 },
      pageTop: { get: () => window.scrollY + state.top },
      pageLeft: { get: () => 0 },
      scale: { get: () => 1 },
    });
    Object.defineProperty(window, 'visualViewport', { configurable: true, get: () => viewport });
    (window as unknown as { __keyboard: (h: number, top?: number) => void }).__keyboard = (height, top = 0) => {
      state.keyboard = height;
      state.top = top;
      viewport.dispatchEvent(new Event('resize'));
      viewport.dispatchEvent(new Event('scroll'));
    };
  });
}

const keyboard = (page: Page, height: number, top = 0) =>
  page.evaluate(([h, t]) => (window as unknown as { __keyboard: (h: number, top?: number) => void }).__keyboard(h!, t), [height, top]);

async function open(page: Page, query: string) {
  await fakeKeyboard(page);
  await page.goto(`./?${query}`);
  await page.waitForSelector('.app-shell-main');
  await settle(page);
}

interface Seen { top: number; bottom: number; visibleTop: number; visibleBottom: number; scrollerTop: number; scrollerBottom: number }

/** The field's region ([data-keyboard-reveal], else the field), the visible band and its scroller's box. */
const seen = (field: Locator) => field.evaluate((el): Seen => {
  const region = (el.closest('[data-keyboard-reveal]') ?? el).getBoundingClientRect();
  let scroller: Element | null = el.parentElement;
  while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
  const box = (scroller ?? document.documentElement).getBoundingClientRect();
  const vv = window.visualViewport!;
  return { top: region.top, bottom: region.bottom, visibleTop: vv.offsetTop, visibleBottom: vv.offsetTop + vv.height, scrollerTop: box.top, scrollerBottom: box.bottom };
});

async function expectInView(field: Locator, what: string) {
  await expect.poll(async () => {
    const s = await seen(field);
    return s.top >= Math.max(s.visibleTop, s.scrollerTop) - 0.5 && s.bottom <= Math.min(s.visibleBottom, s.scrollerBottom) + 0.5;
  }, { message: `${what}: label and field above the keyboard and inside their scroller` }).toBe(true);
}

const keyboardOpen = (page: Page) => page.evaluate(() => document.documentElement.classList.contains('keyboard-open'));

test.beforeEach(({}, info) => {
  test.skip(!RUNS.has(info.project.name), 'one WebKit and one Chromium run at 390 px');
});

test('page form: the field and its label come above the keyboard, the next field too', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, 'brand=paper&route=form&theme=light');
  const date = page.getByLabel('Datum');
  await date.focus();
  await keyboard(page, KEYBOARD);
  await expect.poll(() => keyboardOpen(page)).toBe(true);
  await expectInView(date, 'Datum');
  const s = await seen(date);
  expect(s.top, 'moved to the upper middle, not to the keyboard edge').toBeLessThan((Math.max(s.visibleTop, s.scrollerTop) + Math.min(s.visibleBottom, s.scrollerBottom)) / 2);
  // The keyboard's "next" key: focus moves while the keyboard stays up.
  const note = page.getByLabel('Notiz');
  await note.focus();
  await expectInView(note, 'Notiz (textarea)');
  // Closing: no class, no keyboard variables, the document not scrolled.
  await note.blur();
  await keyboard(page, 0);
  await expect.poll(() => keyboardOpen(page)).toBe(false);
  expect(await page.evaluate(() => [getComputedStyle(document.documentElement).getPropertyValue('--keyboard-inset'), window.scrollY])).toEqual(['', 0]);
  expect(errors()).toEqual([]);
});

test('the last field of a long page comes above the keyboard', async ({ page }) => {
  await open(page, 'brand=finance&route=form&theme=light');
  await page.evaluate(() => {
    const end = document.querySelector('.app-shell-main .ds-form-col') ?? document.querySelector('.app-shell-main')!;
    end.insertAdjacentHTML('beforeend', '<div style="height:1200px"></div><label data-testid="last">Letztes Feld <input type="text" data-testid="last-input"></label>');
  });
  const last = page.getByTestId('last-input');
  await last.focus();
  await keyboard(page, KEYBOARD);
  await expectInView(last, 'last field of the page');
});

test('Safari panned the page: the shell and the field follow the visible part', async ({ page }) => {
  await open(page, 'brand=omni&route=form&theme=light');
  const date = page.getByLabel('Datum');
  await date.focus();
  await keyboard(page, KEYBOARD, 120);
  await expectInView(date, 'Datum, page panned by 120');
});

async function openFormSheet(page: Page) {
  await page.getByText('Formular-Sheet').click();
  const sheet = page.locator('dialog.ds-sheet[open]');
  await expect(sheet).toBeVisible();
  await settle(page);
  return sheet;
}

test('sheet form: the sheet sits on the keyboard, the field is visible inside it, no leftovers on close', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, 'brand=paper&route=sheets&theme=light');
  const sheet = await openFormSheet(page);
  const before = await sheet.boundingBox();
  const rate = page.getByLabel('Sollzins in %');
  await rate.focus();
  await keyboard(page, KEYBOARD);
  await expect.poll(async () => Math.round(((await sheet.boundingBox())!.y + (await sheet.boundingBox())!.height)), { message: 'the sheet ends on the keyboard' }).toBe(PHONE.height - KEYBOARD);
  const box = (await sheet.boundingBox())!;
  expect(box.y, 'the sheet top stays on screen').toBeGreaterThanOrEqual(0);
  await expectInView(rate, 'Sollzins in the sheet');
  // Safari panned by 100: the sheet still ends on the keyboard (the visible bottom).
  await keyboard(page, KEYBOARD, 100);
  await expect.poll(async () => { const b = (await sheet.boundingBox())!; return Math.round(b.y + b.height); }).toBe(PHONE.height - KEYBOARD + 100);
  await expectInView(rate, 'Sollzins, page panned');
  // Closed: back on the bottom edge, as before.
  await rate.blur();
  await keyboard(page, 0);
  await expect.poll(() => keyboardOpen(page)).toBe(false);
  await expect.poll(async () => JSON.stringify(await sheet.boundingBox())).toBe(JSON.stringify(before));
  expect(errors()).toEqual([]);
});

test('the last field of a long sheet form comes above the keyboard', async ({ page }) => {
  await open(page, 'brand=acme&route=sheets&theme=light');
  await openFormSheet(page);
  await page.evaluate(() => {
    document.querySelector('dialog[open] > .ds-sheet__body')!.insertAdjacentHTML('beforeend', '<div style="height:900px"></div><label>Ganz unten <input type="text" data-testid="sheet-last"></label>');
  });
  const last = page.getByTestId('sheet-last');
  await last.focus();
  await keyboard(page, KEYBOARD);
  await expectInView(last, 'last field of the sheet');
  const body = await page.locator('dialog[open] > .ds-sheet__body').boundingBox();
  expect(body!.y + body!.height, 'the body ends above the keyboard').toBeLessThanOrEqual(PHONE.height - KEYBOARD + 0.5);
});

test('focus without a keyboard moves nothing (hardware keyboard, desktop)', async ({ page }) => {
  await open(page, 'brand=paper&route=form&theme=light');
  const scroll = () => page.evaluate(() => document.querySelector('.app-shell-main')!.scrollTop);
  const start = await scroll();
  await page.evaluate(() => (document.querySelector('textarea') as HTMLTextAreaElement).focus({ preventScroll: true }));
  await page.waitForTimeout(700);
  expect(await keyboardOpen(page)).toBe(false);
  expect(await scroll(), 'no reveal without a keyboard').toBe(start);
});

test('a plain page without the shell: the document scrolls the field to the upper middle and stays', async ({ page }) => {
  // keyboard.ts as it is installed, types stripped, on a page with nothing else (no shell, no sheet).
  // @ts-expect-error Node module, the lab has no @types/node
  const { readFileSync } = await import('node:fs');
  // @ts-expect-error Node module
  const { stripTypeScriptTypes } = await import('node:module');
  const source = stripTypeScriptTypes(readFileSync(new URL('../src/foundation/keyboard.ts', import.meta.url), 'utf8')) as string;
  await fakeKeyboard(page);
  await page.goto('./');
  const fields = Array.from({ length: 24 }, (_, i) => `<p style="margin:0 16px 24px"><label>Feld ${i + 1}<br><input type="text" data-testid="f${i + 1}" style="font-size:16px;width:90%;height:44px"></label></p>`).join('');
  await page.setContent(`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0"><h1 style="height:200px;margin:0">Seite</h1>${fields}</body>`);
  await page.addScriptTag({ type: 'module', content: `${source}\nwatchKeyboard();\nwindow.__watching = true;` });
  await page.waitForFunction(() => (window as unknown as { __watching?: boolean }).__watching === true);
  const field = page.getByTestId('f7');
  await field.evaluate((el) => (el as HTMLInputElement).focus({ preventScroll: true }));
  await keyboard(page, KEYBOARD);
  await expectInView(field, 'plain page');
  const s = await seen(field);
  expect(s.top, 'not at the keyboard edge: in the upper half of what is visible').toBeLessThan((s.visibleTop + s.visibleBottom) / 2);
  const y = await page.evaluate(() => window.scrollY);
  expect(y, 'the document scrolled').toBeGreaterThan(0);
  await field.blur();
  await keyboard(page, 0);
  await expect.poll(() => keyboardOpen(page)).toBe(false);
  expect(await page.evaluate(() => window.scrollY), 'a plain page keeps its position when the keyboard closes').toBe(y);
});
