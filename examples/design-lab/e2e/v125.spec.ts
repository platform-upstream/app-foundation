// The building blocks and fixes of v1.25.0: the docked sheet on a phone, the large title fitted
// before the first paint (and its count without moving the page), long groups that draw their
// first screen, the booking row (meta line and middle), check buttons in a person's colour,
// paused or done, a disabled option, compact choice tiles with a hint or an icon, the controlled
// and optimistic add field, the stat band's icons, charts, actions and loading state, the toast
// button that keeps a field's focus, the inspector at the window's edge and the split in panes.
import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, query: string) {
  await page.goto(`./?${query}`);
  await page.waitForSelector('.app-shell-main');
}
const width = (page: Page) => page.viewportSize()?.width ?? 0;
const kit = (page: Page) => open(page, 'brand=paper&route=kit&theme=light');

test('sheet on a phone: docked at the bottom edge and the sides, only the top corners round (F127)', async ({ page }) => {
  test.skip(width(page) >= 744, 'a dialog in the middle from 744');
  await open(page, 'brand=paper&route=sheets&theme=light');
  await page.getByRole('button', { name: /Kleines Sheet/ }).click();
  const sheet = page.locator('dialog.ds-sheet[open]');
  await expect(sheet).toBeVisible();
  await page.waitForTimeout(700);
  const box = (await sheet.boundingBox())!;
  const view = page.viewportSize()!;
  expect(box.x).toBeLessThanOrEqual(0.5);
  expect(box.x + box.width).toBeGreaterThanOrEqual(view.width - 0.5);
  expect(box.y + box.height).toBeGreaterThanOrEqual(view.height - 0.5);
  const radii = await sheet.evaluate((e) => { const s = getComputedStyle(e); return [s.borderTopLeftRadius, s.borderBottomLeftRadius]; });
  expect(parseFloat(radii[0])).toBeGreaterThan(8);
  expect(parseFloat(radii[1])).toBe(0);
});

test('large title: fitted before the first paint, no later change (F145)', async ({ page }) => {
  test.skip(width(page) >= 900, 'the phone head with its buttons');
  // At the first frame a new head is painted in, note what it carries; compare with the end
  await page.addInitScript(() => {
    const w = window as unknown as { __heads: string[] };
    w.__heads = [];
    // After every change of the page, note the head as the next frame paints it: read once that
    // frame's rendering is done (a task after its animation callbacks, where the head is fitted
    // since v1.26, F150)
    new MutationObserver(() => {
      requestAnimationFrame(() => setTimeout(() => {
        const head = document.querySelector('.ds-largetitle');
        if (head) w.__heads.push(`${head.hasAttribute('data-stacked')}/${head.hasAttribute('data-shrunk')}`);
      }));
    }).observe(document, { childList: true, subtree: true, characterData: true });
  });
  // Fonts in first (a font swap changes the fit by itself), then a new head by a route switch
  await open(page, 'brand=omni&route=home&theme=light');
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => {
    (window as unknown as { __heads: string[] }).__heads = [];
    history.pushState(null, '', '?brand=omni&route=settings&theme=light');
    dispatchEvent(new PopStateEvent('popstate'));
  });
  await expect(page.locator('.ds-largetitle h1').first()).toHaveText('Einstellungen');
  await page.waitForTimeout(500);
  const first = await page.evaluate(() => (window as unknown as { __heads: string[] }).__heads[0]);
  const now = await page.locator('.ds-largetitle').first().evaluate((h) => `${h.hasAttribute('data-stacked')}/${h.hasAttribute('data-shrunk')}`);
  expect(first, 'the head as first painted').toBe(now);
});

test('large title: a count does not make the title line taller (F140)', async ({ page }) => {
  await open(page, 'brand=paper&route=list&theme=light');
  const h1 = page.locator('.ds-largetitle h1').first();
  await expect(h1.locator('.ds-count')).toBeVisible();
  const [whole, title] = await h1.evaluate((e) => [e.getBoundingClientRect().height, e.firstElementChild!.getBoundingClientRect().height]);
  expect(Math.abs(whole - title), `h1 ${whole} vs its title ${title}`).toBeLessThanOrEqual(0.5);
});

test('group long: the first 24 rows are drawn at once, later rows skip (F129)', async ({ page }) => {
  await open(page, 'brand=paper&route=list&theme=light&bench=200');
  const group = page.locator('.ds-group--long').first();
  await expect(group).toBeAttached();
  const cv = await group.evaluate((g) => [...g.children].slice(0, 30).map((li) => getComputedStyle(li).contentVisibility));
  expect(cv.slice(0, 24).every((v) => v !== 'auto'), cv.join(',')).toBe(true);
  expect(cv[29]).toBe('auto');
});

