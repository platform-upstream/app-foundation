// The cards of the whats-new module (lab ?wn=cards opens them by themselves, ?wn=page previews):
// - they open over the page, one feature per card; "Weiter" walks, "Fertig" closes for good;
// - the picture and the text keep their size from card to card, nothing leaves the card;
// - swipe position, dots and button agree; Escape closes; a preview opens at its card;
// - a person who has begun is left alone; reduced motion shows the finished picture.
import { expect, test, type Page } from '@playwright/test';

const open = async (page: Page, wn = 'cards', extra = '') => {
  await page.goto(`./?brand=paper&route=home&theme=light&wn=${wn}${extra}`);
};
const dialog = (page: Page) => page.locator('dialog.wn-cards');

test.describe('WhatsNewCards', () => {
  test('one card per feature, the same frame on each, closed at the end', async ({ page }) => {
    await open(page);
    await expect(dialog(page)).toBeVisible();
    const cards = dialog(page).locator('.wn-card');
    await expect(cards).toHaveCount(3);
    await page.evaluate(() => Promise.all(document.querySelector('dialog.wn-cards')!.getAnimations().map((a) => a.finished)));
    const go = dialog(page).locator('.wn-go');
    const frames: string[] = [];
    for (let n = 0; n < 3; n++) {
      await expect(dialog(page).locator('.wn-cards__dots i').nth(n)).toHaveAttribute('data-on', '');
      await expect(cards.nth(n)).not.toHaveAttribute('aria-hidden');
      await expect(cards.nth(n).locator('.wn-scene')).toHaveAttribute('data-play', 'run');
      await expect.poll(() => cards.nth(n).evaluate((el) => Math.abs(el.getBoundingClientRect().left - el.parentElement!.getBoundingClientRect().left))).toBeLessThan(1);
      const m = await cards.nth(n).evaluate((el) => {
        const d = el.closest('dialog')!.getBoundingClientRect();
        const s = el.querySelector('.wn-scene')!.getBoundingClientRect();
        const p = el.querySelector('.wn-card__text ul')!.getBoundingClientRect();
        const b = el.closest('dialog')!.querySelector('.wn-go')!.getBoundingClientRect();
        return { scene: `${Math.round(s.width)}x${Math.round(s.height)}`, sceneHeight: s.height, textAbove: p.bottom <= b.top, inside: d.top >= 0 && d.bottom <= innerHeight + 0.5 && b.bottom < d.bottom, wide: b.width / d.width };
      });
      frames.push(m.scene);
      expect(m.sceneHeight, 'room for the picture').toBeGreaterThan(150);
      expect(m.textAbove, 'the text ends above the button').toBe(true);
      expect(m.inside, 'the card stays in the window').toBe(true);
      expect(m.wide, 'the button spans the card').toBeGreaterThan(0.8);
      await expect(go).toHaveText(n < 2 ? 'Weiter' : 'Fertig');
      await go.click();
    }
    expect(new Set(frames).size, `the picture keeps its size: ${frames}`).toBe(1);
    await expect(dialog(page)).toHaveCount(0);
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
    await expect(thumb.locator('.wn-window').first()).toBeVisible();
    await thumb.click();
    await expect(dialog(page).locator('.wn-cards__dots i').nth(1)).toHaveAttribute('data-on', '');
    await expect(dialog(page).locator('.wn-card').nth(1)).toBeInViewport({ ratio: 0.9 });
    await dialog(page).getByRole('button', { name: 'Schliessen' }).click();
    await expect(dialog(page)).toHaveCount(0);
  });

  test('reduced motion: nothing moves, the picture is complete', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await expect(dialog(page)).toBeVisible();
    expect(await dialog(page).evaluate((d) => d.getAnimations({ subtree: true }).length)).toBe(0);
    await expect(dialog(page).locator('.wn-card').first().locator('.wn-window')).toHaveCSS('opacity', '1');
  });

  test('a double tap on the way to the last card does not close it', async ({ page }) => {
    await open(page);
    const go = dialog(page).locator('.wn-go');
    await go.click();
    await expect(dialog(page).locator('.wn-card').nth(1).locator('.wn-scene')).toHaveAttribute('data-play', 'run');
    await page.waitForTimeout(700);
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
  const record = (page: Page) => page.evaluate(() => [localStorage.getItem('whats-new:lab'), localStorage.getItem('whats-new-cards:lab')]);

  test('an app without a file leaves no record; the first file introduces its cards whatever their age', async ({ page }) => {
    await file(page, null);
    await open(page, 'live', '&page');
    await expect(page.getByText('Noch keine Neuigkeiten')).toBeVisible();
    expect(await record(page)).toEqual([null, null]);
    await page.unrouteAll();
    await file(page, [entry('v2', 1, feature('Neu', 'folder')), entry('v1', 60, feature('Alt', 'steps'))]);
    await open(page, 'live');
    await expect(dialog(page).locator('.wn-card h2')).toHaveText(['Neu', 'Alt']);
  });

  test('a second visit shows only what is new', async ({ page }) => {
    await file(page, [entry('v2', 1, feature('Neu', 'folder')), entry('v1', 60, feature('Alt', 'steps'))]);
    await page.addInitScript(() => {
      localStorage.setItem('whats-new-cards:lab', JSON.stringify({ keys: ['x'], day: '2020-01-01' }));
    });
    await open(page, 'live');
    await expect(dialog(page).locator('.wn-card h2')).toHaveText(['Neu']);
  });

  test('a reload half way keeps the unseen cards, a name nobody draws gets the icon', async ({ page }) => {
    await file(page, [entry('v2', 1, feature('Eins', 'constructor'), feature('Zwei', 'folder'))]);
    await open(page, 'live');
    await expect(dialog(page).locator('.wn-scene').first().locator('.wn-i')).toBeVisible();
    await expect.poll(async () => JSON.parse((await record(page))[1] ?? '{}').keys).toEqual(['Eins']);
    await page.reload();
    await page.waitForTimeout(1800);
    await expect(dialog(page)).toHaveCount(0);
    await page.evaluate(() => localStorage.setItem('whats-new-cards:lab', JSON.stringify({ keys: ['Eins'], day: '2020-01-01' })));
    await page.reload();
    await expect(dialog(page).locator('.wn-card h2')).toHaveText(['Zwei']);
  });

  // Chromium laid the previews out again and again (aspect-ratio around nested grids and a size
  // container): one pressed button on the history took seconds, WebKit was never slow.
  test('the history and its cards lay out at once', async ({ page }) => {
    const scenes = ['steps', 'folder', 'search', 'steps', 'folder'];
    await file(page, [1, 2, 3].map((v) => entry(`v${v}`, v, ...scenes.map((s, n) => feature(`Karte ${v}.${n}`, s)))));
    await open(page, 'live', '&page');
    await expect(page.locator('.wn-thumb .wn-window')).toHaveCount(15);
    const relayout = (button: string) => page.evaluate((sel) => {
      const el = document.querySelector<HTMLElement>(sel)!;
      el.style.paddingTop = '3px';
      const from = performance.now();
      void document.body.offsetHeight;
      return performance.now() - from;
    }, button);
    expect(await relayout('.wn-again button'), 'ms for one layout of the history').toBeLessThan(400);
    await page.locator('.wn-again button').first().click();
    await expect(dialog(page).locator('.wn-card')).toHaveCount(5);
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
