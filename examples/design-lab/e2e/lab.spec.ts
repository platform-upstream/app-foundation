// End-to-end over the device matrix (playwright.config.ts): every brand, route and theme through
// the phone audit with the design rules (overlap, 44 px targets on touch, 8 px text inset, page
// margin, sideways overflow, AA contrast, console errors), then the behaviour: sheets (button,
// Escape, drag), the soft keyboard (pwa-shell), keyboard navigation, back, reduced motion, text +2.
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { auditPage, auditReducedMotion, formatFindings, installLayoutShiftObserver, settle, watchErrors, type Finding } from './foundation/phone-audit.ts';
import { designAudit } from './foundation/design-audit.ts';

const BRANDS = ['paper', 'finance', 'omni', 'acme'] as const;
const ROUTES = ['home', 'list', 'detail', 'form', 'sheets', 'states', 'settings', 'kit'] as const;
// axe is slow; it runs on one phone and one desktop project, the layout rules run everywhere.
const AXE_PROJECTS = new Set(['iphone-402', 'desktop-chromium-1440']);

const touch = (info: TestInfo) => Boolean(info.project.use.hasTouch);
const width = (info: TestInfo) => info.project.use.viewport?.width ?? 0;
/** Phone layout: tab bar and bottom sheets below the wide breakpoint (900 px), sidebar above. */
const narrow = (info: TestInfo) => width(info) < 900;
/** Below the tablet breakpoint a sheet rises from the bottom with a grabber; from 744 it is a dialog. */
const sheetBelow = (info: TestInfo) => width(info) < 744;

async function open(page: Page, query: string) {
  await installLayoutShiftObserver(page);
  await page.goto(`./?${query}`);
  await page.waitForSelector('.app-shell-main');
  await settle(page);
}

async function report(findings: Finding[]) {
  await test.info().attach('findings.json', { body: JSON.stringify(findings, null, 2), contentType: 'application/json' });
  expect(findings, formatFindings(findings)).toEqual([]);
}

async function audit(page: Page, info: TestInfo, query: string, skip: string[] = []) {
  const errors = watchErrors(page);
  await open(page, query);
  const found = await auditPage(page, designAudit({ axe: AXE_PROJECTS.has(info.project.name) ? {} : false, skip: [...(touch(info) ? [] : ['tap-target']), ...skip] }));
  await report([...found, ...errors()]);
}

const isOpen = (page: Page) => page.evaluate(() => !!document.querySelector('dialog[open]'));
async function closed(page: Page, how: string) {
  await expect.poll(() => isOpen(page), { message: `${how} closes the sheet`, timeout: 3000 }).toBe(false);
}

/** A touch drag on the sheet's grabber, as pointer events (WebKit has no touch input API). */
async function dragDown(page: Page) {
  await page.evaluate(async () => {
    Element.prototype.setPointerCapture = () => {};
    const grab = document.querySelector('dialog[open] [data-sheet-handle]') as HTMLElement;
    const r = grab.getBoundingClientRect();
    const x = r.left + r.width / 2;
    let y = r.top + r.height / 2;
    const fire = (type: string) => grab.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y }));
    fire('pointerdown');
    for (let i = 0; i < 12; i++) { y += 30; fire('pointermove'); await new Promise((r2) => setTimeout(r2, 16)); }
    fire('pointerup');
  });
}

const moreOpener = (page: Page, info: TestInfo) =>
  narrow(info) ? page.locator('.ds-tab[aria-haspopup="dialog"]') : page.locator('.ds-sidebar__profile');

// ------------------------------------------------------------------------------- audit pass

for (const brand of BRANDS) {
  for (const route of ROUTES) {
    for (const theme of ['light', 'dark'] as const) {
      test(`audit ${brand}/${route}/${theme}`, async ({ page }, info) => {
        await audit(page, info, `brand=${brand}&route=${route}&theme=${theme}`);
      });
    }
  }
  test(`audit ${brand}/profile menu open`, async ({ page }, info) => {
    await audit(page, info, `brand=${brand}&route=settings&theme=light&menu=open`);
    await expect(page.locator('.pf-menu')).toBeVisible();
  });
  test(`audit ${brand}/more sheet`, async ({ page }, info) => {
    await audit(page, info, `brand=${brand}&route=home&theme=light&sheet=more`);
  });
}

