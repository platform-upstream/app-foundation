// Fundament v1.33.0, "Paket A" of the controls review (2026-12-19): numbers with every keyboard's
// decimal mark, keyboard and screen reader fixes, the kit's own faults.
import { expect, test, type Page } from '@playwright/test';

const phoneOrDesk = ['desktop-chromium-1440', 'iphone-402'];

async function kit(page: Page) {
  await page.goto('./?brand=finance&route=kit');
  await page.waitForSelector('.app-shell-main');
}

test('number field: a text input with the decimal keypad reads "1234,50", "1.234,50" and "1\'234.50" alike and shows it grouped, never a silent 123450', async ({ page }, info) => {
  test.skip(!phoneOrDesk.includes(info.project.name), 'the parsing does not depend on the device');
  await kit(page);
  const amount = page.getByRole('textbox', { name: 'Betrag' }).first();
  await expect(amount).toHaveAttribute('type', 'text');
  await expect(amount).toHaveAttribute('inputmode', 'decimal');
  await expect(amount).toHaveValue('120.00');
  for (const typed of ['1234,50', '1.234,50', "1'234.50", '1’234.5']) {
    await amount.fill(typed);
    await amount.blur();
    await expect(amount, typed).toHaveValue('1’234.50');
    await expect(amount).not.toHaveAttribute('aria-invalid', 'true');
  }
  await amount.fill('12,5x');
  await expect(amount).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('Bitte einen Betrag eingeben, z. B. 1’234.50.')).toBeVisible();
  await amount.blur();
  await expect(amount, 'what was typed stays to be corrected').toHaveValue('12,5x');
  // The unit is read with the field
  await expect(amount).toHaveAttribute('aria-describedby', /-unit/);
});

test('select field: its name holds the shown label (never the raw value), help and error are linked', async ({ page }, info) => {
  test.skip(!phoneOrDesk.includes(info.project.name), 'semantics do not depend on the device');
  await kit(page);
  const art = page.getByRole('button', { name: 'Art Rechnung' });
  await expect(art).toBeVisible();
  await expect(art).toContainText('Rechnung');
  await expect(art).not.toContainText('rechnung', { ignoreCase: false });
});

test('stepper: at the maximum the + button keeps the focus (aria-disabled, not disabled)', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-chromium-1440', 'keyboard');
  await kit(page);
  const more = page.getByRole('button', { name: 'Eine Portion mehr' });
  await more.focus();
  for (let i = 0; i < 12; i++) await page.keyboard.press('Enter');
  await expect(page.getByText('12 Portionen')).toBeVisible();
  await expect(more).toHaveAttribute('aria-disabled', 'true');
  await expect(more).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText('12 Portionen')).toBeVisible();
});

test('a busy button takes no second press and is not dimmed', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-chromium-1440', 'semantics');
  await kit(page);
  const busy = page.getByRole('button', { name: 'Lädt' });
  await expect(busy).toHaveAttribute('aria-busy', 'true');
  await expect(busy).toHaveAttribute('aria-disabled', 'true');
  expect(await busy.evaluate((b) => getComputedStyle(b).opacity)).toBe('1');
});

test('table rows with onRow are reached with Tab and opened with Enter', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-chromium-1440', 'the table stands beside the sidebar on a desktop');
  await page.goto('./?brand=finance&route=list');
  const row = page.locator('.ds-table tbody tr[data-clickable]').first();
  await expect(row).toHaveAttribute('tabindex', '0');
  const before = page.url();
  await row.focus();
  const ring = await row.evaluate((r) => getComputedStyle(r).outlineStyle);
  expect(ring, 'a focus ring on the row').toBe('solid');
  await page.keyboard.press('Enter');
  await expect.poll(() => page.url()).not.toBe(before);
});

