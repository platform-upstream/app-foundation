// Fundament "Paket B" (2026-12-19): the form controls on React Aria (AmountField, DatePicker,
// DateRangePicker, DateField, ComboField, CheckboxField, RadioGroupField, Form). Each review case
// of the prototype review (review-proto.md, findings 1–10) is one test here; they run on a phone
// (WebKit, touch) and a desktop (Chromium), the rest of the matrix skips them.
import { expect, test, type Locator, type Page, type TestInfo } from '@playwright/test';

const RUNS = ['desktop-chromium-1440', 'iphone-402'];
const TODAY = new Date('2026-12-19T10:00:00');

function only(info: TestInfo) {
  test.skip(!RUNS.includes(info.project.name), 'the controls behave alike on the other devices');
}
const touch = (info: TestInfo) => !!info.project.use.hasTouch;

async function open(page: Page) {
  await page.clock.setFixedTime(TODAY);
  await page.goto('./?brand=finance&route=controls');
  await page.waitForSelector('.app-shell-main');
  await expect(page.getByRole('textbox', { name: 'Betrag' })).toBeVisible();
}

const amount = (page: Page) => page.getByRole('textbox', { name: 'Betrag' });
const sign = (page: Page) => page.getByRole('button', { name: /^(Ausgabe|Einnahme), zu/ });
const save = (page: Page) => page.getByRole('button', { name: 'Speichern' });
const toastOf = (page: Page, text: RegExp) => page.locator('[data-toast-id]').filter({ hasText: text });
const saved = (page: Page) => toastOf(page, /^Buchung gespeichert/);
const rangeGroup = (page: Page) => page.locator('.ds-datefield--range');

/** Types a date into the segments of a date field (the day segment first, RAC moves on). */
async function typeDate(segments: Locator, digits: string) {
  await segments.first().focus();
  await segments.page().keyboard.type(digits);
}

async function pickCategory(page: Page, info: TestInfo, label: string) {
  if (touch(info)) {
    await page.getByRole('button', { name: /^Kategorie/ }).tap();
    const sheet = page.getByRole('dialog', { name: 'Kategorie' });
    await expect(sheet).toBeVisible();
    await sheet.getByRole('option', { name: label }).tap();
    await expect(sheet).toBeHidden();
  } else {
    const box = page.getByRole('combobox', { name: 'Kategorie' });
    await box.fill(label.slice(0, 3));
    await page.getByRole('option', { name: label }).click();
  }
}

/** The fields the schema needs besides the amount: a category, a period, the confirmation. */
async function fillRest(page: Page, info: TestInfo) {
  await pickCategory(page, info, 'Miete');
  const parts = rangeGroup(page).locator('.ds-datefield__part');
  await typeDate(parts.nth(0).getByRole('spinbutton'), '01122026');
  await typeDate(parts.nth(1).getByRole('spinbutton'), '31122026');
  const box = page.getByRole('checkbox', { name: /Beleg ist vollständig/ });
  if (touch(info)) await page.getByText('Beleg ist vollständig').tap();
  else await page.getByText('Beleg ist vollständig').click();
  await expect(box).toBeChecked();
}

async function press(page: Page, info: TestInfo, button: Locator) {
  if (touch(info)) await button.tap();
  else await button.click();
}

test('1: an unreadable amount blocks the save and shows its error, it never saves the old value', async ({ page }, info) => {
  only(info);
  await open(page);
  await fillRest(page, info);
  await amount(page).fill('12,3456');
  await page.keyboard.press('Tab');
  await press(page, info, save(page));
  await expect(page.getByText('Höchstens zwei Nachkommastellen.')).toBeVisible();
  await expect(toastOf(page, /^Ein Feld braucht noch eine Angabe/)).toBeVisible();
  await expect(saved(page)).toHaveCount(0);
  await expect(amount(page)).toHaveAttribute('aria-invalid', 'true');
  if (!touch(info)) await expect(amount(page), 'the focus goes to the first invalid field').toBeFocused();
});

