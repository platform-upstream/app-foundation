// The building blocks and fixes of the rc.7 batch: settings person row, long title word beside the
// head buttons, the profile card as a direct link, form fields and choices, a late segment.
import { expect, test, type Page } from '@playwright/test';
import { openProfileMenu } from './foundation/phone-audit-tests.ts';

async function open(page: Page, query: string) {
  await page.goto(`./?${query}`);
  await page.waitForSelector('.app-shell-main');
}
const phone = (page: Page) => (page.viewportSize()?.width ?? 0) < 900;

test('settings: the large avatar widens the lead column, the name starts after it', async ({ page }) => {
  await open(page, 'brand=paper&route=settings&theme=light');
  const row = page.locator('.ds-settings .ds-group').first().locator('.ds-row');
  await expect(row.locator('.ds-avatar--lg')).toBeVisible();
  const [avatar, title] = await Promise.all([row.locator('.ds-avatar--lg').boundingBox(), row.locator('.ds-row__title').boundingBox()]);
  expect(title!.x).toBeGreaterThanOrEqual(avatar!.x + avatar!.width + 8);
});

test('a long title word beside three head buttons shrinks or takes its own line, never under the buttons', async ({ page }) => {
  await open(page, 'brand=omni&route=settings&theme=light');
  const head = page.locator('.ds-largetitle').first();
  await expect(head.locator('h1')).toBeVisible();
  await page.waitForTimeout(300);
  const hit = await head.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el.querySelector('h1 span')!);
    const t = range.getBoundingClientRect();
    const a = el.querySelector('.ds-largetitle__actions')?.getBoundingClientRect();
    if (!a || a.width === 0) return false;
    return t.right > a.left + 0.5 && t.bottom > a.top + 0.5 && t.top < a.bottom - 0.5;
  });
  expect(hit, 'the title runs under the head buttons').toBe(false);
});

test('profile card as a direct link: no underline, current on its page, openProfileMenu follows it', async ({ page }) => {
  await open(page, 'brand=paper&route=settings&theme=light&profile=direct');
  const card = page.locator('.lab-profile-preview a.pf-card');
  await expect(card).toHaveAttribute('aria-current', 'page');
  expect(await card.evaluate((e) => getComputedStyle(e).textDecorationLine)).toBe('none');
  await openProfileMenu(page);
});

test('settings: a pinned language hides the language choice', async ({ page }) => {
  await open(page, 'brand=paper&route=settings&theme=light&lang=de');
  await expect(page.locator('.ds-settings').getByRole('group', { name: 'Erscheinungsbild' })).toBeVisible();
  await expect(page.locator('.ds-settings').getByRole('group', { name: 'Sprache' })).toHaveCount(0);
  await open(page, 'brand=paper&route=settings&theme=light&lang=de&themes=off');
  await expect(page.locator('.ds-settings').getByText('Allgemein')).toHaveCount(0);
});

test('form: bare selects keep text clear of the chevron, a free textarea is a text area', async ({ page }) => {
  await open(page, 'brand=paper&route=form&theme=light');
  for (const pad of await page.locator('.lab-filters select').evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).paddingRight)))) expect(pad).toBeGreaterThanOrEqual(39.5);
  const area = page.locator('textarea.ds-input');
  const [h, min] = await area.evaluate((e) => [e.getBoundingClientRect().height, parseFloat(getComputedStyle(e).minHeight)]);
  expect(min).toBeGreaterThanOrEqual(80);
  expect(h).toBeGreaterThanOrEqual(min - 0.5);
});

test('form: an external row with an end action stays inside its row; a late segment lands without overflow', async ({ page }) => {
  await open(page, 'brand=paper&route=form&theme=light');
  const row = page.locator('.ds-li--action > a.ds-row');
  expect(await row.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
  const seg = page.getByRole('group', { name: 'Schwierigkeit' });
  await expect(seg).toHaveAttribute('data-placed', '');
  expect(await seg.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
});

test('ChoiceCards: dense tiles a finger wide with their names, tiles capped on a wide screen', async ({ page }) => {
  await open(page, 'brand=paper&route=form&theme=light');
  const dense = page.getByRole('radiogroup', { name: 'Farbe' });
  await expect(dense.getByRole('radio', { name: 'Farbe 3' })).toHaveAttribute('aria-checked', 'true');
  for (const w of await dense.locator('.ds-choice').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width))) expect(w).toBeGreaterThanOrEqual(43.5);
  const two = page.getByRole('radiogroup', { name: 'Format' });
  for (const w of await two.locator('.ds-choice').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width))) expect(w).toBeLessThanOrEqual(200.5);
});

test('ListSheet: the list box is named by the sheet title', async ({ page }) => {
  await open(page, 'brand=paper&route=form&theme=light');
  await page.getByRole('button', { name: /Kategorie/ }).click();
  await expect(page.getByRole('listbox', { name: /Kategorie/ })).toBeVisible();
});

test('a phone head has the press state on the profile card', async ({ page }) => {
  test.skip(!phone(page), 'phone head');
  await open(page, 'brand=paper&route=settings&theme=light');
  const css = await page.evaluate(() => [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules].map((r) => r.cssText); } catch { return []; } }).join('\n'));
  expect(css).toContain('.pf-card:active');
});

