// The fixes of v1.27.0 that apps reported after the v1.26.0 round: a page head that reads no layout
// in the navigation task, stat bands whose columns follow their own width and whose loading value
// keeps its box, a check button that slides with its swiping row (and a swipe with the mouse), the
// window inspector capped at half the window from 900 and in its final height from the first frame
// below, a pressed grab button, and the list pane of a split that comes back where it was.
import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, query: string) {
  await page.goto(`./?${query}`);
  await page.waitForSelector('.app-shell-main');
}
const width = (page: Page) => page.viewportSize()?.width ?? 0;
const kit = (page: Page) => open(page, 'brand=paper&route=kit&theme=light');

test('large title: no fonts.ready and no layout read of the head in the navigation task (F157)', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __f157: { armed: boolean; ready: number; reads: string[] } };
    w.__f157 = { armed: false, ready: 0, reads: [] };
    // Reading `document.fonts.ready` lays out the whole new page in Chromium (trace in read)
    let proto: object | null = document.fonts;
    while (proto && !Object.getOwnPropertyDescriptor(proto, 'ready')) proto = Object.getPrototypeOf(proto) as object | null;
    const desc = proto ? Object.getOwnPropertyDescriptor(proto, 'ready') : undefined;
    if (proto && desc?.get) {
      const get = desc.get;
      Object.defineProperty(proto, 'ready', { configurable: true, get(this: FontFaceSet) { if (w.__f157.armed) w.__f157.ready++; return get.call(this); } });
    }
    const rect = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function (this: Element) {
      if (w.__f157.armed && this.closest('.ds-largetitle, .ds-topbar__band')) w.__f157.reads.push(this.className || this.tagName);
      return rect.call(this);
    };
    // From the tap until the next frame's animation callbacks (this one runs first in that frame):
    // what runs here runs in the navigation's task (the commit, its effects), before the frame's layout
    addEventListener('click', () => {
      w.__f157.armed = true;
      requestAnimationFrame(() => { w.__f157.armed = false; });
    }, true);
  });
  await open(page, 'brand=paper&route=detail&theme=light');
  await page.waitForTimeout(300);
  // Onto a tab page whose head has a logo and buttons (a large title to fit)
  if (width(page) < 900) await page.locator('.ds-tabbar .ds-tab').first().click();
  else await page.locator('.ds-sidebar__scroll :is(a, button)').first().click();
  await expect(page.locator('.ds-largetitle')).toBeVisible();
  await page.waitForTimeout(200);
  const seen = await page.evaluate(() => (window as unknown as { __f157: { ready: number; reads: string[] } }).__f157);
  expect(seen.ready, 'document.fonts.ready read in the navigation task').toBe(0);
  expect(seen.reads, 'layout read of the head in the navigation task').toEqual([]);
  // The title is still fitted and the bar still follows the scroller (in the next frame)
  const room = await page.locator('.app-shell-main').evaluate((m) => m.scrollHeight - m.clientHeight);
  if (room > 200) {
    await page.locator('.app-shell-main').evaluate((m) => m.scrollTo(0, m.scrollHeight));
    await expect(page.locator('.ds-topbar')).toHaveAttribute('data-collapsed', '');
  }
});

test('stat band: the columns follow the band, not the window (F158)', async ({ page }) => {
  await kit(page);
  const box = page.locator('.ds-kit-narrow');
  await box.scrollIntoViewIfNeeded();
  // A sheet on a desktop: about 450 wide; four figures two a row (was three and one)
  await box.evaluate((e) => { e.style.maxInlineSize = '450px'; });
  await page.waitForTimeout(150);
  const rows = () => box.locator('.ds-stats').evaluate((dl) => [...dl.children].map((c) => Math.round(c.getBoundingClientRect().top)));
  const narrow = await rows();
  expect(narrow[0]).toBe(narrow[1]);
  expect(narrow[2]).toBeGreaterThan(narrow[0]!);
  expect(narrow[3]).toBe(narrow[2]);
  // A band with room (from 560) puts them side by side again
  if (width(page) >= 820) {
    await box.evaluate((e) => { e.style.maxInlineSize = '640px'; });
    await page.waitForTimeout(150);
    expect(new Set(await rows()).size).toBe(1);
  }
});

