// AppInfo from a menu, and the badge on the profile button:
// - AppInfo in ProfileMenu foot (and in the MoreSheet): a tap closes the menu first and opens
//   "Über diese App" on the top level, never inside another dialog; the phone audit is clean on the
//   open sheet, its body shows no scrollbar when the content fits; ×, Escape and the scrim close
//   it, the menu stays closed and the focus is back on the profile button (the More tab);
// - ProfileMenu badge (ShellBadge): a dot or count on the photo, accent by default, danger on
//   request, its words in the button's name, nothing at 0, the photo does not move.
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { auditPage, formatFindings, settle, watchErrors } from './foundation/phone-audit.ts';
import { designAudit } from './foundation/design-audit.ts';

const touch = (info: TestInfo) => Boolean(info.project.use.hasTouch);
const narrow = (info: TestInfo) => (info.project.use.viewport?.width ?? 0) < 900;

/** Waits until every finite animation has ended (skeletons pulse forever). */
async function animationsDone(page: Page) {
  await page.evaluate(() => Promise.all(document.getAnimations()
    .filter((a) => a.effect?.getTiming().iterations !== Infinity)
    .map((a) => a.finished.catch(() => undefined))));
}

/** The open dialogs: class, whether another dialog holds it, whether it is in <body> directly. */
const openDialogs = (page: Page) => page.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((d) => ({
  cls: d.className, nested: d.parentElement?.closest('dialog') != null,
})));

async function openProfileAppInfo(page: Page, query = 'brand=paper&route=settings&theme=light') {
  await page.goto(`./?${query}`);
  await page.waitForSelector('.app-shell-main');
  await settle(page);
  const button = page.locator('.lab-profile-preview .pf-card');
  await button.click();
  const menu = page.locator('dialog.pf-menu[open]');
  await expect(menu).toBeVisible();
  const line = menu.locator('.pf-foot .ds-appinfo');
  await expect(line).toHaveText('Paper 1.58.0 · Fundament v1.45.0');
  await animationsDone(page);
  await line.click();
  const sheet = page.locator('dialog.ds-appinfo-sheet[open]');
  await expect(sheet.locator('h2').first()).toHaveText('Über diese App');
  await expect(sheet.locator('.ds-kv__value').first()).toHaveText('1.58.0');
  await animationsDone(page);
  return { button, sheet };
}

/** Focus is on the element matching `selector` (for a finger tap: the button got it back quietly). */
const focused = (page: Page, selector: string) => page.evaluate((s) => document.activeElement?.matches(s) ?? false, selector);

