// The walk-through of the whats-new module (lab ?wn=cards opens it by itself, ?wn=page previews):
// - it opens over the page: an overview with a tile per topic, then a slide per feature; "Weiter" and
//   "Zurück" walk, "Fertig" closes for good;
// - the picture keeps its size from slide to slide, nothing leaves the window, the words need no scrolling;
// - the picture plays through in about two seconds and rests, the words are all there at once;
// - swipe position, dots and buttons agree; Escape closes; a preview opens at its card;
// - a person who has begun is left alone; reduced motion shows the finished picture.
import { expect, test, type Page } from '@playwright/test';

const open = async (page: Page, wn = 'cards', extra = '') => {
  await page.goto(`./?brand=paper&route=home&theme=light&wn=${wn}${extra}`);
};
const dialog = (page: Page) => page.locator('dialog.wn-cards');
const dot = (page: Page, n: number) => dialog(page).locator('.wn-cards__dots button').nth(n);
const still = (page: Page, n: number) => expect.poll(() => dialog(page).locator('.wn-card').nth(n).evaluate((el) => Math.abs(el.getBoundingClientRect().left - el.parentElement!.getBoundingClientRect().left))).toBeLessThan(1);

test.describe('WhatsNewCards', () => {
  test('an overview and a slide per feature, the same frame on each, closed at the end', async ({ page }) => {
    await open(page);
    await expect(dialog(page)).toBeVisible();
    const cards = dialog(page).locator('.wn-card');
    await expect(cards).toHaveCount(4);
    await expect(dialog(page).locator('.wn-tile')).toHaveText(['Suche', 'Ordner', 'Ablauf']);
    await page.evaluate(() => Promise.all(document.querySelector('dialog.wn-cards')!.getAnimations().map((a) => a.finished)));
    const go = dialog(page).locator('.wn-go');
    const frames: string[] = [];
    const small = page.viewportSize()!.height < 640;
    for (let n = 0; n < 4; n++) {
      await expect(dot(page, n)).toHaveAttribute('aria-current', 'true');
      await expect(cards.nth(n)).not.toHaveAttribute('inert');
      await still(page, n);
      const m = await cards.nth(n).evaluate((el) => {
        const d = el.closest('dialog')!.getBoundingClientRect();
        const s = el.querySelector('.wn-scene')!.getBoundingClientRect();
        const w = el.querySelector('.wn-card__text')!;
        const b = el.closest('dialog')!.querySelector('.wn-go')!.getBoundingClientRect();
        const pic = el.querySelector('.wn-pic, .wn-tiles')!.getBoundingClientRect();
        return { scene: `${Math.round(s.width)}x${Math.round(s.height)}`, pic: pic.width, within: pic.left >= s.left - 0.5 && pic.right <= s.right + 0.5, more: w.scrollHeight - w.clientHeight, wide: w.scrollWidth - w.clientWidth, inside: d.top >= 0 && d.bottom <= innerHeight + 0.5 && b.bottom < d.bottom && b.right < d.right };
      });
      frames.push(m.scene);
      expect(m.pic, 'room for the picture').toBeGreaterThan(240);
      expect(m.within, 'the picture stays on its stage').toBe(true);
      expect(m.wide, 'nothing runs out sideways').toBeLessThanOrEqual(0);
      if (!small) expect(m.more, 'the words need no scrolling').toBeLessThanOrEqual(0);
      expect(m.inside, 'the walk-through stays in the window').toBe(true);
      await expect(go).toHaveText(n < 3 ? 'Weiter' : 'Fertig');
      await expect(dialog(page).locator('.wn-back')).toHaveCount(n ? 1 : 0);
      await page.waitForTimeout(420); // a second tap at once would count as the first
      await go.click();
    }
    expect(new Set(frames).size, `the picture keeps its size: ${frames}`).toBe(1);
    await expect(dialog(page)).toHaveCount(0);
  });

  test('the picture plays through at once, the words do not wait for it', async ({ page }) => {
    await open(page);
    await dialog(page).locator('.wn-tile').nth(1).click();
    await expect(dot(page, 2)).toHaveAttribute('aria-current', 'true');
    const card = dialog(page).locator('.wn-card').nth(2);
    const scene = card.locator('.wn-scene');
    const words = await card.locator('.wn-card__text').innerText();
    expect(words).toContain('Rückgängig');
    await expect(scene, 'finished soon').toHaveAttribute('data-p', '2', { timeout: 3000 });
    await page.waitForTimeout(2500);
    await expect(scene, 'and rests there').toHaveAttribute('data-p', '2');
    await expect(scene.locator('.wn-pic')).toHaveCSS('opacity', '1');
    await expect(scene, 'then it runs again').toHaveAttribute('data-p', '0', { timeout: 5000 });
    expect(await card.locator('.wn-card__text').innerText()).toBe(words);
    await dialog(page).locator('.wn-back').click();
    await expect(dot(page, 1)).toHaveAttribute('aria-current', 'true');
  });

  test('Escape closes', async ({ page }) => {
    await open(page);
    await expect(dialog(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toHaveCount(0);
  });

  test('a person who has begun is left alone', async ({ page }) => {
    await open(page);
    await page.waitForSelector('.ds-content');
    await page.mouse.move(5, 300);
    await page.mouse.wheel(0, 10).catch(() => page.keyboard.press('Shift'));
    await page.waitForTimeout(1600);
    await expect(dialog(page)).toHaveCount(0);
  });

  test('a preview in the history opens at its card', async ({ page }) => {
    await open(page, 'page');
    const thumb = page.locator('.wn-thumb').nth(1);
    await expect(thumb.locator('.wn-pic').first()).toBeVisible();
    await thumb.click();
    await expect(dot(page, 2)).toHaveAttribute('aria-current', 'true');
    await expect(dialog(page).locator('.wn-card').nth(2)).toBeInViewport({ ratio: 0.9 });
    await dialog(page).getByRole('button', { name: 'Schliessen' }).click();
    await expect(dialog(page)).toHaveCount(0);
  });

  test('reduced motion: nothing moves, the picture is complete', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await expect(dialog(page)).toBeVisible();
    expect(await dialog(page).evaluate((d) => d.getAnimations({ subtree: true }).length)).toBe(0);
    await dialog(page).locator('.wn-tile').nth(1).click();
    await still(page, 2);
    await expect(dialog(page).locator('.wn-card').nth(2).locator('.wn-scene')).toHaveAttribute('data-p', '2');
    expect(await dialog(page).evaluate((d) => d.getAnimations({ subtree: true }).length)).toBe(0);
  });

  test('a double tap on the way to the last slide does not close it', async ({ page }) => {
    await open(page);
    const go = dialog(page).locator('.wn-go');
    for (const n of [1, 2]) { await go.click(); await still(page, n); await page.waitForTimeout(450); }
    await go.evaluate((b: HTMLElement) => { b.click(); setTimeout(() => b.click(), 250); });
    await page.waitForTimeout(900);
    await expect(go).toHaveText('Fertig');
    await expect(dialog(page)).toBeVisible();
  });
});

// The real store (?wn=live) with a file the test answers: what this device keeps, and when.
test.describe('WhatsNewCards on a device', () => {
  const day = (ago: number) => new Date(Date.now() - ago * 86_400_000).toISOString().slice(0, 10);
  const feature = (title: string, scene: string) => ({ icon: 'folder', title, text: 'Ein Satz dazu.', scene, from: [title] });
  const entry = (id: string, ago: number, ...features: unknown[]) => ({ id, date: day(ago), title: id, features, fixes: [] });
  const file = (page: Page, entries: unknown[] | null) => page.route('**/whats-new.json', (r) => (entries ? r.fulfill({ json: { version: 1, language: 'de', entries } }) : r.fulfill({ status: 404, body: '' })));
  const record = (page: Page) => page.evaluate(() => [localStorage.getItem('whats-new:lab'), localStorage.getItem('whats-new-steps:lab')]);

  test('an app without a file leaves no record; the first file introduces its cards whatever their age', async ({ page }) => {
    await file(page, null);
    await open(page, 'live', '&page');
    await expect(page.getByText('Noch keine Neuigkeiten')).toBeVisible();
    expect(await record(page)).toEqual([null, null]);
    await page.unrouteAll();
    await file(page, [entry('v2', 1, feature('Neu', 'folder')), entry('v1', 60, feature('Alt', 'steps'))]);
    await open(page, 'live');
    await expect(dialog(page).locator('.wn-card h2')).toHaveText(['Zwei Dinge sind neu', 'Neu', 'Alt']);
  });

  test('a second visit shows only what is new', async ({ page }) => {
    await file(page, [entry('v2', 1, feature('Neu', 'folder')), entry('v1', 60, feature('Alt', 'steps'))]);
    await page.addInitScript(() => {
      localStorage.setItem('whats-new-steps:lab', JSON.stringify({ keys: ['x'], day: '2020-01-01' }));
    });
    await open(page, 'live');
    await expect(dialog(page).locator('.wn-card h2')).toHaveText(['Neu']);
  });

  test('a reload half way keeps the unseen cards, a name nobody draws gets the icon', async ({ page }) => {
    await file(page, [entry('v2', 1, feature('Eins', 'constructor'), feature('Zwei', 'folder'))]);
    await open(page, 'live');
    await dialog(page).locator('.wn-tile').first().click();
    await expect(dialog(page).locator('.wn-card').nth(1).locator('.wn-i')).toBeVisible();
    await expect.poll(async () => JSON.parse((await record(page))[1] ?? '{}').keys).toEqual(['Eins']);
    await page.reload();
    await page.waitForTimeout(1800);
    await expect(dialog(page)).toHaveCount(0);
    await page.evaluate(() => localStorage.setItem('whats-new-steps:lab', JSON.stringify({ keys: ['Eins'], day: '2020-01-01' })));
    await page.reload();
    await expect(dialog(page).locator('.wn-card h2')).toHaveText(['Zwei']);
  });

  // Chromium laid the previews out again and again (aspect-ratio around nested grids and a size
  // container): one pressed button on the history took seconds, WebKit was never slow.
  test('the history and its cards lay out at once', async ({ page }) => {
    const scenes = ['steps', 'folder', 'search', 'steps', 'folder'];
    await file(page, [1, 2, 3].map((v) => entry(`v${v}`, v, ...scenes.map((s, n) => feature(`Karte ${v}.${n}`, s)))));
    await open(page, 'live', '&page');
    await expect(page.locator('.wn-thumb .wn-pic')).toHaveCount(15);
    const relayout = (button: string) => page.evaluate((sel) => {
      const el = document.querySelector<HTMLElement>(sel)!;
      el.style.paddingTop = '3px';
      const from = performance.now();
      void document.body.offsetHeight;
      return performance.now() - from;
    }, button);
    expect(await relayout('.wn-again button'), 'ms for one layout of the history').toBeLessThan(400);
    await page.locator('.wn-again button').first().click();
    await expect(dialog(page).locator('.wn-card')).toHaveCount(6);
    expect(await relayout('.wn-go'), 'ms for one layout of the cards').toBeLessThan(400);
  });

  test('hold takes open cards away', async ({ page }) => {
    await file(page, [entry('v2', 1, feature('Eins', 'steps'), feature('Zwei', 'folder'))]);
    await open(page, 'live');
    await expect(dialog(page)).toBeVisible();
    await page.evaluate(() => dispatchEvent(new Event('lab-hold')));
    await expect(dialog(page)).toHaveCount(0);
    // (React cleans up a moment after the dialog has left the page)
    await expect(page.locator('html')).not.toHaveAttribute('data-sheet-open', { timeout: 500 });
  });
});