test('stat band: the loading value keeps the box of the value (F163)', async ({ page }) => {
  await kit(page);
  const band = page.locator('.ds-kit-narrow .ds-stats');
  await band.scrollIntoViewIfNeeded();
  await expect(band).toHaveAttribute('aria-busy', 'true');
  // The value's element stays while the data come (a layout shift is counted on it otherwise)
  const nums = band.locator('.ds-stat__num');
  await expect(nums).toHaveCount(4);
  // Against the band (on a wide screen the kit's columns rebalance when the button's word changes)
  const rects = () => nums.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); const b = e.closest('.ds-stats')!.getBoundingClientRect(); return { probe: e.getAttribute('data-probe'), top: r.top - b.top, left: r.left - b.left, h: r.height }; }));
  await nums.evaluateAll((els) => els.forEach((e, i) => e.setAttribute('data-probe', String(i))));
  const before = await rects();
  await page.locator('[data-kit="narrow-stats"]').getByRole('button', { name: 'Daten zeigen' }).click();
  await expect(band).not.toHaveAttribute('aria-busy', 'true');
  await page.waitForTimeout(200);
  const after = await rects();
  for (const [i, b] of before.entries()) {
    const a = after[i]!;
    expect(a.probe, 'the same element').toBe(String(i));
    expect(Math.abs(a.top - b.top), JSON.stringify({ b, a })).toBeLessThanOrEqual(0.5);
    expect(Math.abs(a.left - b.left)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(a.h - b.h)).toBeLessThanOrEqual(0.5);
  }
});

test('check button and swipe: the check slides with the row, the li takes its own attributes (F159)', async ({ page }) => {
  await kit(page);
  const li = page.locator('li[data-task="wash"]');
  await li.scrollIntoViewIfNeeded();
  await expect(li).toHaveClass(/kit-task/);
  await expect(li).toHaveClass(/ds-li--swipe/);
  await expect(li).toHaveClass(/ds-li--checkbtn/);
  const at = () => li.evaluate((e) => ({ row: e.querySelector('.ds-row')!.getBoundingClientRect().left, check: e.querySelector('.ds-checkbtn')!.getBoundingClientRect().left }));
  const rest = await at();
  // A swipe to the right (the start action), held before the release
  const box = (await li.boundingBox())!;
  const y = box.y + box.height / 2;
  const x0 = box.x + box.width * 0.4;
  if (page.viewportSize() && (await page.evaluate(() => matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0))) {
    await li.evaluate(async (e, { x0, y }) => {
      const ev = (type: string, x: number) => e.querySelector('.ds-row')!.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 9, pointerType: 'touch', clientX: x, clientY: y, isPrimary: true }));
      ev('pointerdown', x0);
      for (let i = 1; i <= 6; i++) { ev('pointermove', x0 + i * 10); await new Promise((r) => setTimeout(r, 16)); }
    }, { x0, y });
  } else {
    // The mouse swipes too (a trackpad or a mouse drag on a desktop)
    await page.mouse.move(x0, y);
    await page.mouse.down();
    for (let i = 1; i <= 6; i++) await page.mouse.move(x0 + i * 10, y);
  }
  await expect(li).toHaveAttribute('data-swiping', '');
  const moved = await at();
  expect(moved.row - rest.row).toBeGreaterThan(20);
  expect(Math.abs((moved.check - rest.check) - (moved.row - rest.row)), JSON.stringify({ rest, moved })).toBeLessThanOrEqual(1);
  // The start action is not covered by the check
  const free = await li.evaluate((e) => {
    const act = e.querySelector('.ds-swipe__acts--start .ds-swipe__btn')!;
    const r = act.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + Math.min(r.width, 20) / 2, r.top + r.height / 2);
    return act.contains(hit);
  });
  expect(free).toBe(true);
  if (await page.evaluate(() => matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0)) {
    await li.evaluate((e, { x0, y }) => e.querySelector('.ds-row')!.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 9, pointerType: 'touch', clientX: x0 + 60, clientY: y, isPrimary: true })), { x0, y });
  } else {
    await page.mouse.up();
    // The drag did not open the row (no click after a swipe)
    await expect(page.locator('.ds-toast', { hasText: 'Aufgabe' })).toHaveCount(0);
  }
  await expect(li).not.toHaveAttribute('data-swiping', '');
});