test.describe('AppInfo from the profile menu', () => {
  test('the menu closes, the sheet opens on the top level', async ({ page }) => {
    await openProfileAppInfo(page);
    await expect(page.locator('dialog.pf-menu')).toHaveCount(0);
    const dialogs = await openDialogs(page);
    expect(dialogs, 'one open dialog, nested in none').toEqual([{ cls: expect.stringContaining('ds-appinfo-sheet'), nested: false }]);
    // The page behind is dimmed by the sheet's own backdrop (top layer, modal)
    const modal = await page.locator('dialog.ds-appinfo-sheet[open]').evaluate((d) => d.matches(':modal'));
    expect(modal).toBe(true);
    await expect(page.locator('.lab-profile-preview .pf-card')).toHaveAttribute('aria-expanded', 'false');
  });

  test('the phone audit is clean on the open sheet; no scrollbar when the content fits', async ({ page }, info) => {
    const errors = watchErrors(page);
    await openProfileAppInfo(page);
    const found = await auditPage(page, designAudit({ axe: false, skip: [...(touch(info) ? [] : ['tap-target']), 'layout-shift', 'cls'] }));
    const all = [...found, ...errors()];
    expect(all, formatFindings(all)).toEqual([]);
    const body = await page.locator('dialog.ds-appinfo-sheet[open] .ds-sheet__body').evaluate((el) => {
      const content = [...el.children].reduce((h, c) => h + c.getBoundingClientRect().height, 0);
      const cs = getComputedStyle(el);
      const room = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      return { fits: content <= room + 1, overflow: el.scrollHeight - el.clientHeight, sideways: el.scrollWidth - el.clientWidth };
    });
    expect(body.sideways, 'nothing scrolls sideways').toBeLessThanOrEqual(1);
    if (body.fits) expect(body.overflow, 'content that fits leaves nothing to scroll').toBeLessThanOrEqual(1);
  });

  test('×, Escape and the scrim close it; the menu stays closed, the focus is on the profile button', async ({ page }, info) => {
    const { button, sheet } = await openProfileAppInfo(page);
    await sheet.getByRole('button', { name: 'Schliessen' }).first().click();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(page.locator('dialog.pf-menu')).toHaveCount(0);
    await expect.poll(() => focused(page, '.lab-profile-preview .pf-card')).toBe(true);

    // Opened again (a fresh sheet each time); Escape
    await button.click();
    await page.locator('dialog.pf-menu[open] .ds-appinfo').click();
    await expect(sheet).toBeVisible();
    await animationsDone(page);
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect.poll(() => focused(page, '.lab-profile-preview .pf-card')).toBe(true);

    // The scrim (a tap above the sheet on a phone, beside it on a wide screen)
    await button.click();
    await page.locator('dialog.pf-menu[open] .ds-appinfo').click();
    await expect(sheet).toBeVisible();
    await animationsDone(page);
    await page.mouse.click(5, 5);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect.poll(() => focused(page, '.lab-profile-preview .pf-card')).toBe(true);
    if (!touch(info)) {
      // From the keyboard: Enter on the line, Escape, and the focus is back where it started
      await button.focus();
      await page.keyboard.press('Enter');
      await page.locator('dialog.pf-menu[open] .ds-appinfo').focus();
      await page.keyboard.press('Enter');
      await expect(sheet).toBeVisible();
      await expect(page.locator('dialog.pf-menu')).toHaveCount(0);
      await page.keyboard.press('Escape');
      await expect.poll(() => focused(page, '.lab-profile-preview .pf-card')).toBe(true);
    }
  });

  test('a link closes the sheet and runs; the profile button works right after', async ({ page }) => {
    const { button, sheet } = await openProfileAppInfo(page);
    await sheet.getByRole('button', { name: /^Was ist neu/ }).click();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(page.locator('.ds-toast')).toContainText('Was ist neu');
    await button.click();
    await expect(page.locator('dialog.pf-menu[open]')).toBeVisible();
  });

  test('"Cache leeren" asks on top of the sheet; closing it leaves the sheet', async ({ page }) => {
    const { sheet } = await openProfileAppInfo(page);
    await sheet.getByRole('button', { name: 'Cache leeren' }).click();
    const confirm = page.getByRole('dialog', { name: 'Cache leeren?' });
    await expect(confirm).toBeVisible();
    expect((await openDialogs(page)).every((d) => !d.nested), 'no dialog inside another').toBe(true);
    await confirm.getByRole('button', { name: 'Schliessen' }).click();
    await expect(confirm).toHaveCount(0);
    await expect(sheet).toBeVisible();
  });
});

test.describe('AppInfo from the More sheet', () => {
  test('the More sheet closes, the sheet opens on the top level; closing it returns to its opener', async ({ page }, info) => {
    await page.goto('./?brand=paper&route=home&theme=light');
    await page.waitForSelector('.app-shell-main');
    await settle(page);
    // The More tab on a phone, the sidebar's profile entry on a wide screen
    const opener = narrow(info) ? '.ds-tab[aria-haspopup="dialog"]' : '.ds-sidebar__profile';
    await page.locator(opener).click();
    await page.waitForSelector('dialog.ds-sheet[open] .ds-tiles');
    await animationsDone(page);
    await page.locator('dialog.ds-sheet[open] .ds-appinfo').click();
    const sheet = page.locator('dialog.ds-appinfo-sheet[open]');
    await expect(sheet.locator('h2').first()).toHaveText('Über diese App');
    await animationsDone(page);
    await expect.poll(async () => openDialogs(page)).toEqual([{ cls: expect.stringContaining('ds-appinfo-sheet'), nested: false }]);
    // The More sheet slid out without taking the focus from the new sheet
    expect(await sheet.evaluate((d) => d.contains(document.activeElement))).toBe(true);
    const errors = watchErrors(page);
    const found = await auditPage(page, designAudit({ axe: false, skip: [...(touch(info) ? [] : ['tap-target']), 'layout-shift', 'cls'] }));
    const all = [...found, ...errors()];
    expect(all, formatFindings(all)).toEqual([]);
    await sheet.getByRole('button', { name: 'Schliessen' }).first().click();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect.poll(() => focused(page, opener)).toBe(true);
  });
});