test('2: after an unreadable amount the typed text stays with its error (no jump back)', async ({ page }, info) => {
  only(info);
  await open(page);
  // "12,345" may be 12’345 or 12.345: an error that asks back, the text stays
  await amount(page).fill('12,345');
  await page.keyboard.press('Tab');
  await expect(amount(page)).toHaveValue('12,345');
  await expect(amount(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText(/^Meinst du 12’345\?/)).toBeVisible();
  await amount(page).fill('12,3456');
  await page.keyboard.press('Tab');
  await expect(amount(page)).toHaveValue('12,3456');
  await expect(page.getByText('Höchstens zwei Nachkommastellen.')).toBeVisible();
  // Corrected, the error goes and the value is tidied on leaving
  await amount(page).fill('12,34');
  await page.keyboard.press('Tab');
  await expect(amount(page)).toHaveValue('12.34');
  await expect(page.getByText('Höchstens zwei Nachkommastellen.')).toHaveCount(0);
});

test('3: Enter in the amount commits what was typed, then saves it', async ({ page }, info) => {
  only(info);
  await open(page);
  await fillRest(page, info);
  await amount(page).fill('1250,00');
  await amount(page).press('Enter');
  await expect(saved(page)).toContainText('−1’250.00 CHF · Miete');
  await expect(amount(page)).toHaveValue('1’250.00');
});

test('4: a category can be changed again and again by a tap or click', async ({ page }, info) => {
  only(info);
  await open(page);
  for (const label of ['Miete', 'Strom', 'Velo', 'Miete']) {
    await pickCategory(page, info, label);
    if (touch(info)) await expect(page.getByRole('button', { name: /^Kategorie/ })).toContainText(label);
    else await expect(page.getByRole('combobox', { name: 'Kategorie' })).toHaveValue(label);
  }
  if (touch(info)) {
    // Escape on an empty search closes the sheet, the focus is back on the field
    const field = page.getByRole('button', { name: /^Kategorie/ });
    await field.tap();
    await expect(page.getByRole('dialog', { name: 'Kategorie' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Kategorie' })).toBeHidden();
    await expect(field).toBeFocused();
  }
});

test('5: a typed or pasted minus (-, −, –) sets the sign to Ausgabe, it is never dropped', async ({ page }, info) => {
  only(info);
  await open(page);
  await fillRest(page, info);
  for (const minus of ['-', '−', '–']) {
    await press(page, info, sign(page));
    await expect(sign(page)).toHaveAccessibleName(/^Einnahme/);
    await amount(page).fill(`${minus}20,00`);
    await expect(sign(page), minus).toHaveAccessibleName(/^Ausgabe/);
    await expect(amount(page)).toHaveValue('20,00');
  }
  await amount(page).press('Enter');
  await expect(saved(page)).toContainText('−20.00 CHF');
});

test('6: Zurücksetzen puts the sign back with the value', async ({ page }, info) => {
  only(info);
  await open(page);
  await expect(sign(page)).toHaveAccessibleName(/^Ausgabe/);
  await press(page, info, sign(page));
  await expect(sign(page)).toHaveAccessibleName(/^Einnahme/);
  await press(page, info, page.getByRole('button', { name: 'Zurücksetzen' }));
  await expect(sign(page)).toHaveAccessibleName(/^Ausgabe/);
  await expect(amount(page)).toHaveValue('84.60');
});

test('7: broken groupings, letters between digits and exponents are errors, "1.234" asks back', async ({ page }, info) => {
  only(info);
  await open(page);
  const rueck = page.getByRole('textbox', { name: 'Rückerstattung' });
  for (const typed of ['1..2', '1,23,4', '1.2.3,4', '12 EUR 50', '1e3', '10000000000000000.01']) {
    await rueck.fill(typed);
    await rueck.press('Tab');
    await expect(rueck, typed).toHaveAttribute('aria-invalid', 'true');
    await expect(rueck, typed).toHaveValue(typed);
  }
  await rueck.fill('1.234');
  await rueck.press('Tab');
  await expect(page.getByText(/^Meinst du 1’234\?/)).toBeVisible();
  for (const [typed, shown] of [['CHF 1\'234.50', '1’234.50'], ['1 234,50', '1’234.50'], [',5', '0.50'], ['12,00 €', '12.00']]) {
    await rueck.fill(typed!);
    await rueck.press('Tab');
    await expect(rueck, typed).toHaveValue(shown!);
    await expect(rueck, typed).not.toHaveAttribute('aria-invalid', 'true');
  }
});

test('8: a typed date after max and a reversed period are errors at once, in German', async ({ page }, info) => {
  only(info);
  await open(page);
  const datum = page.locator('.ds-datefield').filter({ has: page.getByText('Datum', { exact: true }) });
  await typeDate(datum.getByRole('spinbutton'), '24122026');
  await expect(page.getByText('Spätestens am 19.12.2026.')).toBeVisible();
  await expect(page.getByText(/Der Wert muss/)).toHaveCount(0);
  const parts = rangeGroup(page).locator('.ds-datefield__part');
  await typeDate(parts.nth(0).getByRole('spinbutton'), '20122026');
  await typeDate(parts.nth(1).getByRole('spinbutton'), '01122026');
  await expect(page.getByText('Das Ende liegt vor dem Anfang.')).toBeVisible();
  // The hidden inputs hold no period while it is reversed; the form names are the app's only
  await expect(page.locator('input[name="von"]')).toHaveValue('');
  await expect(page.locator('input[type="date"][name]')).toHaveCount(0);
});

test('9: the calendar gives the focus back to its button (Escape and a pick)', async ({ page }, info) => {
  only(info);
  await open(page);
  const datum = page.locator('.ds-datefield').filter({ has: page.getByText('Datum', { exact: true }) });
  const button = datum.getByRole('button', { name: 'Kalender öffnen' });
  await press(page, info, button);
  await expect(page.getByRole('grid')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('grid')).toBeHidden();
  await expect(button).toBeFocused();
  await press(page, info, button);
  const yesterday = page.getByRole('button', { name: 'Gestern' });
  await expect(yesterday).toBeVisible();
  // Monatsende lies after max (today): not offered
  await expect(page.getByRole('button', { name: 'Monatsende' })).toHaveCount(0);
  await press(page, info, yesterday);
  await expect(page.getByRole('grid')).toBeHidden();
  await expect(button).toBeFocused();
  await expect(page.locator('input[name="datum"]')).toHaveValue('2026-12-18');
});

test('10: the calendar and React Aria are not in the first load; the calendar comes with the date field', async ({ page }, info) => {
  only(info);
  const scripts: string[] = [];
  page.on('request', (r) => { if (r.resourceType() === 'script') scripts.push(new URL(r.url()).pathname); });
  await page.clock.setFixedTime(TODAY);
  await page.goto('./?brand=finance&route=overview');
  await page.waitForSelector('.app-shell-main');
  await page.waitForLoadState('networkidle');
  expect(scripts.filter((s) => /controls-|DesignCalendar-/.test(s)), 'first load').toEqual([]);
  await page.goto('./?brand=finance&route=controls');
  await expect(amount(page)).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(scripts.some((s) => /DesignCalendar-/.test(s)), 'not before the date field is used').toBe(false);
  const datum = page.locator('.ds-datefield').filter({ has: page.getByText('Datum', { exact: true }) });
  await press(page, info, datum.getByRole('button', { name: 'Kalender öffnen' }));
  await expect(page.getByRole('grid')).toBeVisible();
  expect(scripts.some((s) => /DesignCalendar-/.test(s))).toBe(true);
});

test('choices: checkbox and radio rows are 44 px or more, a tap anywhere on the row toggles', async ({ page }, info) => {
  only(info);
  await open(page);
  for (const name of ['Privatkonto', 'Gemeinschaftskonto', 'Beleg aufbewahren', 'Beleg ist vollständig']) {
    const row = page.locator('.ds-choicerow').filter({ hasText: name }).first();
    const box = await row.boundingBox();
    expect(box!.height, name).toBeGreaterThanOrEqual(44);
  }
  await press(page, info, page.getByText('Gemeinschaftskonto', { exact: true }));
  await expect(page.getByRole('radio', { name: /Gemeinschaftskonto/ })).toBeChecked();
  await press(page, info, page.getByText('Mit Partner teilen'));
  await expect(page.getByRole('checkbox', { name: /Mit Partner teilen/ })).toBeChecked();
  // Every new field takes part in the keyboard module (it scrolls the focused field into view)
  const fields = page.locator('.ds-form-col [data-keyboard-reveal]');
  expect(await fields.count()).toBeGreaterThanOrEqual(9);
});

test('form: a phone shows the first invalid field and the error toast leaves the save button free', async ({ page }, info) => {
  only(info);
  await open(page);
  await press(page, info, save(page));
  await expect(toastOf(page, /Felder brauchen noch eine Angabe/)).toBeVisible();
  await expect(page.getByText('Bitte eine Kategorie wählen.')).toBeVisible();
  await expect(page.getByText('Bitte bestätigen, dass der Beleg vollständig ist.')).toBeVisible();
  // Where it comes to rest, not on its way in
  await page.locator('[data-toast-id]').first().evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => undefined))));
  const toast = await page.locator('[data-toast-id]').filter({ hasText: /Angabe/ }).first().boundingBox();
  const button = await save(page).boundingBox();
  if (toast && button) {
    const overlap = toast.y < button.y + button.height && button.y < toast.y + toast.height && toast.x < button.x + button.width && button.x < toast.x + toast.width;
    expect(overlap, 'toast over the save button').toBe(false);
  }
});