test('inspector window from 900: at most half the window, a long detail scrolls inside (F160)', async ({ page }) => {
  test.skip(width(page) < 900, 'the window panel from 900');
  await kit(page);
  await page.getByRole('button', { name: 'Panel am Fensterrand' }).click();
  const panel = page.getByRole('complementary', { name: 'Steckdose Küche' });
  await expect(panel).toBeVisible();
  // A long detail (a light with its circle, cable and photos)
  await panel.locator('.ds-inspector__body').evaluate((b) => { for (let i = 0; i < 40; i++) { const p = document.createElement('p'); p.textContent = `Zeile ${i + 1}`; b.append(p); } });
  await page.waitForTimeout(200);
  const box = (await panel.boundingBox())!;
  const view = page.viewportSize()!;
  expect(box.height).toBeLessThanOrEqual(view.height / 2 + 1);
  expect(box.y).toBeGreaterThanOrEqual(view.height / 2 - 16 - 1);
  const body = await panel.locator('.ds-inspector__body').evaluate((b) => b.scrollHeight > b.clientHeight + 1);
  expect(body).toBe(true);
});

test('inspector grab button: a pressed state (F161)', async ({ page }) => {
  test.skip(test.info().project.name !== 'desktop-chromium-1440', 'pressed with the mouse in Chromium, at a phone size');
  await page.setViewportSize({ width: 390, height: 844 });
  await kit(page);
  const stage = page.getByRole('region', { name: 'Plan mit Panel' });
  await stage.scrollIntoViewIfNeeded();
  await stage.getByRole('button', { name: 'Steckdose wählen' }).click();
  const grab = stage.locator('.ds-inspector__grab--button');
  await expect(grab).toBeVisible();
  await page.waitForTimeout(300);
  const look = () => grab.evaluate((b) => { const s = getComputedStyle(b); const l = getComputedStyle(b.firstElementChild!); return `${s.backgroundColor}|${s.transform}|${l.backgroundColor}|${l.transform}`; });
  const idle = await look();
  const r = (await grab.boundingBox())!;
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await page.mouse.down();
  const pressed = await look();
  await page.mouse.up();
  expect(pressed).not.toBe(idle);
});

test('inspector window below 900: its height and the page room from the first frame, a later detail moves nothing (F166)', async ({ page }) => {
  const name = test.info().project.name;
  // Phones in WebKit; Chromium at a phone size with the CPU slowed down 6x
  test.skip(width(page) >= 900 && name !== 'desktop-chromium-1440', 'the phone panel');
  if (width(page) >= 900) {
    await page.setViewportSize({ width: 390, height: 844 });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  }
  await kit(page);
  await page.evaluate(() => {
    const w = window as unknown as { __f166: { block: string; height: number } | null };
    w.__f166 = null;
    addEventListener('click', () => {
      // The first frame after the tap: before its paint, what the stage sees there
      requestAnimationFrame(() => {
        const panel = document.querySelector('.ds-inspector--window');
        w.__f166 = { block: document.documentElement.style.getPropertyValue('--ds-inspector-block'), height: panel ? panel.getBoundingClientRect().height : -1 };
      });
    }, { capture: true, once: true });
  });
  await page.getByRole('button', { name: 'Panel am Fensterrand' }).click();
  const panel = page.getByRole('complementary', { name: 'Steckdose Küche' });
  await expect(panel).toBeVisible();
  await page.waitForTimeout(300);
  const first = await page.evaluate(() => (window as unknown as { __f166: { block: string; height: number } }).__f166);
  expect(first.height).toBeGreaterThan(0);
  expect(first.block, 'the page room in the first frame').toBe(`${Math.round(first.height)}px`);
  // The medium stop of the room above the tab bar, not the content's height
  const room = await page.evaluate(() => innerHeight - (document.querySelector('.app-shell-nav')?.getBoundingClientRect().height ?? 0) - (document.querySelector('.app-shell-footer')?.getBoundingClientRect().height ?? 0));
  const h = (await panel.boundingBox())!.height;
  expect(Math.abs(h - room * 0.5), `${h} of ${room}`).toBeLessThanOrEqual(2);
  // A detail that fills in after the first paint (photos, an index): nothing moves
  const main = () => page.locator('.app-shell-main').evaluate((m) => m.getBoundingClientRect().height);
  const mainBefore = await main();
  await panel.locator('.ds-inspector__body').evaluate((b) => { for (let i = 0; i < 30; i++) { const p = document.createElement('p'); p.textContent = `Foto ${i + 1}`; b.append(p); } });
  await page.waitForTimeout(300);
  expect(Math.abs((await panel.boundingBox())!.height - h)).toBeLessThanOrEqual(0.5);
  expect(Math.abs((await main()) - mainBefore)).toBeLessThanOrEqual(0.5);
});

