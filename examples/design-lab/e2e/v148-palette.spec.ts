// CommandSheet, useCommandSheet, FileButton, useFileDrop, DropHint (DesignCommand.tsx, DesignFile.tsx).
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type FileChooser, type Page } from '@playwright/test';

const devices = ['desktop-chromium-1440', 'iphone-402'];
const only = (name: string) => test.skip(!devices.includes(name), 'one phone and one desktop tell');
const phone = (name: string) => name.startsWith('iphone');
const field = (page: Page) => page.getByRole('combobox', { name: /^In .* suchen$/ });
const dialog = (page: Page) => page.getByRole('dialog', { name: /^In .* suchen$/ });
async function open(page: Page, query = 'brand=paper') {
  await page.goto(`./?${query}`);
  await page.waitForSelector('.app-shell-main');
}
async function show(page: Page) {
  await page.getByRole('button', { name: 'Suchen', exact: true }).click();
  await expect(field(page)).toBeFocused();
}
/** The row a screen reader hears: the one aria-activedescendant names. */
const active = (page: Page) => field(page).evaluate((el) => {
  const id = el.getAttribute('aria-activedescendant');
  const row = id ? document.getElementById(id) : null;
  if (id && row?.getAttribute('aria-selected') !== 'true') return `broken: ${id}`;
  return row?.querySelector('.ds-command__label')?.textContent ?? null;
});

test('opens from the head in every brand, the field has the focus; the box keeps its height', async ({ page }, info) => {
  only(info.project.name);
  for (const brand of ['paper', 'finance', 'omni', 'acme']) {
    await open(page, `brand=${brand}`);
    await show(page);
    await page.waitForFunction(() => document.querySelector('dialog.ds-command')!.getAnimations().length === 0);
    const box = await dialog(page).boundingBox();
    await field(page).fill('strom');
    await expect(page.getByRole('option').first()).toBeVisible();
    expect(await dialog(page).boundingBox(), brand).toEqual(box);
    await field(page).fill('xyzxyz');
    await expect(dialog(page).getByText('Nichts gefunden für «xyzxyz»').first()).toBeVisible();
    expect(await dialog(page).boundingBox(), brand).toEqual(box);
  }
});

test('combobox: arrows wrap, the active row is announced, Enter follows, focus returns', async ({ page }, info) => {
  only(info.project.name);
  await open(page);
  await show(page);
  // A finger has no row chosen before typing, a keyboard takes the first
  expect(await active(page)).toBe(phone(info.project.name) ? null : 'Dokument scannen');
  await field(page).fill('zustaende');
  await expect.poll(() => active(page)).toBe('Zustände');
  await field(page).fill('');
  await field(page).press('End');
  expect(await active(page)).toBe('Doku des Designsystems');
  await field(page).press('ArrowDown');
  expect(await active(page)).toBe('Dokument scannen');
  await field(page).press('ArrowUp');
  expect(await active(page)).toBe('Doku des Designsystems');
  await field(page).press('Home');
  await field(page).press('Escape');
  await expect(dialog(page)).toBeHidden();
  await expect(page.getByRole('button', { name: 'Suchen', exact: true })).toBeFocused();
  await show(page);
  await field(page).fill('dunkelmodus');
  await expect.poll(() => active(page), 'an alias finds the action').toBe('Dunkle Darstellung');
  await field(page).fill('einstell');
  await expect.poll(() => active(page)).toBe('Einstellungen');
  await field(page).press('Enter');
  await expect(page).toHaveURL(/route=settings/);
  await expect(dialog(page)).toBeHidden();
});

test('Enter and arrows during IME input stay with the IME', async ({ page }, info) => {
  only(info.project.name);
  await open(page);
  await show(page);
  await field(page).fill('einstell');
  await expect.poll(() => active(page)).toBe('Einstellungen');
  await field(page).evaluate((el) => { for (const key of ['ArrowDown', 'Enter']) el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, isComposing: true })); });
  await expect(dialog(page)).toBeVisible();
  expect(await active(page)).toBe('Einstellungen');
});