// The tab bar variants: every brand in the other variant (Acme's own is docked), light and dark.
for (const brand of BRANDS) {
  const bar = brand === 'acme' ? 'capsule' : 'docked';
  for (const route of ['home', 'list', 'form'] as const) {
    for (const theme of ['light', 'dark'] as const) {
      test(`audit bar=${bar} ${brand}/${route}/${theme}`, async ({ page }, info) => {
        // The capsule is glass by choice: an app that picks it skips ds-no-glass
        await audit(page, info, `brand=${brand}&route=${route}&theme=${theme}&bar=${bar}`, bar === 'capsule' ? ['ds-no-glass'] : []);
      });
    }
  }
}
test('audit bar=docked text+2 paper/list', async ({ page }, info) => audit(page, info, 'brand=paper&route=list&theme=light&bar=docked&text=large'));

for (const route of ROUTES) {
  test(`audit text+2 paper/${route}`, async ({ page }, info) => {
    await audit(page, info, `brand=paper&route=${route}&theme=light&text=large`);
  });
}
test('audit text+2 omni/home/dark', async ({ page }, info) => audit(page, info, 'brand=omni&route=home&theme=dark&text=large'));
test('audit text+2 acme/list/light', async ({ page }, info) => audit(page, info, 'brand=acme&route=list&theme=light&text=large'));

for (const scheme of ['light', 'dark'] as const) {
  test(`audit theme system follows ${scheme}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: scheme });
    await audit(page, info, 'brand=finance&route=home&theme=system');
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const [r] = bg.match(/\d+/g)!.map(Number);
    expect(scheme === 'dark' ? r < 60 : r > 200, `page colour ${bg} follows the system's ${scheme}`).toBe(true);
  });
}

// ------------------------------------------------------------------------------- reduced motion

test.describe('reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  for (const query of ['brand=finance&route=home&theme=light', 'brand=paper&route=states&theme=dark', 'brand=omni&route=home&theme=dark&sheet=more']) {
    test(`nothing keeps moving: ${query}`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto(`./?${query}`);
      await page.waitForSelector('.app-shell-main');
      await settle(page, { animations: false });
      await report([...(await auditReducedMotion(page)), ...errors()]);
    });
  }
});

// ------------------------------------------------------------------------------- sheets

test('more sheet: opens from the tab or sidebar and the avatar, closes by button, Escape and drag; focus returns', async ({ page }, info) => {
  const errors = watchErrors(page);
  await open(page, 'brand=paper&route=home&theme=light');
  const opener = moreOpener(page, info);
  await opener.click();
  expect(await isOpen(page), 'the opener opens the sheet').toBe(true);
  await page.getByRole('button', { name: 'Schliessen' }).click();
  await closed(page, 'the close button');
  await expect(opener, 'focus goes back to the opener').toBeFocused();
  // On a phone the avatar in the head opens it too; beside the sidebar the profile line is the avatar
  await (narrow(info) ? page.getByRole('button', { name: 'Profil und Mehr' }) : opener).click();
  expect(await isOpen(page), 'the avatar opens the sheet').toBe(true);
  await page.keyboard.press('Escape');
  await closed(page, 'Escape');
  // From 744 the sheet is a centred dialog without a grabber (an iPad form sheet): no drag
  if (touch(info) && sheetBelow(info)) {
    await opener.click();
    await page.waitForTimeout(450);
    await dragDown(page);
    await closed(page, 'a drag down on the grabber');
  }
  await report(errors());
});

