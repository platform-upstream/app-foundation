// The building blocks and fixes of v1.24.0: controls floating on a picture or canvas (contrast on
// light, dark and colourful backgrounds), the switch button, the inspector, choices in a group,
// row picks and check buttons, the settings page (error, centred form, no layout shift), the
// profile menu without a focus ring on a tap, the sidebar logo, media tiles and the lightbox.
import { expect, test, type Locator, type Page } from '@playwright/test';

declare const process: { env: Record<string, string | undefined> };

async function open(page: Page, query: string) {
  await page.goto(`./?${query}`);
  await page.waitForSelector('.app-shell-main');
}
const phone = (page: Page) => (page.viewportSize()?.width ?? 0) < 900;

/** WCAG contrast of an element's text against the nearest opaque background behind it (the
 *  colour as the browser paints it: any colour syntax is read back through a canvas pixel). */
async function contrastOn(el: Locator): Promise<number> {
  return el.evaluate((node) => {
    const ctx = document.createElement('canvas').getContext('2d')!;
    const rgba = (c: string) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); return Array.from(ctx.getImageData(0, 0, 1, 1).data); };
    let bgNode: Element | null = node;
    let bg = [0, 0, 0, 0];
    while (bgNode && bg[3] < 255) {
      const c = getComputedStyle(bgNode).backgroundColor;
      if (c && c !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(c)) bg = rgba(c);
      bgNode = bg[3] < 255 ? bgNode.parentElement : bgNode;
    }
    if (bg[3] < 255) throw new Error('no opaque background under the control');
    const fg = rgba(getComputedStyle(node).color);
    const lum = ([r, g, b]: number[]) => [r, g, b].map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
    const [l1, l2] = [lum(fg), lum(bg)].sort((a, b) => b - a);
    return (l1 + 0.05) / (l2 + 0.05);
  });
}

for (const theme of ['light', 'dark'] as const) {
  test(`floating segment and switch button keep 4.5:1 on light, dark and colourful stages (${theme})`, async ({ page }, info) => {
    await open(page, `brand=paper&route=kit&theme=${theme}`);
    for (const name of ['Bühne hell', 'Bühne dunkel', 'Bühne bunt']) {
      const stage = page.getByRole('region', { name });
      await stage.scrollIntoViewIfNeeded();
      const seg = stage.locator('.ds-segment--floating');
      await expect(seg).toBeVisible();
      // The track is opaque: whatever the picture under it, the words sit on the track
      const track = await seg.evaluate((e) => getComputedStyle(e).backgroundColor);
      expect(track, `${name}: the floating track is see-through`).not.toMatch(/rgba\(.*,\s*0(\.\d+)?\)$|transparent/);
      for (const opt of await seg.locator('button, [role="radio"]').all()) {
        const label = opt.locator('span').last();
        expect(await contrastOn(label), `${name}: ${await opt.innerText()}`).toBeGreaterThanOrEqual(4.5);
      }
      const sw = stage.getByRole('switch', { name: /Licht/ });
      expect(await contrastOn(sw), `${name}: switch button`).toBeGreaterThanOrEqual(4.5);
      if (process.env.LAB_SHOTS && info.project.name === 'iphone-402' || process.env.LAB_SHOTS && info.project.name === 'desktop-chromium-1440') {
        await stage.screenshot({ path: `${process.env.LAB_SHOTS}/${info.project.name}-${theme}-${name.split(' ')[1]}.png` });
      }
    }
  });
}