test.describe('ProfileMenu badge', () => {
  const badgeOf = (page: Page) => page.locator('.lab-profile-preview .pf-card .nav-badge');
  const avatarBox = (page: Page) => page.locator('.lab-profile-preview .pf-card .pf-avatar').evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width) };
  });

  test('a dot is accent, spoken with the button; a count is accent too; danger on request; none without', async ({ page }) => {
    await page.goto('./?brand=paper&route=settings&theme=light');
    await page.waitForSelector('.lab-profile-preview .pf-card .pf-avatar');
    await expect(badgeOf(page)).toHaveCount(0);
    const plain = await avatarBox(page);
    const button = page.locator('.lab-profile-preview .pf-card');
    const plainName = await button.getAttribute('aria-label');

    await page.goto('./?brand=paper&route=settings&theme=light&pbadge=dot');
    await page.waitForSelector('.lab-profile-preview .pf-card .pf-avatar');
    const dot = badgeOf(page);
    await expect(dot).toHaveAttribute('data-dot', '');
    await expect(dot).toHaveAttribute('data-tone', 'accent');
    await expect(dot).toHaveAttribute('role', 'img');
    await expect(dot).toHaveAttribute('aria-label', 'Neues seit dem letzten Besuch');
    await expect(button).toHaveAttribute('aria-label', `${plainName}, Neues seit dem letzten Besuch`);
    expect(await avatarBox(page), 'the photo stays where it was').toEqual(plain);
    const colours = await dot.evaluate((el) => {
      const probe = document.createElement('span');
      probe.style.background = 'var(--ds-badge-dot)';
      el.parentElement!.append(probe);
      const want = getComputedStyle(probe).backgroundColor;
      probe.remove();
      const r = el.getBoundingClientRect();
      const photo = el.parentElement!.querySelector('.pf-avatar')!.getBoundingClientRect();
      return { bg: getComputedStyle(el).backgroundColor, want, w: r.width, top: r.top - photo.top, end: r.right - photo.right };
    });
    expect(colours.bg, 'the dot in the accent of the badges').toBe(colours.want);
    expect(colours.w).toBeGreaterThan(4);
    // At the photo's top end corner, as on a tab
    expect(Math.abs(colours.top)).toBeLessThanOrEqual(8);
    expect(Math.abs(colours.end)).toBeLessThanOrEqual(8);

    await page.goto('./?brand=paper&route=settings&theme=light&pbadge=count');
    await page.waitForSelector('.lab-profile-preview .pf-card .pf-avatar');
    await expect(badgeOf(page)).toHaveText('3');
    await expect(badgeOf(page)).toHaveAttribute('data-tone', 'accent');
    await expect(button).toHaveAttribute('aria-label', `${plainName}, 3 Neuigkeiten`);

    await page.goto('./?brand=paper&route=settings&theme=dark&pbadge=danger');
    await page.waitForSelector('.lab-profile-preview .pf-card .pf-avatar');
    await expect(badgeOf(page)).toHaveAttribute('data-tone', 'danger');
  });

  test('without a photo the badge stands out from the initials in every brand, light and dark', async ({ page }) => {
    for (const brand of ['paper', 'finance', 'omni', 'acme']) for (const theme of ['light', 'dark']) for (const kind of ['dot', 'count']) {
      await page.goto(`./?brand=${brand}&route=settings&theme=${theme}&pbadge=${kind}&photo=none`);
      await expect(page.locator('.lab-profile-preview .pf-card .pf-initials')).toHaveText('SL');
      const c = await badgeOf(page).evaluate((el) => {
        // Any CSS colour as sRGB, through a canvas
        const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })!;
        const lum = (colour: string) => {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = colour;
          ctx.fillRect(0, 0, 1, 1);
          const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
          return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
        };
        const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x! + 0.05) / (y! + 0.05); };
        const own = getComputedStyle(el);
        const avatar = getComputedStyle(el.parentElement!.querySelector('.pf-initials')!).backgroundColor;
        return { avatar: ratio(own.backgroundColor, avatar), digits: ratio(own.backgroundColor, own.color), ring: own.boxShadow };
      });
      expect(c.avatar, `${brand} ${theme} ${kind}: badge against the avatar`).toBeGreaterThanOrEqual(3);
      if (kind === 'count') expect(c.digits, `${brand} ${theme}: the count on its field`).toBeGreaterThanOrEqual(4.5);
      expect(c.ring, `${brand} ${theme} ${kind}: ring`).not.toBe('none');
    }
  });

  test('the badge passes the phone audit on the head and in the open menu', async ({ page }, info) => {
    const errors = watchErrors(page);
    await page.goto('./?brand=paper&route=settings&theme=light&pbadge=dot');
    await page.waitForSelector('.app-shell-main');
    await settle(page);
    const opts = designAudit({ axe: false, skip: [...(touch(info) ? [] : ['tap-target']), 'layout-shift', 'cls'] });
    let found = await auditPage(page, opts);
    expect(found, formatFindings(found)).toEqual([]);
    await page.locator('.lab-profile-preview .pf-card').click();
    await expect(page.locator('dialog.pf-menu[open] .ds-appinfo__text')).toBeVisible();
    await animationsDone(page);
    found = [...await auditPage(page, opts), ...errors()];
    expect(found, formatFindings(found)).toEqual([]);
  });
});