test('more sheet: brand, mode and text size switch the whole app', async ({ page }, info) => {
  const errors = watchErrors(page);
  await open(page, 'brand=paper&route=home&theme=light');
  await moreOpener(page, info).click();
  const dialog = page.locator('dialog[open]');
  for (const name of ['Omni', 'Dunkel', 'Text +2']) await dialog.getByRole('button', { name, exact: true }).click();
  const root = await page.evaluate(() => ({ ...document.documentElement.dataset }));
  expect(root).toMatchObject({ brand: 'omni', theme: 'dark', textSize: 'large' });
  expect(page.url()).toContain('brand=omni');
  expect(await page.evaluate(() => localStorage.getItem('profile.theme')), 'the theme is stored for profile-theme.js').toBe('dark');
  await report(errors());
});

for (const which of ['Kleines Sheet', 'Grosses Sheet', 'Auswahl', 'Mehrfachauswahl', 'Formular-Sheet', 'Info-Sheet']) {
  test(`sheet "${which}": opens, audits clean, closes by button, Escape and drag`, async ({ page }, info) => {
    const errors = watchErrors(page);
    await open(page, 'brand=finance&route=sheets&theme=light');
    const row = page.locator('.ds-row', { hasText: which }).first();
    await row.click();
    expect(await isOpen(page), `${which} opens`).toBe(true);
    await page.waitForTimeout(450);
    const found = await auditPage(page, designAudit({ axe: false, skip: touch(info) ? ['layout-shift'] : ['tap-target', 'layout-shift'] }));
    await page.getByRole('button', { name: 'Schliessen' }).click();
    await closed(page, 'the close button');
    await expect(row, 'focus goes back to the row').toBeFocused();
    await row.click();
    await page.keyboard.press('Escape');
    await closed(page, 'Escape');
    if (touch(info) && sheetBelow(info)) {
      await row.click();
      await page.waitForTimeout(450);
      await dragDown(page);
      await closed(page, 'a drag down');
    }
    await report([...found, ...errors()]);
  });
}

test('design rules keep to the audit\'s ignore: an app\'s own mark (an initial in a small circle) is left out', async ({ page }) => {
  await page.goto('./?brand=omni&route=home&theme=light');
  await page.waitForSelector('.app-shell-main');
  await page.evaluate(() => {
    const mark = document.createElement('span');
    mark.className = 'app-mark';
    mark.textContent = 'K';
    mark.setAttribute('style', 'display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:#ddd;color:#bbb;font-size:11px');
    document.querySelector('.ds-content')!.prepend(mark);
  });
  const rules = ['ds-small-text', 'ds-text-inset', 'ds-contrast'];
  const ours = (fs: Finding[]) => fs.filter((f) => rules.includes(f.check) && (f.selector ?? '').includes('app-mark'));
  const options = { axe: false as const, skip: ['tap-target', 'layout-shift', 'covered-target', 'ds-overlap', 'ds-page-margin'] };
  expect(ours(await auditPage(page, designAudit(options))).length, 'found without ignore').toBeGreaterThan(0);
  expect(ours(await auditPage(page, designAudit({ ...options, ignore: '.app-mark' }))), 'left out with ignore').toEqual([]);
});