test('reset: Zurücksetzen (a reset button) drops kept text and the errors', async ({ page }, info) => {
  only(info);
  await open(page);
  const rueck = page.getByRole('textbox', { name: 'Rückerstattung' });
  await rueck.fill('abc');
  await rueck.press('Tab');
  await expect(rueck).toHaveAttribute('aria-invalid', 'true');
  const parts = rangeGroup(page).locator('.ds-datefield__part');
  await typeDate(parts.nth(0).getByRole('spinbutton'), '20122026');
  await typeDate(parts.nth(1).getByRole('spinbutton'), '01122026');
  await expect(page.getByText('Das Ende liegt vor dem Anfang.')).toBeVisible();
  await press(page, info, save(page));
  await expect(page.getByText('Bitte eine Kategorie wählen.')).toBeVisible();
  await press(page, info, page.getByRole('button', { name: 'Zurücksetzen' }));
  await expect(rueck).toHaveValue('');
  await expect(rueck).not.toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('Das Ende liegt vor dem Anfang.')).toHaveCount(0);
  await expect(page.getByText('Bitte eine Kategorie wählen.')).toHaveCount(0);
  await expect(amount(page)).toHaveValue('84.60');
});

test('csp: React Aria adds no <style> of its own; the press rule comes from components.css', async ({ page }) => {
  await open(page);
  expect(await page.locator('style#react-aria-pressable-style').count()).toBe(0);
  const pressable = page.locator('[data-react-aria-pressable]').first();
  // Chromium writes the same value as "manipulation"
  await expect(pressable).toHaveCSS('touch-action', /^(pan-x pan-y pinch-zoom|manipulation)$/);
});