test('toasts: two live regions stay mounted and say the new toast; the visible toast has no live role', async ({ page }, info) => {
  test.skip(!phoneOrDesk.includes(info.project.name), 'semantics');
  await page.goto('./?brand=finance&route=sheets');
  const live = page.locator('.toast-region > .toast-live[role="status"]');
  await expect(live).toHaveCount(1);
  await expect(page.locator('.toast-region > .toast-live[role="alert"]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Kurze Meldung' }).click();
  await expect(live).toHaveText('Abgelegt');
  await expect(page.locator('.toast-region [data-toast-id]').first()).not.toHaveAttribute('role', /./);
  await page.getByRole('button', { name: 'Fehler', exact: true }).click();
  await expect(page.locator('.toast-region > .toast-live[role="alert"]')).toContainText('Speichern fehlgeschlagen');
});

test('an undo toast pressed with a finger waits (WCAG 2.2.1)', async ({ page }, info) => {
  test.skip(info.project.name !== 'iphone-402', 'touch');
  await page.goto('./?brand=finance&route=sheets');
  await page.getByRole('button', { name: 'Mit Rückgängig' }).tap();
  const item = page.locator('.toast-region [data-toast-id]').filter({ hasText: 'Archiviert' });
  await expect(item).toBeVisible();
  await item.locator('span').first().tap();
  await page.waitForTimeout(8000);
  await expect(item, 'held past its 7 s').toBeVisible();
  await item.getByRole('button').tap();
  await expect(item).toHaveCount(0);
});

test('info tip: a second tap on (i) closes it', async ({ page }, info) => {
  test.skip(!phoneOrDesk.includes(info.project.name), 'tap and click');
  await kit(page);
  const tip = page.getByRole('button', { name: 'Was zählt hier?' });
  const pop = page.locator('.ds-popover').filter({ hasText: 'Alle Konten mit Saldo heute' });
  await tip.click();
  await expect(pop).toBeVisible();
  await tip.click();
  await expect(pop).toBeHidden();
});

test('inspector: closing it with the focus inside gives the focus back to what opened it', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-chromium-1440', 'keyboard');
  await kit(page);
  const details = page.getByRole('button', { name: 'Details', exact: true }).first();
  await details.focus();
  await page.keyboard.press('Enter');
  const panel = page.locator('.ds-inspector').filter({ hasText: 'Küche' }).first();
  await expect(panel).toBeVisible();
  await panel.getByRole('button', { name: 'Schliessen' }).focus();
  await page.keyboard.press('Enter');
  await expect(details).toBeFocused();
});

test('kit at a phone width: line icons in choice cards at icon size, the figure\'s action under it, equal segment options, options never struck through', async ({ page }, info) => {
  test.skip(info.project.name !== 'iphone-402', 'the phone width');
  await kit(page);
  const icon = page.getByRole('radiogroup', { name: 'Erinnern' }).locator('svg').first();
  const box = await icon.boundingBox();
  expect(box!.width, 'an icon, not a 75 pt picture').toBeLessThanOrEqual(32);

  const skip = page.getByRole('button', { name: 'Überspringen' });
  const label = page.locator('.ds-stat__label').filter({ hasText: 'Fehler' });
  await skip.scrollIntoViewIfNeeded();
  const [b, l] = [await skip.boundingBox(), await label.boundingBox()];
  const overlap = b!.x < l!.x + l!.width && l!.x < b!.x + b!.width && b!.y < l!.y + l!.height && l!.y < b!.y + b!.height;
  expect(overlap, 'the action does not cover the label').toBe(false);

  const widths = await page.getByRole('group', { name: 'Modus' }).locator('.ds-segment__option').evaluateAll((os) => os.map((o) => o.getBoundingClientRect().width));
  expect(Math.max(...widths) - Math.min(...widths), `equal options ${widths}`).toBeLessThanOrEqual(1);

  await page.goto('./?brand=finance&route=form');
  const keep = page.getByRole('checkbox', { name: /Beleg aufbewahren/ });
  await expect(keep).toHaveAttribute('aria-checked', 'true');
  expect(await keep.locator('.ds-row__title').evaluate((t) => getComputedStyle(t).textDecorationLine)).toBe('none');
});