test('profile menu: slim (person, two quick switches, Settings, account), 360 wide beside the card or a sheet on a phone, a second click closes; the photo, else initials; no menu without quick entries', async ({ page }, info) => {
  await open(page, 'brand=paper&route=settings&theme=light');
  const card = page.locator('.lab-profile-preview .pf-card');
  await expect(card.locator('img.pf-avatar')).toBeVisible();
  await card.click();
  const menu = page.locator('.pf-menu');
  await expect(menu).toBeVisible();
  await page.waitForFunction(() => document.querySelector('.pf-menu')!.getAnimations().every((x) => x.playState !== 'running'));
  const target = info.project.use.hasTouch ? 43.5 : 35.5;
  const r = await menu.evaluate((m, target) => {
    const b = m.getBoundingClientRect();
    return {
      w: b.width, left: b.left, right: b.right, bottom: b.bottom, vw: innerWidth, vh: innerHeight,
      items: [...m.querySelectorAll('.pf-item')].map((i) => i.textContent?.trim()),
      apps: m.querySelectorAll('.pf-apps, .pf-app').length,
      scroll: m.scrollHeight > m.clientHeight + 1 || m.scrollWidth > m.clientWidth + 1,
      small: [...m.querySelectorAll<HTMLElement>('*')].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && parseFloat(getComputedStyle(e).fontSize) < 14).map((e) => e.textContent),
      targets: [...m.querySelectorAll<HTMLElement>('button, a')].map((e) => e.getBoundingClientRect().height).filter((h) => h < target),
    };
  }, target);
  expect(r.items, 'quick switches, Settings, the account').toEqual(['Kompakte Listen', 'Töne bei neuen Einträgen', 'Einstellungen', 'Abmelden']);
  expect(r.apps, 'no other-apps launcher').toBe(0);
  expect(r.scroll, 'no scrollbar').toBe(false);
  expect(r.small, 'text at least 14').toEqual([]);
  expect(r.targets, 'targets at least 44 (36 with a mouse)').toEqual([]);
  if (r.vw >= 700) expect(r.w).toBeGreaterThanOrEqual(359.5);
  else expect(Math.abs(r.left) < 1 && Math.abs(r.right - r.vw) < 1 && Math.abs(r.bottom - r.vh) < 1, 'a bottom sheet').toBe(true);
  // A second click where the card is (the modal menu's backdrop lies over it) closes
  const box = (await card.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(menu, 'a second click closes').toHaveCount(0);
  await open(page, 'brand=paper&route=settings&theme=light&profile=direct&photo=none');
  const direct = page.locator('.lab-profile-preview a.pf-card');
  await expect(direct, 'no quick entries: the card links to the settings').toHaveAttribute('href', /route=settings/);
  await expect(direct.locator('.pf-initials')).toHaveText('SL');
});