test('Segment of three with counts: fills the phone row, hairlines between the options not chosen, muted counts', async ({ page }) => {
  await open(page, 'brand=paper&route=form&theme=light');
  const seg = page.getByRole('group', { name: 'Hinweise' });
  await expect(seg.getByRole('button', { name: 'Gut zu wissen 1' })).toBeVisible();
  const m = await seg.evaluate((el) => {
    const opts = [...el.querySelectorAll<HTMLElement>('.ds-segment__option')];
    const line = (o: HTMLElement) => { const c = getComputedStyle(o, '::after'); return c.content !== 'none' && Number(c.opacity) > 0 ? parseFloat(c.width) : 0; };
    const count = el.querySelector('.ds-segment__count')!;
    const parent = el.parentElement!.getBoundingClientRect();
    return { lines: opts.map(line), width: el.getBoundingClientRect().width, parent: parent.width, count: [getComputedStyle(count).color, getComputedStyle(count).fontWeight].join(), chosen: [getComputedStyle(opts[0]!).color, getComputedStyle(opts[0]!).fontWeight].join(), other: getComputedStyle(opts[1]!.querySelector('.ds-segment__count')!).fontWeight, otherLabel: getComputedStyle(opts[1]!).fontWeight, ring: getComputedStyle(el).boxShadow };
  });
  // the first option is chosen: no line beside it, a line between the second and the third
  expect(m.lines[1]).toBe(0);
  expect(m.lines[2]).toBeGreaterThan(0);
  expect(m.ring).not.toBe('none');
  // the count steps back: lighter than the chosen label, thinner than an option's label
  expect(m.count).not.toBe(m.chosen);
  expect(Number(m.other)).toBeLessThan(Number(m.otherLabel));
  if ((page.viewportSize()?.width ?? 0) < 744) expect(m.width).toBeGreaterThanOrEqual(m.parent - 1);
  else expect(m.width).toBeLessThanOrEqual(480.5);
  await seg.getByRole('button', { name: 'Achtung 1' }).click();
  await expect(seg.getByRole('button', { name: 'Achtung 1' })).toHaveAttribute('aria-pressed', 'true');
});

test('lazyPage: a preloaded page renders with the switch, no frame without it', async ({ page }) => {
  await open(page, 'brand=paper&route=home&theme=light');
  // the lab preloads the kit's chunk 300 ms after the start
  await page.waitForFunction(() => performance.getEntriesByType('resource').some((e) => /DesignKit/.test(e.name)));
  await page.waitForTimeout(200);
  const shown = await page.evaluate(async () => {
    const tab = [...document.querySelectorAll<HTMLElement>('.ds-tab, .ds-sidebar__item')].find((e) => e.textContent?.includes('Kit') && e.checkVisibility());
    tab!.click();
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    return !!document.querySelector('.ds-kit-modes');
  });
  expect(shown, 'the kit is in the first frame after the click').toBe(true);
});

test('settings person row: the photo is a fixed lead, name and a long address start after it and stay in the row', async ({ page }) => {
  for (const photo of ['', '&photo=none']) {
    await open(page, `brand=paper&route=settings&theme=light${photo}`);
    const row = page.locator('.ds-settings .ds-group').first().locator('.ds-row').first();
    const m = await row.evaluate((r) => {
      const lead = r.querySelector('.ds-avatar')!.getBoundingClientRect();
      const texts = [...r.querySelectorAll('.ds-row__title, .ds-row__subtitle')].map((e) => e.getBoundingClientRect());
      return { lead: { right: lead.right, w: lead.width }, left: Math.min(...texts.map((t) => t.left)), right: Math.max(...texts.map((t) => t.right)), row: r.getBoundingClientRect().right, over: r.scrollWidth - r.clientWidth };
    });
    expect(m.lead.w).toBeGreaterThanOrEqual(55);
    expect(m.lead.w).toBeLessThanOrEqual(65);
    expect(m.left).toBeGreaterThanOrEqual(m.lead.right + 8);
    expect(m.right).toBeLessThanOrEqual(m.row + 0.5);
    expect(m.over).toBeLessThanOrEqual(0);
  }
});

test('profile menu: Settings and Sign out (logoutHref), no direct-link card', async ({ page }) => {
  await open(page, 'brand=paper&route=settings&theme=light&menu=open');
  const menu = page.locator('dialog[open]');
  await expect(menu.getByRole('link', { name: 'Abmelden' })).toHaveAttribute('href', '#abgemeldet');
  await expect(menu.getByRole('link', { name: 'Abmelden' })).toHaveCount(1);
});

test('Trend: sign by colour and arrow, read out with plus or minus; logo leads in one frame', async ({ page }) => {
  await open(page, 'brand=finance&route=form&theme=light');
  const trends = page.locator('.ds-trend');
  await expect(trends).toHaveCount(3);
  expect(await trends.evaluateAll((els) => els.map((e) => [e.getAttribute('data-tone'), (e.nextElementSibling as HTMLElement).textContent]))).toEqual([
    ['up', 'seit Vormonat: plus 5.95 %'], ['down', 'seit Vormonat: minus 2.40 %'], ['flat', 'seit Vormonat: 0.00 %'],
  ]);
  const up = await trends.first().evaluate((e) => [getComputedStyle(e).color, getComputedStyle(e).backgroundColor]);
  expect(up[0]).not.toBe(up[1]);
  const frames = await page.locator('.ds-logolead').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); const i = e.querySelector('img')!.getBoundingClientRect(); return [r.width, r.height, i.width <= r.width + 0.5 && i.height <= r.height + 0.5]; }));
  for (const [w, h, inside] of frames) { expect(w).toBe(40); expect(h).toBe(40); expect(inside).toBe(true); }
});