test('booking row: the category under name and amount on a phone, the purpose as a centred column from 744 (F143)', async ({ page }) => {
  await kit(page);
  const row = page.getByRole('list', { name: 'Buchungen' }).locator('.ds-row').first();
  await row.scrollIntoViewIfNeeded();
  const meta = row.locator('.ds-row__meta-line');
  await expect(meta).toHaveText('Lebensmittel');
  const [r, m, end] = await Promise.all([row.boundingBox(), meta.boundingBox(), row.locator('.ds-row__end').boundingBox()]);
  const middle = row.locator('.ds-row__middle');
  if (width(page) < 744) {
    await expect(middle).toBeHidden();
    // the meta line runs under the value to the row's end
    expect(m!.x + m!.width).toBeGreaterThan(end!.x);
  } else {
    await expect(middle).toBeVisible();
    const mid = (await middle.boundingBox())!;
    // middle and end centred in the row; the meta line stays left of the middle
    expect(Math.abs((end!.y + end!.height / 2) - (r!.y + r!.height / 2))).toBeLessThanOrEqual(2);
    expect(Math.abs((mid.y + mid.height / 2) - (r!.y + r!.height / 2))).toBeLessThanOrEqual(2);
    expect(m!.x + m!.width).toBeLessThanOrEqual(mid.x + 0.5);
  }
  await expect(row.locator('.ds-dot')).toHaveCount(1);
  await expect(page.getByRole('list', { name: 'Buchungen' }).locator('.ds-row__value').nth(1)).toHaveText(/^\+/);
});

test('check buttons: a person\'s colour, paused without a button, a done mark, a done check taken back (F134)', async ({ page }) => {
  await kit(page);
  const list = page.getByRole('list', { name: 'Aufgaben' });
  await list.scrollIntoViewIfNeeded();
  const wash = list.getByRole('checkbox', { name: 'Wäsche aufhängen erledigt' });
  const ring = await wash.locator('.ds-check').evaluate((e) => getComputedStyle(e).boxShadow);
  const accent = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ds-color-accent'));
  expect(ring).not.toContain(accent.trim());
  await wash.click();
  await expect(wash).toHaveAttribute('aria-checked', 'true');
  const fill = await wash.locator('.ds-check').evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(fill).not.toBe('rgba(0, 0, 0, 0)');
  await expect(list.getByRole('img', { name: 'Pflanzen giessen, pausiert' })).toBeVisible();
  expect(await list.getByRole('img', { name: 'Pflanzen giessen, pausiert' }).locator('.ds-check').evaluate((e) => getComputedStyle(e).borderTopStyle)).toBe('dashed');
  await expect(list.getByRole('checkbox', { name: /Pflanzen/ })).toHaveCount(0);
  await expect(list.getByRole('img', { name: 'Kehricht erledigt' })).toBeVisible();
  const back = list.getByRole('checkbox', { name: 'Altpapier zurücknehmen' });
  await expect(back).toHaveAttribute('aria-checked', 'true');
  await back.click();
  await expect(back).toHaveAttribute('aria-checked', 'false');
});