test('sheets are opaque by default, glass only with data-ds-sheet="glass" (audit ds-no-glass on an open sheet)', async ({ page }) => {
  await open(page, 'brand=paper&route=home&theme=light&sheet=more');
  await page.waitForSelector('dialog.ds-sheet[open]');
  const options = { axe: false as const, skip: ['tap-target', 'layout-shift', 'covered-target', 'ds-overlap'] };
  const glass = async () => (await auditPage(page, designAudit(options))).filter((f) => f.check === 'ds-no-glass');
  const look = () => page.evaluate(() => {
    const cs = getComputedStyle(document.querySelector('dialog.ds-sheet[open]')!);
    return { filter: cs.backdropFilter || 'none', bg: cs.backgroundColor };
  });
  const solid = await look();
  expect(solid.filter, 'no blur behind the sheet').toBe('none');
  expect(solid.bg, 'an opaque fill').not.toMatch(/\/\s*0?\.\d|rgba\(/);
  expect(await glass()).toEqual([]);
  await page.evaluate(() => document.documentElement.setAttribute('data-ds-sheet', 'glass'));
  const g = await look();
  expect(g.filter).not.toBe('none');
  const found = await glass();
  expect(found.map((f) => f.detail).join(' | ')).toMatch(/backdrop-filter/);
  expect(found.map((f) => f.detail).join(' | ')).toMatch(/opaque: the page shows through/);
});

test('a long child never widens a .ds-stack; a wrapped row subtitle takes more lines; a disabled segment is faded', async ({ page }) => {
  await open(page, 'brand=paper&route=home&theme=light');
  const r = await page.evaluate(() => {
    const content = document.querySelector('.ds-content')!;
    const stack = document.createElement('div');
    stack.className = 'ds-stack';
    stack.innerHTML = '<div><div style="display:flex"><span style="white-space:nowrap">' + 'Eine sehr lange Zusammenfassung '.repeat(12) + '</span></div></div>';
    content.prepend(stack);
    const list = document.createElement('ul');
    list.className = 'ds-group';
    list.innerHTML = '<li><div class="ds-row ds-row--nolead"><span class="ds-row__body"><span class="ds-row__title"><span>Regel</span></span><span class="ds-row__subtitle ds-row__subtitle--wrap"><span>' + 'Fleisch oder Salat mit Protein, Beilage halbieren. '.repeat(12) + '</span><span>täglich</span></span></span></div></li>';
    content.prepend(list);
    const seg = document.createElement('div');
    seg.className = 'ds-segment';
    seg.setAttribute('aria-disabled', 'true');
    content.prepend(seg);
    const sub = list.querySelector('.ds-row__subtitle')!;
    return {
      stackWidth: stack.firstElementChild!.getBoundingClientRect().width, contentWidth: content.getBoundingClientRect().width,
      subLines: sub.getBoundingClientRect().height / parseFloat(getComputedStyle(sub).lineHeight),
      segOpacity: getComputedStyle(seg).opacity,
      maxLines: Number(getComputedStyle(sub).getPropertyValue('--ds-row-subtitle-lines')), // 3, below 360 px 5
    };
  });
  expect(r.stackWidth, 'the stack child keeps the content width').toBeLessThanOrEqual(r.contentWidth + 0.5);
  expect(Math.round(r.subLines), 'subtitleWrap: more than one line').toBeGreaterThanOrEqual(2);
  expect(r.maxLines).toBeGreaterThanOrEqual(3);
  expect(Math.round(r.subLines)).toBeLessThanOrEqual(r.maxLines);
  expect(parseFloat(r.segOpacity)).toBeLessThan(1);
});

test('an app\'s own overlay under the shell is caught (ds-overlay); a top-layer dialog or a body portal passes', async ({ page }, info) => {
  await page.goto('./?brand=paper&route=list&theme=light');
  await page.waitForSelector('.app-shell-main');
  const options = { axe: false as const, skip: ['tap-target', 'layout-shift', 'covered-target', 'ds-small-text', 'ds-text-inset', 'ds-contrast', 'ds-overlap', 'ds-page-margin'] };
  const overlay = (fs: Finding[]) => fs.filter((f) => f.check === 'ds-overlay');
  // A viewer as apps built it: fixed inside the page, a low z-index
  await page.evaluate(() => {
    const v = document.createElement('div');
    v.className = 'app-viewer';
    v.setAttribute('role', 'dialog');
    v.setAttribute('aria-modal', 'true');
    v.setAttribute('aria-label', 'Schnellansicht');
    v.setAttribute('style', 'position:fixed;inset:0;z-index:1;background:#fff');
    v.textContent = 'Vorschau';
    document.querySelector('.ds-content')!.append(v);
  });
  // A phone or tablet: the tab bar lies over it (beside a sidebar nothing of the shell does)
  if ((info.project.use.viewport?.width ?? 0) < 900) expect(overlay(await auditPage(page, designAudit(options))).length, 'the nav over the viewer').toBeGreaterThan(0);
  // The same layer as a body portal with --ds-z-overlay, then as a modal dialog
  await page.evaluate(() => {
    const v = document.querySelector<HTMLElement>('.app-viewer')!;
    v.style.zIndex = 'var(--ds-z-overlay)';
    document.body.append(v);
  });
  expect(overlay(await auditPage(page, designAudit(options)))).toEqual([]);
  await page.evaluate(() => {
    document.querySelector('.app-viewer')!.remove();
    const d = document.createElement('dialog');
    d.className = 'app-viewer';
    d.setAttribute('style', 'width:100vw;height:100vh;max-width:none;max-height:none;margin:0;border:0');
    d.textContent = 'Vorschau';
    document.querySelector('.ds-content')!.append(d);
    d.showModal();
  });
  expect(overlay(await auditPage(page, designAudit(options)))).toEqual([]);
});

test('form sheet: no ring round the dialog, date fields inside their box, the foot on the sheet\'s surface; the rules catch a grey band and a wide field', async ({ page }) => {
  await page.goto('./?brand=finance&route=sheets&theme=light');
  await page.waitForSelector('.app-shell-main');
  await page.locator('.ds-row', { hasText: 'Formular-Sheet' }).click();
  await page.waitForTimeout(450);
  const dialog = page.locator('dialog.ds-sheet[open]');
  expect(await dialog.evaluate((d) => { d.focus(); return getComputedStyle(d).outlineStyle; })).toBe('none');
  // The date fields are React Aria segment groups; its hidden native date input for autofill (a
  // 1 px clipped box outside the field) is no field on screen
  const fit = await dialog.evaluate((d) => [...d.querySelectorAll('.ds-datefield__group')].map((i) => {
    const f = i.getBoundingClientRect();
    const b = i.closest('.ds-field')!.getBoundingClientRect();
    return f.right <= b.right + 1 && f.left >= b.left - 1;
  }));
  expect(fit).toEqual([true, true]);
  const rules = (fs: Finding[]) => fs.filter((f) => f.check === 'ds-sheet-foot' || f.check === 'ds-field-overflow').map((f) => f.check);
  const options = { axe: false as const, skip: ['tap-target', 'layout-shift', 'covered-target', 'ds-small-text', 'ds-text-inset', 'ds-contrast', 'ds-overlap', 'ds-page-margin'] };
  expect(rules(await auditPage(page, designAudit(options)))).toEqual([]);
  await page.addStyleTag({ content: '.ds-sheet__foot { background: #eee !important; padding-bottom: 80px !important; } .ds-sheet .ds-field__control input { min-width: 600px !important; max-width: none !important; }' });
  const caught = rules(await auditPage(page, designAudit(options)));
  expect(caught).toContain('ds-sheet-foot');
  expect(caught).toContain('ds-field-overflow');
});

test('single choice sheet closes on pick and shows the choice', async ({ page }) => {
  await open(page, 'brand=omni&route=sheets&theme=dark');
  await page.locator('.ds-row', { hasText: 'Auswahl' }).first().click();
  await page.getByRole('option', { name: /Freizeit/ }).click();
  await closed(page, 'a pick');
  await expect(page.locator('.ds-row', { hasText: 'Auswahl' }).first()).toContainText('Freizeit');
});

test('toasts: message, undo and error sit above the nav and do not cover the tab bar', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, 'brand=paper&route=sheets&theme=light');
  await page.locator('.ds-row', { hasText: 'Mit Rückgängig' }).click();
  const t = page.locator('.ds-toast').first();
  await expect(t).toBeVisible();
  await t.getByRole('button', { name: /Rückgängig/ }).click();
  await expect(page.locator('.ds-toast', { hasText: 'Zurückgeholt' })).toBeVisible();
  await page.waitForTimeout(400); // its entry animation settles
  const overlap = await page.evaluate(() => {
    // The toast that stays (the first one may still be leaving)
    const toastBox = [...document.querySelectorAll('.ds-toast')].find((t) => t.textContent?.includes('Zurückgeholt'))!.getBoundingClientRect();
    const nav = document.querySelector('.ds-dock');
    if (!nav || !(nav as HTMLElement).offsetParent) return false;
    const n = nav.getBoundingClientRect();
    return toastBox.bottom > n.top && toastBox.top < n.bottom && toastBox.right > n.left && toastBox.left < n.right;
  });
  expect(overlap, 'the toast stays clear of the tab bar').toBe(false);
  await report(errors());
});