test('split in panes: Back brings the list pane back where it was (F162)', async ({ page }) => {
  test.skip(width(page) < 1024, 'the split from 1024');
  await open(page, 'brand=paper&route=list&theme=light&split=panes');
  const pane = page.locator('.ds-split--panes > .ds-split__list');
  await expect(pane).toBeVisible();
  await pane.evaluate((e) => { e.scrollTop = 300; });
  await page.waitForTimeout(150);
  const before = await pane.evaluate((e) => e.scrollTop);
  expect(before).toBeGreaterThan(200);
  // Away to another page (a push) and back
  await page.locator('.ds-sidebar__scroll :is(a, button)').first().click();
  await expect(page).toHaveURL(/route=home/);
  await expect(pane).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(/route=list/);
  await expect(pane).toBeVisible();
  await expect.poll(() => pane.evaluate((e) => e.scrollTop), { timeout: 3000 }).toBeGreaterThan(before - 5);
  expect(Math.abs(await pane.evaluate((e) => e.scrollTop) - before)).toBeLessThanOrEqual(4);
});

// ---------------------------------------------------------------- swipe as in Mail (F167)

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

/** Records any change of the actions' words while the row springs back. */
const watchActs = (page: Page) => page.locator('li[data-task="wash"]').evaluate((li) => {
  const w = window as unknown as { __actsChanged: string[] };
  w.__actsChanged = [];
  new MutationObserver(() => {
    if (li.hasAttribute('data-settling')) w.__actsChanged.push(li.querySelector('.ds-swipe__acts--start')?.textContent ?? '');
  }).observe(li, { subtree: true, childList: true, characterData: true });
});
const actsChanged = (page: Page) => page.evaluate(() => (window as unknown as { __actsChanged: string[] }).__actsChanged);

test('swipe: a tap on an action runs it and closes the row, the actions keep their words while it closes (F167)', async ({ page }) => {
  await kit(page);
  test.skip(!(await touchOnly(page)), 'a finger');
  const li = page.locator('li[data-task="wash"]');
  await li.scrollIntoViewIfNeeded();
  const check = li.locator('.ds-checkbtn');
  await expect(check).toHaveAttribute('aria-checked', 'false');
  await finger(page, 70);
  await expect(li).toHaveAttribute('data-open', '');
  await watchActs(page);
  await li.locator('.ds-swipe__acts--start .ds-swipe__btn').click();
  // ran once, the row closes at once (no second tap) and springs back
  await expect(check).toHaveAttribute('aria-checked', 'true');
  await expect(li).not.toHaveAttribute('data-open', '');
  await expect(li).not.toHaveAttribute('data-settling', '', { timeout: 1000 });
  expect(await li.evaluate((e) => e.style.getPropertyValue('--ds-swipe-x'))).toBe('0px');
  // the action swapped (done → open) only once the row was closed
  expect(await actsChanged(page)).toEqual([]);
  await expect(li.locator('.ds-swipe__acts--start')).toHaveText(/Offen/);
});

