// Fundament v1.54.0: a sheet that takes another one's place, a leaving sheet that keeps its content, rows that glide, and the small parts of the version.
import { expect, test, type Page } from '@playwright/test';
import { auditPage } from './foundation/phone-audit.ts';
import { designAudit } from './foundation/design-audit.ts';

const open = async (page: Page, reduced = false) => {
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await page.goto('./?probe=handover&theme=light');
  await page.getByRole('button', { name: 'Liste öffnen' }).waitFor();
};
const settled = (page: Page) => page.evaluate(() => Promise.allSettled(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished)));

test('a sheet that takes the place of another: one closes at once, no slide, the scrim stands, the focus goes to the first opener', async ({ page }) => {
  await open(page);
  await page.locator('#opener').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Liste' })).toBeVisible();
  await settled(page);
  const seen = await page.evaluate(async () => {
    const button = [...document.querySelectorAll<HTMLElement>('dialog[open] button')].find((b) => b.textContent === 'Weiter')!;
    // Read in the moment it happens (a mutation), not frames later: a busy machine skips frames
    const next = [...document.querySelectorAll('dialog')].find((d) => d.querySelector('h2')?.textContent === 'Detail')!;
    await new Promise<void>((done) => { new MutationObserver((_, o) => { if (next.open) { o.disconnect(); done(); } }).observe(next, { attributes: true }); button.click(); });
    const dialogs = [...document.querySelectorAll('dialog[open]')];
    const top = dialogs[dialogs.length - 1]!;
    return { open: dialogs.length, swap: top.hasAttribute('data-swap'), name: getComputedStyle(top).animationName, scrim: getComputedStyle(top, '::backdrop').animationName };
  });
  expect(seen).toEqual({ open: 1, swap: true, name: 'ds-sheet-swap', scrim: 'none' });
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page.locator('#opener')).toBeFocused();
  // Opened alone it slides as ever
  await page.locator('#opener').click();
  await expect(page.locator('dialog[open]')).toHaveCount(1);
  expect(await page.locator('dialog[open]').evaluate((d) => d.hasAttribute('data-swap'))).toBe(false);
});

test('a sheet under another key (the first is taken out of the page) takes its place too', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Mit Schlüssel' }).click();
  await expect(page.getByRole('dialog', { name: 'Erstes' })).toBeVisible();
  expect(await page.locator('dialog[open]').evaluate((d) => d.hasAttribute('data-swap'))).toBe(false);
  await page.getByRole('button', { name: 'Zum zweiten' }).click();
  await expect(page.getByRole('dialog', { name: 'Zweites' })).toBeVisible();
  expect(await page.locator('dialog[open]').evaluate((d) => d.hasAttribute('data-swap'))).toBe(true);
});

test('a leaving sheet shows what it showed until it is gone', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Eintrag öffnen' }).click();
  await expect(page.getByText('Inhalt zu Strom')).toBeVisible();
  await settled(page);
  const during = await page.evaluate(async () => {
    const dialog = document.querySelector('dialog[open]')!;
    const height = dialog.getBoundingClientRect().height;
    await new Promise<void>((done) => { new MutationObserver((_, o) => { if (dialog.hasAttribute('data-closing')) { o.disconnect(); done(); } }).observe(dialog, { attributes: true }); dialog.querySelector<HTMLElement>('.ds-sheet__foot button')!.click(); });
    return { closing: dialog.hasAttribute('data-closing'), title: dialog.querySelector('h2')!.textContent, body: dialog.querySelector('.ds-sheet__body')!.textContent, foot: !!dialog.querySelector('.ds-sheet__foot'), same: Math.abs(dialog.getBoundingClientRect().height - height) < 1 };
  });
  expect(during).toEqual({ closing: true, title: 'Strom', body: 'Inhalt zu Strom', foot: true, same: true });
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  // Gone: what the app says now
  await expect(page.locator('dialog h2', { hasText: 'Leer' })).toHaveCount(1);
});

test('Group glide: a row that goes to the end travels there; with reduced motion it is there at once', async ({ page }) => {
  const press = () => page.evaluate(async () => {
    const list = document.querySelector('ul[aria-label="Gleitet"]')!;
    const first = list.children[0] as HTMLElement;
    await new Promise<void>((done) => { new MutationObserver((_, o) => { o.disconnect(); done(); }).observe(list, { childList: true }); first.querySelector('button')!.click(); });
    return { last: list.lastElementChild === first, moving: [...list.children].filter((li) => li.getAnimations().some((a) => a.id === 'ds-glide')).length, over: first.hasAttribute('data-gliding') };
  });
  await open(page);
  expect(await press()).toEqual({ last: true, moving: 4, over: true });
  await settled(page);
  await expect(page.locator('[data-gliding]')).toHaveCount(0);
  await open(page, true);
  expect(await press()).toEqual({ last: true, moving: 0, over: false });
});

