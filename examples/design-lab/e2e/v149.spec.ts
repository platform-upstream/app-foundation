// Fundament v1.49.0 ("Klasse", 2026-12-21): the code review's faults and the row, head and sheet fixes.
import { expect, test, type Page } from '@playwright/test';

const devices = ['desktop-chromium-1440', 'iphone-402'];
const only = (name: string) => test.skip(!devices.includes(name), 'one phone and one desktop tell');
const log = (page: Page) => page.getByTestId('log');
async function open(page: Page, query: string) {
  await page.goto(`./?brand=finance&${query}`);
  await page.waitForSelector('.app-shell-main');
}

test('form: every field with a name shows its error, is marked and gets reported; a reset clears unreadable text', async ({ page }, info) => {
  only(info.project.name);
  await open(page, 'probe=form');
  const form = page.getByTestId('check');
  await form.getByRole('button', { name: 'Prüfen' }).click();
  await expect(log(page)).toHaveText('invalid 4');
  await expect(form.getByRole('textbox', { name: 'Menge' })).toHaveAttribute('aria-invalid', 'true');
  for (const text of ['Menge fehlt', 'Art fehlt', 'Anteil zu klein', 'Format fehlt']) await expect(form.getByText(text)).toBeVisible();
  await form.getByRole('textbox', { name: 'Menge' }).fill('abc');
  await form.getByRole('button', { name: 'Zurück' }).click();
  await expect(form.getByRole('textbox', { name: 'Menge' })).toHaveValue('');
  await expect(form.getByText('Keine Zahl')).toHaveCount(0);
  await page.getByRole('button', { name: 'Ohne Feld' }).click();
  await expect(log(page), 'an error without a field is still reported').toHaveText('lost 1');
});

test('form: a server error informs and never blocks; the same answer shows again', async ({ page }, info) => {
  only(info.project.name);
  await open(page, 'probe=form');
  const form = page.getByTestId('server');
  await expect(form.getByText('Name vergeben')).toBeVisible();
  await form.getByRole('button', { name: 'Senden' }).click();
  await expect(log(page)).toHaveText('sent Max');
  await expect(form.getByText('Name vergeben'), 'the server said it again').toBeVisible();
  await form.getByRole('textbox', { name: 'Name' }).fill('Moritz');
  await expect(form.getByText('Name vergeben'), 'answered by the change').toHaveCount(0);
  await form.getByRole('button', { name: 'Senden' }).click();
  await expect(log(page)).toHaveText('sent Moritz');
});

test('rows: a router link keeps id, press and selection; one radio is always a tab stop; a button in a table row keeps its press', async ({ page }, info) => {
  only(info.project.name);
  await open(page, 'probe=rows');
  const linked = page.locator('#linked[data-router]');
  await expect(linked).toHaveAttribute('aria-current', 'page');
  await linked.click();
  await expect(log(page)).toHaveText('row click');
  const stops = (name: string) => page.getByRole('radiogroup', { name }).getByRole('radio').evaluateAll((els) => els.filter((e) => (e as HTMLElement).tabIndex === 0).map((e) => e.textContent));
  expect(await stops('Kategorie')).toEqual(['Zwei']);
  expect(await stops('Karten')).toEqual(['A']);
  await page.getByRole('button', { name: 'Weg damit' }).click();
  await expect(log(page)).toHaveText('delete');
  await page.getByRole('cell', { name: 'Zeile' }).click();
  await expect(log(page)).toHaveText('row open');
  await expect(page.getByRole('cell', { name: 'Summe' })).toBeVisible();
  for (const n of ['3', '12']) await expect(page.getByRole(info.project.name.startsWith('desk') ? 'tab' : 'button', { name: new RegExp(`\\b${n}$`) })).toBeVisible();
  await page.getByRole('button', { name: 'Foto' }).click();
  await expect(page.getByTestId('avatar').locator('img')).toBeVisible();
});