test('disabled option: dimmed, not chosen by a tap, arrow keys skip it (F131)', async ({ page }) => {
  await kit(page);
  const group = page.getByRole('radiogroup', { name: 'Methode' });
  await group.scrollIntoViewIfNeeded();
  const comic = group.getByRole('radio', { name: /Comic/ });
  await expect(comic).toHaveAttribute('aria-disabled', 'true');
  await comic.click({ force: true });
  await expect(comic).toHaveAttribute('aria-checked', 'false');
  await group.getByRole('radio', { name: /Foto/ }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(group.getByRole('radio', { name: /Freisteller/ })).toHaveAttribute('aria-checked', 'true');
});

test('compact tiles: a hint keeps 8 from the edge, an icon stays icon-sized (F137, F144)', async ({ page }) => {
  await kit(page);
  const effort = page.getByRole('radiogroup', { name: 'Aufwand' });
  await effort.scrollIntoViewIfNeeded();
  for (const tile of await effort.getByRole('radio').all()) {
    const [t, h] = await Promise.all([tile.boundingBox(), tile.locator('.ds-choice__hint').evaluate((e) => {
      const range = document.createRange();
      range.selectNodeContents(e);
      const rects = [...range.getClientRects()];
      return { left: Math.min(...rects.map((r) => r.left)), right: Math.max(...rects.map((r) => r.right)) };
    })]);
    expect(h.left - t!.x, `hint inset left in ${await tile.innerText()}`).toBeGreaterThanOrEqual(7.5);
    expect(t!.x + t!.width - h.right, `hint inset right in ${await tile.innerText()}`).toBeGreaterThanOrEqual(7.5);
  }
  const icon = page.getByRole('radiogroup', { name: 'Wie wichtig' }).locator('.ds-choice__icon svg').first();
  const box = (await icon.boundingBox())!;
  expect(box.width).toBeLessThanOrEqual(24);
});

test('add field: optimistic empties at once, a failure brings the text back (F136)', async ({ page }) => {
  await kit(page);
  const field = page.getByRole('textbox', { name: 'Einkauf' });
  await field.scrollIntoViewIfNeeded();
  await field.fill('Brot');
  await field.press('Enter');
  await expect(field).toHaveValue('');
  await expect(page.locator('.ds-kit-note').first()).toContainText('Brot');
  await field.fill('Fehler');
  await field.press('Enter');
  await expect(field).toHaveValue('');
  await expect(field).toHaveValue('Fehler');
});

test('toast button while a field holds the focus: the field keeps it and the button acts (F142)', async ({ page }) => {
  await kit(page);
  const field = page.getByRole('textbox', { name: 'Einkauf' });
  await field.scrollIntoViewIfNeeded();
  await field.fill('Eier');
  await field.press('Enter');
  const show = page.locator('.toast-region').getByRole('button', { name: 'Anzeigen' });
  await expect(show).toBeVisible();
  await expect(field).toBeFocused();
  await show.click();
  await expect(page.locator('.toast-region')).toContainText('Angezeigt: Eier');
  await expect(field).toBeFocused();
});

test('stat band: icon, chart and action per figure; loading keeps the height (F139)', async ({ page }) => {
  await kit(page);
  const band = page.locator('.ds-stats').filter({ has: page.locator('.ds-stat__icon') }).first();
  await band.scrollIntoViewIfNeeded();
  await expect(band.locator('.ds-stat__icon')).toHaveCount(3);
  await expect(band.getByRole('button', { name: 'Überspringen' })).toBeVisible();
  // the action is not inside the figure's link
  expect(await band.getByRole('button', { name: 'Überspringen' }).evaluate((b) => b.closest('a') === null)).toBe(true);
  const before = (await band.boundingBox())!.height;
  await page.getByRole('button', { name: 'Laden zeigen' }).click();
  await expect(band).toHaveAttribute('aria-busy', 'true');
  const loading = (await band.boundingBox())!.height;
  expect(Math.abs(loading - before), `band ${before} → ${loading} while loading`).toBeLessThanOrEqual(1);
});

test('media tile: a long title word hyphenates (F133)', async ({ page }) => {
  await kit(page);
  const title = page.getByRole('list', { name: 'Hörspiele' }).locator('.ds-media__title').first();
  expect(await title.evaluate((e) => getComputedStyle(e).hyphens)).toBe('auto');
});

test('inspector at the window edge: a lead, html marked while open, a fade out on closing (F132)', async ({ page }) => {
  await kit(page);
  await page.getByRole('button', { name: 'Panel am Fensterrand' }).click();
  const panel = page.getByRole('complementary', { name: 'Steckdose Küche' });
  await expect(panel).toBeVisible();
  await expect(panel.locator('.ds-inspector__lead')).toBeVisible();
  expect(await panel.evaluate((e) => getComputedStyle(e).position)).toBe('fixed');
  expect(await page.evaluate(() => document.documentElement.hasAttribute('data-ds-inspector'))).toBe(true);
  const box = (await panel.boundingBox())!;
  const view = page.viewportSize()!;
  if (view.width >= 900) expect(view.width - (box.x + box.width)).toBeLessThanOrEqual(16);
  // On a phone above the tab bar since v1.26 (F152; v126.spec.ts)
  else expect(Math.abs(view.height - (box.y + box.height) - (await page.locator('.app-shell-nav').first().evaluate((n) => n.getBoundingClientRect().height)))).toBeLessThanOrEqual(1);
  await panel.getByRole('button', { name: 'Schliessen' }).click();
  await expect(page.locator('.ds-inspector--window')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.hasAttribute('data-ds-inspector'))).toBe(false);
});

test('split in panes: list and detail scroll on their own from the split on (F135)', async ({ page }) => {
  test.skip(width(page) < 1024, 'the split from 1024');
  await open(page, 'brand=paper&route=list&theme=light&split=panes');
  const split = page.locator('.ds-split--panes');
  await expect(split).toBeVisible();
  const [list, detail] = await Promise.all([
    split.locator('.ds-split__list').evaluate((e) => ({ overflow: getComputedStyle(e).overflowY, scrolls: e.scrollHeight > e.clientHeight })),
    split.locator('.ds-split__scroll').evaluate((e) => getComputedStyle(e).overflowY),
  ]);
  expect(list.overflow).toBe('auto');
  expect(list.scrolls).toBe(true);
  expect(detail).toBe('auto');
  const h = (await split.boundingBox())!.height;
  expect(h).toBeGreaterThan(page.viewportSize()!.height * 0.7);
  // the list scrolls, the detail stays
  const top = (await split.locator('.ds-split__detail').boundingBox())!.y;
  await split.locator('.ds-split__list').evaluate((e) => e.scrollBy(0, 400));
  expect((await split.locator('.ds-split__detail').boundingBox())!.y).toBe(top);
});