test('flush rows, equal chips, the filled head button, a coloured face, a picture and the ring: in place and without a finding', async ({ page }, info) => {
  await open(page, true);
  const box = page.locator('.ds-disclosure--flush');
  const outer = (await box.boundingBox())!;
  const inner = (await box.locator('.ds-group').boundingBox())!;
  expect(Math.abs(inner.x - outer.x)).toBeLessThan(1);
  expect(Math.abs(inner.width - outer.width)).toBeLessThan(1);
  expect(await box.locator('.ds-group').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
  const chips = await page.getByRole('group', { name: 'Wochentage' }).locator('.ds-chip').evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return { y: Math.round(r.top), w: r.width }; }));
  expect(chips).toHaveLength(7);
  expect(new Set(chips.map((c) => c.y)).size).toBe(1);
  expect(Math.max(...chips.map((c) => c.w)) - Math.min(...chips.map((c) => c.w))).toBeLessThan(1);
  const fill = await page.getByRole('button', { name: 'Neu', exact: true }).evaluate((el) => { const s = getComputedStyle(el, '::after'); return { w: s.width, bg: s.backgroundColor }; });
  expect(fill.w).toBe('36px');
  expect(fill.bg).not.toBe('rgba(0, 0, 0, 0)');
  expect(await page.getByTestId('face').locator('.ds-avatar').evaluate((el) => { const own = getComputedStyle(el).color; el.removeAttribute('data-color'); const plain = getComputedStyle(el).color; el.setAttribute('data-color', '3'); return own !== plain; }), 'its own colour').toBe(true);
  expect((await page.locator('.ds-empty__art svg').boundingBox())!.width).toBeLessThanOrEqual(200);
  await expect(page.getByTestId('pull').getByRole('status')).toHaveText(['Ziehen zum Aktualisieren', 'Aktualisiere']);
  const findings = await auditPage(page, designAudit({ skip: info.project.use.hasTouch ? ['layout-shift'] : ['layout-shift', 'tap-target'] }));
  // Seven days side by side in a group are 44 px wide from 375 px on; 320 px has no room for it, nor for
  // the 8 px beside the word
  const narrow = page.viewportSize()!.width < 375;
  expect(findings.filter((f) => !(narrow && ['tap-target', 'ds-text-inset'].includes(f.check) && /^(Mo|Di|Mi|Do|Fr|Sa|So)$/.test(f.text ?? '')))).toEqual([]);
});

test('a tab tapped right after Back opens at its top, not at the position Back restores', async ({ page }) => {
  const top = () => page.locator('.app-shell-main').evaluate((el) => Math.round(el.scrollTop));
  await page.goto('./?brand=finance&route=list&bench=1000&theme=light');
  await expect(page.locator('.ds-row').nth(999)).toBeAttached();
  await page.locator('.app-shell-main').evaluate((el) => { el.scrollTop = 600; });
  await expect.poll(() => page.evaluate(() => Object.values(JSON.parse(sessionStorage.getItem('ds-scroll') ?? '{}')))).toContain(600);
  await page.evaluate(() => { history.pushState(null, '', location.href.replace('route=list', 'route=form')); dispatchEvent(new PopStateEvent('popstate')); });
  await page.goBack();
  await expect.poll(top).toBe(600);
  // Still inside the second: another entry, from its top, tall enough for the old position
  await page.evaluate(() => { history.pushState(null, '', location.href.replace('theme=light', 'theme=light&next=1')); document.querySelector('.app-shell-main')!.scrollTop = 0; });
  await page.waitForTimeout(400);
  expect(await top()).toBe(0);
});

test('a page opened in the very frame of a scroll: Back still finds the position', async ({ page }) => {
  const top = () => page.locator('.app-shell-main').evaluate((el) => Math.round(el.scrollTop));
  await page.goto('./?brand=finance&route=list&bench=1000&theme=light');
  await expect(page.locator('.ds-row').nth(999)).toBeAttached();
  await page.evaluate(() => {
    const main = document.querySelector('.app-shell-main')!;
    main.scrollTop = 600;
    main.dispatchEvent(new Event('scroll'));
    history.pushState(null, '', location.href.replace('route=list', 'route=form'));
    dispatchEvent(new PopStateEvent('popstate'));
  });
  await expect(page).toHaveURL(/route=form/);
  await page.goBack();
  await expect.poll(top).toBe(600);
});

test('CropSheet: the chosen part comes out, dragging stops at the edge of the picture', async ({ page }) => {
  await open(page, true);
  // Twice as wide as high: red on the left, blue on the right
  const bytes = await page.evaluate(async () => {
    const pen = Object.assign(document.createElement('canvas'), { width: 200, height: 100 }).getContext('2d')!;
    pen.fillStyle = 'red'; pen.fillRect(0, 0, 100, 100); pen.fillStyle = 'blue'; pen.fillRect(100, 0, 100, 100);
    return pen.canvas.toDataURL('image/png').split(',')[1]!;
  });
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Bild wählen' }).click();
  await (await chooser).setFiles({ name: 'p.png', mimeType: 'image/png', buffer: (globalThis as never as { Buffer: { from(text: string, as: string): never } }).Buffer.from(bytes, 'base64') });
  const stage = page.getByRole('group', { name: 'Bild verschieben' });
  await expect(stage.locator('img')).toBeVisible();
  const box = (await stage.boundingBox())!;
  expect(Math.abs(box.width - box.height)).toBeLessThan(1);
  await page.mouse.move(box.x + 40, box.y + 80);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width + 60, box.y + 90, { steps: 4 });
  await page.mouse.up();
  const img = (await stage.locator('img').boundingBox())!;
  expect(Math.abs(img.x - box.x), 'the left edge stops at the square').toBeLessThan(1.5);
  await page.getByRole('button', { name: 'Übernehmen' }).click();
  const out = page.getByTestId('cropped').locator('img');
  await expect(out).toBeVisible();
  const px = await out.evaluate(async (el: HTMLImageElement) => {
    await el.decode();
    const pen = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }).getContext('2d')!;
    pen.drawImage(el, 0, 0);
    return { side: el.naturalWidth, right: [...pen.getImageData(58, 32, 1, 1).data] };
  });
  expect(px.side).toBe(64);
  expect(px.right[0]!).toBeGreaterThan(200); // all red: the left half
  expect(px.right[2]!).toBeLessThan(60);
});

test('Row endAction: a button of the app takes its press', async ({ page }) => {
  await open(page, true);
  await page.getByRole('button', { name: 'Eigener' }).click({ timeout: 5000 });
  await expect(page.getByText('Inhalt zu Knopf')).toBeVisible();
});