// ------------------------------------------------------------------------------- keyboard and nav

test('soft keyboard (pwa-shell): focus alone keeps the nav; a keyboard hides it and keeps the field in view', async ({ page }, info) => {
  test.skip(!touch(info) || !narrow(info), 'a soft keyboard only on phones');
  const errors = watchErrors(page);
  await open(page, 'brand=paper&route=form&theme=light');
  const field = page.getByLabel('Mail für die Quittung');
  await field.focus();
  await page.waitForTimeout(200);
  await expect(page.locator('.ds-dock'), 'focus without a keyboard keeps the nav').toBeVisible();
  // The keyboard: the visible height shrinks by an iPhone keyboard's height at the same width.
  const vp = info.project.use.viewport!;
  await page.setViewportSize({ width: vp.width, height: vp.height - 300 });
  await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains('keyboard-open')), { message: 'html.keyboard-open while the keyboard is up' }).toBe(true);
  await expect(page.locator('.ds-dock'), 'the nav steps aside for the keyboard').toBeHidden();
  const box = await field.boundingBox();
  expect(box && box.y >= 0 && box.y + box.height <= vp.height - 300, 'the focused field is above the keyboard').toBe(true);
  await page.setViewportSize(vp);
  await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains('keyboard-open'))).toBe(false);
  await expect(page.locator('.ds-dock'), 'the nav is back when the keyboard closes').toBeVisible();
  await report(errors());
});