test('late answers: the old result stays, an older answer never wins, the state shows', async ({ page }, info) => {
  only(info.project.name);
  await open(page, 'brand=paper&find=slow');
  await show(page);
  await field(page).fill('stromrechnung');
  const rows = page.getByRole('option', { name: /Stromrechnung/ });
  await expect(page.locator('.ds-command__glyph--busy')).toBeVisible();
  await expect(page.getByText('Nichts gefunden')).toHaveCount(0);
  await expect(rows.filter({ hasText: 'November' })).toBeVisible();
  // "mi" answers after 1.7 s, "mietvertrag" after 0.3 s: the short one, asked first, comes too late
  await field(page).fill('mi');
  await page.waitForTimeout(400);
  await expect(rows.filter({ hasText: 'November' }), 'the old result stays while the next is asked').toBeVisible();
  await field(page).fill('mietvertrag');
  await expect(page.getByRole('option', { name: /Mietvertrag Wohnung/ })).toBeVisible();
  await page.waitForTimeout(1800);
  await expect(page.getByRole('group', { name: 'Dokumente' }).getByRole('option')).toHaveCount(1);
});

test('results that arrive never move the chosen row', async ({ page }, info) => {
  only(info.project.name);
  await open(page, 'brand=paper&find=slow');
  await show(page);
  await field(page).fill('st');
  await field(page).press('ArrowDown');
  const before = await active(page);
  await expect(page.getByRole('group', { name: 'Dokumente' })).toBeVisible();
  expect(await active(page)).toBe(before);
});

test('a failed search says so and tries again', async ({ page }, info) => {
  only(info.project.name);
  await open(page, 'brand=paper&find=fail');
  await show(page);
  await field(page).fill('mietvertrag');
  await expect(page.getByRole('alert').filter({ hasText: 'Die Suche antwortet nicht.' })).toBeVisible();
  await page.getByRole('button', { name: 'Nochmals' }).click();
  await expect(page.getByRole('option', { name: /Mietvertrag Wohnung/ })).toBeVisible();
  await expect(field(page)).toBeFocused();
});

test('last picks come first the next time, a server result too', async ({ page }, info) => {
  only(info.project.name);
  await open(page, 'brand=finance');
  await show(page);
  await expect(page.getByRole('group', { name: 'Zuletzt benutzt' })).toHaveCount(0);
  await field(page).fill('tagesgeld');
  await page.getByRole('option', { name: /Tagesgeld/ }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Tagesgeld Beispielbank' })).toBeVisible();
  await show(page);
  await field(page).fill('zustaende');
  await field(page).press('Enter');
  await expect(page).toHaveURL(/route=states/);
  await show(page);
  const recent = page.getByRole('group', { name: 'Zuletzt benutzt' }).getByRole('option');
  await expect(recent).toHaveCount(2);
  await expect(recent.first()).toContainText('Zustände');
  await expect(page.getByRole('option', { name: /^Zustände/ }), 'listed once').toHaveCount(1);
});

test('an action that asks back opens its sheet alone; its focus goes back to the page', async ({ page }, info) => {
  only(info.project.name);
  await open(page);
  await show(page);
  await field(page).fill('loeschen');
  await field(page).press('Enter');
  const ask = page.getByRole('dialog', { name: 'Demo-Daten löschen?' });
  await expect(ask).toBeVisible();
  await expect(dialog(page)).toBeHidden();
  await ask.getByRole('button', { name: 'Löschen' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Gelöscht' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Suchen', exact: true })).toBeFocused();
});