test('swipe: a full swipe follows the finger, the first action takes the width, runs once and springs back (F167)', async ({ page }) => {
  await kit(page);
  test.skip(!(await touchOnly(page)), 'a finger');
  const li = page.locator('li[data-task="wash"]');
  await li.scrollIntoViewIfNeeded();
  const check = li.locator('.ds-checkbtn');
  const w = (await li.boundingBox())!.width;
  // Count layout reads on the row while the finger moves (the widths once, when the drag is decided)
  await li.evaluate((e) => {
    const g = window as unknown as { __reads: number };
    g.__reads = 0;
    for (const prop of ['offsetWidth', 'offsetHeight', 'clientWidth'] as const) {
      const d = Object.getOwnPropertyDescriptor(HTMLElement.prototype, prop) ?? Object.getOwnPropertyDescriptor(Element.prototype, prop)!;
      Object.defineProperty(e, prop, { configurable: true, get() { g.__reads++; return d.get!.call(this); } });
    }
    for (const a of e.querySelectorAll<HTMLElement>('.ds-swipe__acts')) {
      const d = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth')!;
      Object.defineProperty(a, 'offsetWidth', { configurable: true, get() { g.__reads++; return d.get!.call(this); } });
    }
  });
  await finger(page, w * 0.85, { steps: 20, hold: true });
  expect(await page.evaluate(() => (window as unknown as { __reads: number }).__reads), 'layout reads during 20 moves').toBeLessThanOrEqual(3);
  await expect(li).toHaveAttribute('data-armed', '');
  // the row follows the finger past its actions (no resistance), the first action fills the gap
  const at = await li.evaluate((e) => ({ x: parseFloat(e.style.getPropertyValue('--ds-swipe-x')), act: e.querySelector('.ds-swipe__acts--start .ds-swipe__btn')!.getBoundingClientRect().width }));
  expect(at.x).toBeGreaterThan(w * 0.8);
  expect(at.act).toBeGreaterThan(w * 0.8);
  await watchActs(page);
  // Let go where the finger is (`finger` starts at 10 % of the row): beside the sidebar the row does not
  // start at 0, and a release further left is a flick back, which rightly runs nothing
  await li.evaluate((e, dx) => {
    const r = e.getBoundingClientRect();
    e.querySelector('.ds-row')!.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 11, pointerType: 'touch', clientX: r.left + r.width * 0.1 + dx, clientY: r.top + r.height / 2, isPrimary: true }));
  }, w * 0.85);
  await expect(check).toHaveAttribute('aria-checked', 'true');
  await expect(li).not.toHaveAttribute('data-settling', '', { timeout: 1000 });
  await expect(check).toHaveAttribute('aria-checked', 'true');
  expect(await actsChanged(page)).toEqual([]);
  expect(await li.evaluate((e) => [e.style.getPropertyValue('--ds-swipe-x'), e.hasAttribute('data-armed')])).toEqual(['0px', false]);
});

test('swipe: no forced layout per move in a trace (F167)', async ({ page, browser }) => {
  test.skip(test.info().project.name !== 'desktop-chromium-1440', 'a Chromium trace, the mouse');
  await kit(page);
  const li = page.locator('li[data-task="wash"]');
  await li.scrollIntoViewIfNeeded();
  const box = (await li.boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.9, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.9 - 20, y);
  await browser.startTracing(page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline.stack'] });
  for (let i = 1; i <= 20; i++) await page.mouse.move(box.x + box.width * 0.9 - 20 - i * 6, y);
  const trace = JSON.parse((await browser.stopTracing()).toString('utf8')) as { traceEvents: Array<{ name: string; args?: { beginData?: { stackTrace?: unknown[] } } }> };
  await page.mouse.up();
  // A layout with a JS stack is forced by a read in a script (an event handler), not the frame's own
  const forced = trace.traceEvents.filter((e) => e.name === 'Layout' && (e.args?.beginData?.stackTrace?.length ?? 0) > 0);
  expect(forced.length, 'forced layouts during 20 moves').toBe(0);
});