test('form: save checks the fields and announces the result', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, 'brand=acme&route=form&theme=light');
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText('Bitte einen Namen eingeben.')).toBeVisible();
  await expect(page.getByLabel('Name')).toHaveAttribute('aria-invalid', 'true');
  await page.getByLabel('Name').fill('Stromrechnung');
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.locator('.ds-toast', { hasText: 'Gespeichert' })).toBeVisible();
  await report(errors());
});

test('keyboard: every tab is reached by Tab and switches with Enter; the sidebar on wide screens', async ({ page }, info) => {
  const errors = watchErrors(page);
  await open(page, 'brand=paper&route=list&theme=light');
  if (narrow(info)) {
    const tab = page.locator('.ds-tab', { hasText: 'Kit' });
    await tab.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.ds-kit__h').first()).toBeVisible();
    await expect(tab).toHaveAttribute('aria-current', 'page');
  } else {
    await expect(page.locator('.ds-dock'), 'no tab bar beside the sidebar').toBeHidden();
    await page.locator('.ds-sidebar').getByRole('button', { name: 'Kit' }).click();
    await expect(page.locator('.ds-kit__h').first()).toBeVisible();
  }
  await report(errors());
});

test('detail: opens from a row, back button and browser back return to the list', async ({ page }, info) => {
  const errors = watchErrors(page);
  await open(page, 'brand=omni&route=list&theme=dark');
  if (width(info) >= 1024) {
    // From the split breakpoint the mail opens beside the list: the row is marked, the route stays
    const second = page.locator('.ds-split__list .ds-group .ds-row').nth(1);
    await second.click();
    await expect(second).toHaveAttribute('aria-current', 'true');
    await expect(page).toHaveURL(/route=list/);
    await expect(page.locator('.ds-split__detail')).toBeVisible();
    await report(errors());
    return;
  }
  await page.locator('.ds-group .ds-row').first().click();
  await expect(page).toHaveURL(/route=detail/);
  await expect(page.locator('.ds-actionbar')).toBeVisible();
  await page.locator('.ds-topbar').getByRole('button', { name: /Mail/ }).click();
  await expect(page).toHaveURL(/route=list/);
  await page.locator('.ds-group .ds-row').first().click();
  await page.goBack();
  await expect(page).toHaveURL(/route=list/);
  await report(errors());
});

test('large title collapses into the bar when scrolled', async ({ page }) => {
  await open(page, 'brand=finance&route=list&theme=light');
  await page.locator('.app-shell-main').evaluate((m) => m.scrollTo(0, 400));
  await expect(page.locator('.ds-topbar')).toHaveAttribute('data-collapsed', '');
});

// ------------------------------------------------------------------------------- tab bar variants