test('keys: Ctrl+K opens and closes, "/" opens, none of them over another sheet; Ctrl+Enter keeps the palette', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'desktop-chromium-1440', 'a keyboard');
  await open(page);
  await page.keyboard.press('Control+k');
  await expect(field(page)).toBeFocused();
  await page.keyboard.press('Control+k');
  await expect(dialog(page)).toBeHidden();
  await page.keyboard.press('/');
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toHaveValue('');
  await page.keyboard.type('a/b');
  await expect(field(page), 'typed, not a shortcut').toHaveValue('a/b');
  await field(page).fill('einstell');
  const popup = context.waitForEvent('page');
  await page.keyboard.press('Control+Enter');
  await (await popup).close();
  await expect(dialog(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /Sam Lee/ }).click();
  await expect(page.getByRole('dialog', { name: 'Mehr' })).toBeVisible();
  await page.keyboard.press('Control+k');
  await expect(dialog(page)).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Mehr' })).toBeHidden();
  await page.keyboard.press('g');
  await page.keyboard.press('l');
  await expect(page).toHaveURL(/route=list/);
});

test('a resting pointer does not take the choice from the keys, a moving one does', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-chromium-1440', 'a mouse');
  await open(page);
  await show(page);
  const rows = page.getByRole('option');
  const box = (await rows.nth(3).boundingBox())!;
  await page.mouse.move(box.x + 40, box.y + 10);
  await page.mouse.move(box.x + 60, box.y + 12);
  await expect(rows.nth(3)).toHaveAttribute('aria-selected', 'true');
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(150);
  await expect(rows.nth(9)).toHaveAttribute('aria-selected', 'true');
  await expect(rows.nth(9)).toBeInViewport({ ratio: 1 });
});

test('320 px and larger text: nothing is cut off or wider than the screen', async ({ page }, info) => {
  test.skip(!phone(info.project.name), 'a phone');
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page, 'brand=paper&text=large');
  await show(page);
  await field(page).fill('stromrechnung');
  await expect(page.getByRole('option', { name: /November/ })).toBeVisible();
  const wide = await dialog(page).evaluate((d) => [d, ...d.querySelectorAll('.ds-command__list, .ds-command__option')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.className));
  expect(wide).toEqual([]);
  expect((await field(page).boundingBox())!.width).toBeGreaterThan(120);
});

test('phone: the field stays above the keyboard, targets are 44, nothing is wider than the screen', async ({ page }, info) => {
  test.skip(!phone(info.project.name), 'a phone');
  await open(page);
  await show(page);
  // What the keyboard module publishes with the keyboard up (no emulator has one)
  // At rest: the palette grows a little on its way in
  await page.waitForFunction(() => document.querySelector('dialog.ds-command')!.getAnimations().length === 0);
  const top = page.viewportSize()!.height - 336;
  await page.evaluate((top) => { const r = document.documentElement; r.classList.add('keyboard-open'); r.style.setProperty('--keyboard-inset', '336px'); r.style.setProperty('--keyboard-viewport-height', `${top}px`); }, top);
  await expect.poll(async () => { const b = (await dialog(page).boundingBox())!; return Math.round(b.y + b.height); }).toBe(top);
  const input = (await field(page).boundingBox())!;
  expect(input.y).toBeGreaterThan(0);
  expect(input.y + input.height).toBeLessThan(top);
  const small = await dialog(page).locator('[role="option"], button').evaluateAll((els) => els.filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.height < 44 || b.width < 44); }).map((e) => e.textContent));
  expect(small).toEqual([]);
  expect(await dialog(page).evaluate((d) => d.scrollWidth - d.clientWidth)).toBe(0);
});