test('sheet: the calendar and the combo box open above a Sheet and take a click (desktop)', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-chromium-1440', 'popovers are a desktop thing; a phone uses sheets');
  await open(page);
  await page.getByRole('button', { name: 'Im Sheet' }).click();
  const sheet = page.getByRole('dialog', { name: 'Im Sheet' });
  await expect(sheet).toBeVisible();
  await sheet.getByRole('button', { name: 'Kalender öffnen' }).click();
  const cal = page.locator('.ds-calpop');
  await expect(cal).toBeVisible();
  // a real click: Playwright fails it when something else (the dialog) is on top
  await cal.getByRole('button', { name: /15\. Dezember 2026/ }).click();
  await expect(cal).toBeHidden();
  await expect(sheet.getByRole('group', { name: 'Datum im Sheet' }).getByRole('spinbutton').first()).toHaveText('15');
  const box = sheet.getByRole('combobox', { name: 'Kategorie im Sheet' });
  await box.fill('Mie');
  await page.getByRole('option', { name: 'Miete' }).click();
  await expect(box).toHaveValue('Miete');
  await expect(sheet).toBeVisible();
});

test('a date segment takes a tap over the field\'s full height, not only its text box', async ({ page }, info) => {
  only(info);
  await open(page);
  const datum = page.locator('.ds-datefield').filter({ has: page.getByText('Datum', { exact: true }) });
  const group = (await datum.locator('.ds-datefield__group').boundingBox())!;
  for (const seg of await datum.getByRole('spinbutton').all()) {
    const hit = await seg.evaluate((el, g) => {
      const r = el.getBoundingClientRect(); const x = r.left + r.width / 2;
      return [document.elementFromPoint(x, g.y + 3) === el, document.elementFromPoint(x, g.y + g.height - 3) === el, r.height, g.height];
    }, group);
    expect(hit[0] && hit[1], `a ${hit[2]} px segment takes taps over the ${hit[3]} px field`).toBe(true);
  }
});