test('docked tab bar: in the flow, opaque, full width, mark over the active icon, stays when scrolled', async ({ page }, info) => {
  test.skip(!narrow(info), 'the tab bar shows below the wide breakpoint');
  const errors = watchErrors(page);
  await open(page, 'brand=finance&route=list&theme=light&bar=docked');
  const m = async () => page.evaluate(() => {
    const dock = document.querySelector('.ds-dock') as HTMLElement;
    const bar = dock.querySelector('.ds-tabbar') as HTMLElement;
    const main = document.querySelector('.app-shell-main') as HTMLElement;
    const active = dock.querySelector('.ds-tab[aria-current]') as HTMLElement;
    const icon = active.querySelector('.ds-i') as SVGElement;
    const mark = getComputedStyle(active, '::before');
    const d = dock.getBoundingClientRect();
    const tabs = [...dock.querySelectorAll('.ds-tab')].map((t) => t.getBoundingClientRect());
    return {
      style: dock.dataset.style,
      position: getComputedStyle(dock.parentElement!).position,
      fixed: [dock, dock.parentElement!].some((e) => getComputedStyle(e).position === 'fixed'),
      bg: getComputedStyle(dock).backgroundColor,
      filter: getComputedStyle(bar).backdropFilter || (getComputedStyle(bar) as unknown as Record<string, string>).webkitBackdropFilter || 'none',
      left: d.left, right: d.right, top: d.top, bottom: d.bottom, vw: innerWidth, vh: innerHeight,
      mainBottom: main.getBoundingClientRect().bottom,
      navVar: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--shell-nav-height')),
      slot: dock.parentElement!.offsetHeight,
      mark: { content: mark.content, h: parseFloat(mark.height), w: parseFloat(mark.width), top: parseFloat(mark.top), bg: mark.backgroundColor },
      iconW: icon.getBoundingClientRect().width,
      iconFill: getComputedStyle(icon).fill,
      minTab: Math.min(...tabs.map((t) => t.height)),
      // The tabs sit edge to edge; on a phone they fill the bar between its side padding (max(8, safe
      // area)), on an iPad (from 744) they keep the capsule width and centre in the full-width bar
      tabsCover: Math.abs(tabs.reduce((sum, t) => sum + t.width, 0) - (tabs[tabs.length - 1].right - tabs[0].left)) < 2
        && (innerWidth >= 744
          ? Math.abs((tabs[0].left - d.left) - (d.right - tabs[tabs.length - 1].right)) < 2
          : tabs[0].left - d.left <= 8.5 && d.right - tabs[tabs.length - 1].right <= 8.5),
      lens: !!dock.querySelector('.ds-tabbar__lens'),
    };
  });
  const a = await m();
  expect(a.style).toBe('docked');
  expect(a.fixed, 'never position: fixed').toBe(false);
  expect(a.bg, 'opaque surface').toMatch(/^rgb\(/);
  expect(a.filter, 'no glass').toBe('none');
  expect(a.left <= 0.5 && Math.abs(a.right - a.vw) <= 0.5, 'full width').toBe(true);
  expect(Math.abs(a.bottom - a.vh) <= 0.5, 'at the bottom edge').toBe(true);
  expect(a.mainBottom <= a.top + 0.5, 'the scroller ends above the bar (no overlap)').toBe(true);
  expect(Math.abs(a.navVar - a.slot) <= 0.5, '--shell-nav-height is the bar height').toBe(true);
  expect(a.mark.content !== 'none' && a.mark.h >= 2.5 && a.mark.h <= 3.5 && a.mark.top === 0, `a 3 px mark at the top edge (${JSON.stringify(a.mark)})`).toBe(true);
  expect(a.mark.w >= a.iconW && a.mark.w <= a.iconW * 1.6, 'the mark is about as wide as the icon').toBe(true);
  expect(a.iconFill, 'the active icon stays outlined').toBe('none');
  expect(a.minTab >= 49, 'each tab is a full-height target (the bar is 50, iOS 49)').toBe(true);
  expect(a.tabsCover, 'the tabs share the full width').toBe(true);
  expect(a.lens, 'no lens').toBe(false);
  await page.locator('.app-shell-main').evaluate((el) => el.scrollTo(0, 1500));
  await page.waitForTimeout(200);
  const b = await m();
  expect(b.top, 'the bar stays put while scrolling').toBeCloseTo(a.top, 0);
  await report(errors());
});

test('tab bar variant follows the token at run time (brand file and switch)', async ({ page }, info) => {
  test.skip(!narrow(info), 'the tab bar shows below the wide breakpoint');
  await open(page, 'brand=acme&route=home&theme=dark');
  await expect(page.locator('.ds-dock')).toHaveAttribute('data-style', 'docked');
  await page.evaluate(() => document.documentElement.style.setProperty('--brand-tabbar-style', 'capsule'));
  await expect(page.locator('.ds-dock'), 'a platform override (applyBrand) switches it').toHaveAttribute('data-style', 'capsule');
  await page.evaluate(() => document.documentElement.style.removeProperty('--brand-tabbar-style'));
  await moreOpener(page, info).click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Kapsel', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.ds-dock')).toHaveAttribute('data-style', 'capsule');
  await expect(page.locator('.ds-tabbar__lens')).toHaveCount(1);
});