test('rows: the figure sits on the title line with and without a meta line; a subtitle never ends in a lone dot', async ({ page }, info) => {
  only(info.project.name);
  await open(page, 'probe=rows');
  const gaps = await page.locator('.ds-row--figure').evaluateAll((rows) => rows.map((r) => {
    const mid = (s: string) => { const b = r.querySelector(s)!.getBoundingClientRect(); return b.top + b.height / 2; };
    return Math.abs(mid('.ds-row__title') - mid('.ds-row__value'));
  }));
  expect(gaps.length).toBe(2);
  for (const g of gaps) expect(g).toBeLessThanOrEqual(1);
  for (const route of ['home', 'list']) {
    await page.goto(`./?brand=paper&route=${route}`);
    await page.waitForSelector('.ds-row__subtitle');
    const stumps = await page.locator('.ds-row__subtitle:not(.ds-row__subtitle--wrap)').evaluateAll((subs) => subs.flatMap((s) => {
      const last = s.lastElementChild!, box = s.getBoundingClientRect(), b = last.getBoundingClientRect();
      const visible = s.children.length > 1 && b.top < box.bottom - 1;
      return visible && last.scrollWidth > last.clientWidth + 1 && b.width < 44 ? [s.textContent] : [];
    }));
    expect(stumps, route).toEqual([]);
  }
});

test('confirmSheet: names the action, answers false on Escape and Cancel, true on the action, and gives the focus back', async ({ page }, info) => {
  only(info.project.name);
  await open(page, 'probe=rows');
  const ask = page.getByRole('button', { name: 'Fragen' });
  const dialog = page.getByRole('dialog', { name: '„Strom“ löschen?' });
  await ask.focus();
  await ask.press('Enter');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(log(page)).toHaveText('antwort false');
  await expect(dialog).toBeHidden();
  await expect(ask).toBeFocused();
  await ask.click();
  const air = await dialog.evaluate((d) => d.querySelector('.ds-sheet__foot')!.getBoundingClientRect().top - d.querySelector('.ds-confirm__text')!.getBoundingClientRect().bottom);
  expect(air, 'a short question makes a short dialog').toBeLessThanOrEqual(40);
  await dialog.getByRole('button', { name: 'Löschen', exact: true }).click();
  await expect(log(page)).toHaveText('antwort true');
});

test('sheet and tablet edges: title and fields share an edge, a field after a date picker keeps 16, the action foot ends on the column', async ({ page }, info) => {
  only(info.project.name);
  await page.goto('./?brand=finance&route=sheets');
  await page.getByText('Formular-Sheet').click();
  const m = await page.locator('dialog[open]').evaluate((d) => {
    const fields = [...d.querySelectorAll('.ds-field')].filter((f) => !f.closest('.ds-fieldrow, dialog dialog') && f.getBoundingClientRect().height);
    const at = fields.findIndex((f) => f.matches('.ds-datefield'));
    return { head: (d.querySelector('.ds-sheet__lead, h2') as HTMLElement).getBoundingClientRect().left, field: fields[0]!.getBoundingClientRect().left, gap: fields[at + 1] ? fields[at + 1]!.getBoundingClientRect().top - fields[at]!.getBoundingClientRect().bottom : null };
  });
  expect(Math.abs(m.head - m.field)).toBeLessThanOrEqual(1);
  if (m.gap != null) expect(m.gap).toBeCloseTo(16, 0);
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto('./?brand=finance&route=detail');
  await page.waitForSelector('.ds-actionbar__buttons');
  await page.waitForSelector('.ds-content .ds-group');
  const edges = await page.evaluate(() => [document.querySelector('.ds-actionbar__buttons')!.lastElementChild!.getBoundingClientRect().right, document.querySelector('.ds-content .ds-group')!.getBoundingClientRect().right]);
  expect(Math.abs(edges[0]! - edges[1]!)).toBeLessThanOrEqual(1);
});

test('light to dark is one change: no colour, border or shadow fades behind the page, and transitions are back after it', async ({ page }) => {
  for (const route of ['home', 'form', 'kit']) {
    await page.goto(`./?brand=finance&route=${route}&theme=light`);
    await page.waitForSelector('.ds-content');
    const running = await page.evaluate(async () => {
      const root = document.documentElement;
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      await Promise.resolve(); // profile-theme.js follows the attribute
      return document.getAnimations().flatMap((a) => (a instanceof CSSTransition && /color|shadow|border|background|fill|stroke/.test(a.transitionProperty) ? [a.transitionProperty] : []));
    });
    expect(running, route).toEqual([]);
    await expect(page.locator('html')).not.toHaveAttribute('data-recolor');
  }
});