test('axe: list, matches and the empty state, light and dark', async ({ page }, info) => {
  only(info.project.name);
  for (const theme of ['light', 'dark']) {
    await open(page, `brand=omni&theme=${theme}`);
    await show(page);
    await page.waitForFunction(() => document.querySelector('dialog.ds-command')!.getAnimations().length === 0);
    for (const words of ['', 'strom', 'xyzxyz']) {
      await field(page).fill(words);
      await page.waitForTimeout(700);
      const { violations } = await new AxeBuilder({ page }).include('dialog.ds-command').analyze();
      expect(violations.map((v) => `${theme} "${words}" ${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
    }
  }
});

// ---------------------------------------------------------------- Files

declare const Buffer: { from(text: string): never }; // Node, without @types/node
const pdf = (name: string) => ({ name, mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') });

test('FileButton: the same file twice, a wrong type is named, busy takes no second press', async ({ page }, info) => {
  only(info.project.name);
  await open(page);
  const button = page.getByRole('button', { name: 'Dokument hinzufügen' });
  const choose = async (files: Parameters<FileChooser['setFiles']>[0]) => {
    const chooser = page.waitForEvent('filechooser');
    await button.click();
    await (await chooser).setFiles(files);
  };
  await choose(pdf('Beleg.pdf'));
  await expect(page.getByRole('button', { name: 'Paper liest …' })).toHaveAttribute('aria-busy', 'true');
  await expect(button).toBeVisible();
  await choose(pdf('Beleg.pdf'));
  await expect(page.getByText('Beleg.pdf', { exact: true })).toHaveCount(2);
  await expect(button).toBeVisible();
  await choose([pdf('Zweiter.pdf'), { name: 'Liste.xlsx', mimeType: 'application/vnd.ms-excel', buffer: Buffer.from('x') }]);
  await expect(page.getByRole('alert').filter({ hasText: '«Liste.xlsx» passt hier nicht. Erlaubt: PDF, Bilder.' })).toBeVisible();
  await expect(page.getByText('Zweiter.pdf', { exact: true })).toBeVisible();
});

test('useFileDrop: the hint holds still over children, goes when the drag leaves, wrong files are named', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-chromium-1440', 'a mouse');
  await open(page);
  const hint = page.locator('.ds-drophint');
  const seen = await page.evaluate(async () => {
    const data = new DataTransfer();
    data.items.add(new File(['x'], 'a.pdf', { type: 'application/pdf' }));
    const fire = (type: string, el: Element, dataTransfer = data) => el.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer }));
    const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
    const visible = () => document.querySelector('.ds-drophint') != null;
    const out: Record<string, boolean[]> = { across: [], text: [], left: [] };
    const rows = [...document.querySelectorAll('.app-shell-main .ds-row')].slice(0, 5);
    let was: Element | null = null;
    for (const el of rows) { fire('dragenter', el); if (was) fire('dragleave', was); fire('dragover', el); was = el; await frame(); out.across!.push(visible()); }
    fire('dragleave', was!); await frame(); out.left!.push(visible());
    const words = new DataTransfer(); words.setData('text/plain', 'x');
    fire('dragenter', rows[0]!, words); await frame(); out.text!.push(visible());
    fire('dragenter', rows[0]!);
    return out;
  });
  expect(seen).toEqual({ across: [true, true, true, true, true], left: [false], text: [false] });
  await expect(hint).toBeVisible();
  expect(await hint.boundingBox(), 'the whole window').toEqual({ x: 0, y: 0, width: 1440, height: 900 });
  const prevented = await page.evaluate(() => {
    const data = new DataTransfer();
    data.items.add(new File(['x'], 'a.pdf', { type: 'application/pdf' }));
    data.items.add(new File(['x'], 'b.zip', { type: 'application/zip' }));
    return !document.querySelector('.app-shell-main .ds-row')!.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: data }));
  });
  expect(prevented, 'the browser never opens the file').toBe(true);
  await expect(hint).toHaveCount(0);
  await expect(page.getByText('a.pdf', { exact: true })).toBeVisible();
  await expect(page.getByRole('alert').filter({ hasText: '«b.zip» passt hier nicht' })).toBeVisible();
});

test('kit: palette and files work there too', async ({ page }, info) => {
  only(info.project.name);
  await open(page, 'brand=acme&route=kit');
  await page.getByRole('button', { name: 'Mit Wort öffnen' }).click();
  const input = page.getByRole('combobox', { name: 'Suchen und springen' });
  await expect(input).toHaveValue('vertraege');
  await expect(page.getByRole('option', { name: /^Verträge/ })).toBeVisible();
  await expect(page.getByRole('option', { name: /Rechnung vertraege/ })).toBeVisible();
  await input.press('Escape');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Beleg hinzufügen' }).click();
  await (await chooser).setFiles(pdf('Kit.pdf'));
  await expect(page.getByText('Kit.pdf')).toBeVisible();
});