test('switch button: role switch, a tap flips aria-checked, the whole button is the target', async ({ page }) => {
  await open(page, 'brand=paper&route=kit&theme=light');
  const sw = page.getByRole('region', { name: 'Bühne hell' }).getByRole('switch', { name: /Licht/ });
  await sw.scrollIntoViewIfNeeded();
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  await sw.click();
  await expect(sw).toHaveAttribute('aria-checked', 'false');
  const box = (await sw.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(phone(page) ? 43.5 : 31.5);
});

test('inspector: opens beside the stage without a scrim, Escape closes it', async ({ page }) => {
  await open(page, 'brand=paper&route=kit&theme=light');
  const stage = page.getByRole('region', { name: 'Bühne bunt' });
  await stage.scrollIntoViewIfNeeded();
  await stage.getByRole('button', { name: 'Details' }).click();
  const insp = stage.getByRole('complementary', { name: 'Küche' });
  await expect(insp).toBeVisible();
  const [s, i] = await Promise.all([stage.boundingBox(), insp.boundingBox()]);
  expect(i!.y + i!.height).toBeLessThanOrEqual(s!.y + s!.height + 0.5);
  expect(i!.height).toBeLessThanOrEqual(s!.height * (phone(page) ? 0.5 : 1) + 1);
  await insp.getByRole('button', { name: 'Schliessen' }).focus();
  await page.keyboard.press('Escape');
  await expect(insp).toHaveCount(0);
});

test('group choice: a radiogroup of rows, arrow keys move the choice', async ({ page }) => {
  await open(page, 'brand=paper&route=kit&theme=light');
  const group = page.getByRole('radiogroup', { name: 'Ansicht' });
  await group.scrollIntoViewIfNeeded();
  await expect(group.getByRole('radio', { name: /Liste/ })).toHaveAttribute('aria-checked', 'true');
  await group.getByRole('radio', { name: /Liste/ }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(group.getByRole('radio', { name: /Kacheln/ })).toHaveAttribute('aria-checked', 'true');
  await expect(group.getByRole('radio', { name: /Kacheln/ })).toBeFocused();
});

test('row select and check button: a pick keeps its title, the check button is its own target (44 on touch)', async ({ page }, info) => {
  await open(page, 'brand=paper&route=kit&theme=light');
  const eier = page.getByRole('checkbox', { name: /Eier/ });
  await eier.scrollIntoViewIfNeeded();
  await expect(eier).toHaveAttribute('aria-checked', 'false');
  await eier.click();
  await expect(eier).toHaveAttribute('aria-checked', 'true');
  expect(await eier.locator('.ds-row__title').evaluate((e) => getComputedStyle(e).textDecorationLine)).toBe('none');
  const check = page.getByRole('checkbox', { name: 'Steuererklärung erledigt' });
  const box = (await check.boundingBox())!;
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(info.project.use.hasTouch ? 43.5 : 35.5);
  await check.click();
  await expect(check).toHaveAttribute('aria-checked', 'true');
  expect(page.url()).not.toContain('#');
});

test('media tiles in a shelf open the lightbox; Escape closes it and focus returns', async ({ page }) => {
  await open(page, 'brand=paper&route=kit&theme=light');
  const tile = page.getByRole('list', { name: 'Zuletzt gehört' }).getByRole('button').first();
  await tile.scrollIntoViewIfNeeded();
  await tile.click();
  const box = page.getByRole('dialog', { name: 'Albumbild gross' });
  await expect(box).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(box).toHaveCount(0);
  await expect(tile).toBeFocused();
});

test('action tiles enter at once, the toast shows its detail line', async ({ page }) => {
  await open(page, 'brand=paper&route=kit&theme=light');
  const tiles = page.getByRole('group', { name: 'Übliche Mahlzeiten' });
  await tiles.scrollIntoViewIfNeeded();
  await tiles.getByRole('button', { name: /Salat/ }).click();
  await expect(page.locator('.toast-region')).toContainText('Eingetragen: Salat');
  await page.getByRole('button', { name: 'Toast mit Detail' }).click();
  await expect(page.locator('.toast-region small')).toHaveText('3 Einträge, eben jetzt');
});

test('settings: a profile that does not load shows an error with a retry, the app groups still render', async ({ page }) => {
  await open(page, 'brand=paper&route=settings&theme=light&me=fail');
  const settings = page.locator('.ds-settings');
  await expect(settings.getByText('Dein Profil konnte nicht geladen werden.')).toBeVisible();
  await expect(settings.getByRole('button', { name: 'Erneut versuchen' })).toBeVisible();
  await expect(settings.getByText('Startseite')).toBeVisible();
});

test('settings: the form column is centred on wide screens', async ({ page }) => {
  await open(page, 'brand=paper&route=settings&theme=light');
  const main = (await page.locator('.app-shell-main').boundingBox())!;
  const col = (await page.locator('.ds-settings').boundingBox())!;
  const off = Math.abs((col.x + col.width / 2) - (main.x + main.width / 2));
  expect(off, 'the settings column sits off centre').toBeLessThanOrEqual(2);
});

test('settings: no layout shift while the profile loads (CLS < 0.05)', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'layout-shift entries: Chromium only');
  await page.addInitScript(() => {
    (window as unknown as { __cls: number }).__cls = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) (window as unknown as { __cls: number }).__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  });
  await open(page, 'brand=omni&route=settings&theme=light');
  await page.waitForTimeout(1200);
  expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThan(0.05);
});

test('profile menu: opened by a tap, no focus ring inside', async ({ page }) => {
  await open(page, 'brand=paper&route=settings&theme=light');
  await page.locator('.lab-profile-preview .pf-card, .lab-profile-preview button').first().click();
  const menu = page.locator('dialog.pf-menu');
  await expect(menu).toBeVisible();
  const ring = await page.evaluate(() => {
    const a = document.activeElement as HTMLElement | null;
    if (!a) return 'none';
    const s = getComputedStyle(a);
    return a.matches(':focus-visible') && s.outlineStyle !== 'none' ? `${a.tagName}.${a.className}` : 'none';
  });
  expect(ring).toBe('none');
});

test('sidebar: the logo has the one sidebar size in every brand', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 1180, 'sidebar from the wide breakpoint');
  const sizes: number[] = [];
  for (const brand of ['paper', 'omni', 'finance']) {
    await open(page, `brand=${brand}&route=home&theme=light`);
    const logo = page.locator('.ds-sidebar__brand > .ds-logo').first();
    if (await logo.count() === 0) continue;
    sizes.push(Math.round((await logo.boundingBox())!.height));
  }
  expect(new Set(sizes).size, `logo heights ${sizes.join(', ')}`).toBeLessThanOrEqual(1);
});

test('select fields cut a long value with an ellipsis', async ({ page }) => {
  await open(page, 'brand=paper&route=form&theme=light');
  const spans = page.locator('.ds-field__select > span');
  test.skip(await spans.count() === 0, 'no select field on the form page');
  expect(await spans.first().evaluate((e) => getComputedStyle(e).textOverflow)).toBe('ellipsis');
});
