// The building blocks of the rc.6 batch on the form route: Select, ChoiceCards, ChipRow wrap and
// single, Segment without a choice, IconButton, Banner; and the shell's scroll padding.
import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, query: string) {
  await page.goto(`./?${query}`);
  await page.waitForSelector('.app-shell-main');
}

test('Select: native, as high as a field, the module chevron', async ({ page }) => {
  await open(page, 'brand=paper&route=form&theme=light');
  const select = page.locator('.ds-field select.ds-input');
  await expect(select).toHaveValue('CHF');
  const field = page.locator('.ds-field input').first();
  const [hs, hf] = await Promise.all([select.evaluate((e) => e.getBoundingClientRect().height), field.evaluate((e) => e.getBoundingClientRect().height)]);
  expect(Math.abs(hs - hf)).toBeLessThanOrEqual(1);
  await expect(page.locator('.ds-field__control--select .ds-field__chev').first()).toBeVisible();
  await select.selectOption('EUR');
  await expect(select).toHaveValue('EUR');
});

test('ChoiceCards: a radio group, arrow keys skip a disabled tile, tiles never under 80', async ({ page }) => {
  await open(page, 'brand=paper&route=form&theme=light');
  const group = page.getByRole('radiogroup', { name: 'Symbol' });
  await expect(group.getByRole('radio', { name: /Haus/ })).toHaveAttribute('aria-checked', 'true');
  await group.getByRole('radio', { name: /Haus/ }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(group.getByRole('radio', { name: /Auto/ })).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(group.getByRole('radio', { name: /Haus/ }), 'Essen is disabled: the choice wraps to the first').toHaveAttribute('aria-checked', 'true');
  const widths = await group.locator('.ds-choice').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width));
  for (const w of widths) expect(w).toBeGreaterThanOrEqual(79.5);
});

test('ChipRow wrap single: lines inside the box, radios, no bleed', async ({ page }) => {
  await open(page, 'brand=paper&route=form&theme=light');
  const row = page.getByRole('radiogroup', { name: 'Grösse' });
  await expect(row.getByRole('radio', { name: 'mittel' })).toHaveAttribute('aria-checked', 'true');
  await row.getByRole('radio', { name: 'gross', exact: true }).click();
  await expect(row.getByRole('radio', { name: 'gross', exact: true })).toHaveAttribute('aria-checked', 'true');
  const [box, parent] = await row.evaluate((e) => [e.getBoundingClientRect(), e.closest('.lab-form, .ds-form-col')!.getBoundingClientRect()].map((r) => ({ l: r.left, r: r.right })));
  expect(box!.l).toBeGreaterThanOrEqual(parent!.l - 0.5);
  expect(box!.r).toBeLessThanOrEqual(parent!.r + 0.5);
});

test('Segment without a choice: no thumb, nothing pressed; a choice shows the thumb; IconButton clears it', async ({ page }) => {
  await open(page, 'brand=paper&route=form&theme=light');
  const seg = page.getByRole('group', { name: 'Schon zurückbezahlt?' });
  await expect(seg).toHaveAttribute('data-empty', '');
  await expect(seg.locator('[aria-pressed="true"]')).toHaveCount(0);
  await expect(seg.locator('.ds-segment__thumb')).toBeHidden();
  await seg.locator('[data-value="ja"]').click();
  await expect(seg.locator('[data-value="ja"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(seg.locator('.ds-segment__thumb')).toBeVisible();
  await page.getByRole('button', { name: 'Antwort leeren' }).click();
  await expect(seg).toHaveAttribute('data-empty', '');
});

test('Banner is a status with its action; the main scroller keeps fields clear of the top bar', async ({ page }) => {
  await open(page, 'brand=paper&route=form&theme=light');
  await expect(page.locator('.ds-banner[role="status"] .ds-textaction')).toHaveText('Vorlage');
  const pad = await page.locator('.app-shell-main').evaluate((e) => getComputedStyle(e).scrollPaddingTop);
  expect(pad).not.toBe('auto');
});

test('a sheet closes with its CloseButton (IconButton, filled, 44)', async ({ page }, info) => {
  await open(page, 'brand=paper&route=home&theme=light&sheet=more');
  const close = page.locator('dialog.ds-sheet[open] .ds-closebtn');
  await expect(close).toBeVisible();
  const box = await close.boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(info.project.use.hasTouch ? 43.5 : 35.5);
  await close.click();
  await expect(page.locator('dialog.ds-sheet[open]')).toHaveCount(0);
});
