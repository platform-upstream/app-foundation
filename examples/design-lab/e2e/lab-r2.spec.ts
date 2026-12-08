// The lab's part of round 2 (owner feedback on the tablet): the switches for the alternatives, the
// Omni demo close to Omni today, the form with fields side by side, the detail pane with values,
// More active for pages from the More sheet, the sidebar groups, Finance's segment at 375, the
// detail's actions at the title block and wide screens with content for more columns. The module's
// own rules of round 2 are in runde2.spec.ts.
import { expect, test, type Page, type TestInfo } from '@playwright/test';

const width = (info: TestInfo) => info.project.use.viewport?.width ?? 0;
const narrow = (info: TestInfo) => width(info) < 900;

async function open(page: Page, query: string) {
  await page.goto(`./?${query}`);
  await page.waitForSelector('.app-shell-main');
  await page.waitForTimeout(150);
}

test.describe('switches for the alternatives', () => {
  test('the URL sets the attributes on <html>; nothing is stored', async ({ page }) => {
    await open(page, 'brand=paper&route=home&theme=light&shape=soft&surface=v2&sel=bar&accent2=on&shadow=on');
    const attrs = await page.evaluate(() => {
      const h = document.documentElement;
      return { shape: h.dataset.dsShape, surface: h.dataset.dsSurface, sel: h.dataset.dsSel, accent2: h.dataset.dsAccent2, elevation: h.dataset.dsElevation, stored: Object.keys(localStorage).filter((k) => /shape|surface|sel|accent|shadow|elevation|omnifilter/.test(k)) };
    });
    expect(attrs).toEqual({ shape: 'soft', surface: 'v2', sel: 'bar', accent2: 'on', elevation: 'raised', stored: [] });
    // Without the switches the brand decides: no attribute from the lab
    await open(page, 'brand=paper&route=home&theme=light');
    expect(await page.evaluate(() => document.documentElement.dataset.dsElevation ?? null)).toBeNull();
  });

  test('the kit switches them visibly and writes the URL', async ({ page }) => {
    await open(page, 'brand=finance&route=kit&theme=light');
    const box = page.locator('.lab-kit-variants');
    await box.scrollIntoViewIfNeeded();
    // radii and shadow have five steps each (F164): a select, the rest segments
    await expect(box.locator('.ds-segment')).toHaveCount(5);
    await expect(box.locator('select')).toHaveCount(2);
    await box.locator('.lab-variant', { hasText: 'Rundung' }).locator('select').selectOption('soft');
    await box.locator('.lab-variant', { hasText: 'Box-Schatten' }).locator('select').selectOption('on');
    await expect(page.locator('html')).toHaveAttribute('data-ds-shape', 'soft');
    await expect(page.locator('html')).toHaveAttribute('data-ds-elevation', 'raised');
    expect(page.url()).toContain('shape=soft');
    expect(page.url()).toContain('shadow=on');
    // Back to the default writes it out (a brand preset must not win over the switch)
    await box.locator('.lab-variant', { hasText: 'Rundung' }).locator('select').selectOption('medium');
    await expect(page.locator('html')).toHaveAttribute('data-ds-shape', 'medium');
  });

  test('the More sheet holds the same switches', async ({ page }) => {
    await open(page, 'brand=omni&route=home&theme=light&sheet=more');
    await expect(page.locator('dialog[open] .lab-variants .lab-variant')).toHaveCount(7);
  });
});

test.describe('Omni like the app today', () => {
  test('the AI button in the head (top bar on a desktop, head button on a phone)', async ({ page }, info) => {
    await open(page, 'brand=omni&route=home&theme=light');
    if (narrow(info)) await expect(page.locator('.ds-largetitle').getByRole('button', { name: 'KI fragen' })).toBeVisible();
    else await expect(page.locator('.ds-sidebar').getByRole('button', { name: 'KI', exact: true })).toBeVisible();
  });

  test('"Kein Fokus diese Woche" with "Fokus wählen" and "Meine Woche planen": by content, stacked full and equal on a phone', async ({ page }, info) => {
    await open(page, 'brand=omni&route=home&theme=light');
    const card = page.locator('section', { has: page.getByText('Kein Fokus diese Woche', { exact: true }) });
    const pick = card.getByRole('button', { name: 'Fokus wählen' });
    const plan = card.getByRole('button', { name: 'Meine Woche planen' });
    await pick.scrollIntoViewIfNeeded();
    await expect(pick).toBeVisible();
    await expect(plan).toBeVisible();
    const [p, box] = await Promise.all([pick.boundingBox(), card.locator('.ds-group').boundingBox()]);
    const q = await plan.boundingBox();
    if (width(info) < 744) {
      // Abnahme Fund 9: stacked buttons on a phone are one width, the box's inner width
      expect(Math.abs(p!.width - q!.width), 'stacked buttons equal').toBeLessThanOrEqual(1);
      expect(p!.width, 'full width in the box').toBeGreaterThan(box!.width - 48);
    } else expect(p!.width, 'not full width').toBeLessThan(box!.width - 40);
  });

  test('next week: no filled button in the head, the actions are the box foot', async ({ page }) => {
    await open(page, 'brand=omni&route=home&theme=light');
    const sec = page.locator('section', { has: page.getByText('Deine nächste Woche', { exact: true }) });
    await expect(sec.locator('.ds-section .ds-btn')).toHaveCount(0);
    const foot = sec.locator('.ds-group__foot');
    await expect(foot.getByRole('button', { name: 'Fokus übernehmen' })).toBeVisible();
    await expect(foot.getByRole('button', { name: 'Anpassen' })).toBeVisible();
    // The foot is inside the box, under the last row
    const [f, g] = await Promise.all([foot.boundingBox(), sec.locator('.ds-group').boundingBox()]);
    expect(f!.y + f!.height).toBeLessThanOrEqual(g!.y + g!.height + 1);
  });

  test('filter: chips by default, text tabs with ?omnifilter=tabs; both count and filter', async ({ page }) => {
    await open(page, 'brand=omni&route=home&theme=light');
    const chips = page.locator('.ds-chips', { has: page.locator('.ds-chip') }).first();
    await expect(chips.locator('.ds-chip')).toHaveCount(6);
    await expect(chips.locator('.ds-chip').first()).toHaveAttribute('aria-pressed', 'true');
    await expect(chips.locator('.ds-chip').first().locator('.ds-chip__count')).toHaveText('8');
    await chips.locator('.ds-chip', { hasText: 'Auto' }).click();
    await expect(page.getByText('Autoservice-Termin vereinbaren')).toBeVisible();
    await expect(page.getByText('Stromanbieter wechseln')).toHaveCount(0);
    await open(page, 'brand=omni&route=home&theme=light&omnifilter=tabs');
    await expect(page.locator('.ds-tabs [role="tab"]')).toHaveCount(6);
    await expect(page.locator('.ds-chip__count')).toHaveCount(0);
  });

  test('week strip: seven days, today marked; a day opens its time line', async ({ page }) => {
    await open(page, 'brand=omni&route=home&theme=light');
    const days = page.locator('.lab-week__day');
    await expect(days).toHaveCount(7);
    await expect(page.locator('.lab-week__day[aria-current="date"]')).toHaveAttribute('aria-pressed', 'true');
    await days.nth(4).scrollIntoViewIfNeeded();
    await days.nth(4).click();
    await expect(page.getByText('Freitag, 4. Dez.', { exact: true })).toBeVisible();
    await expect(page.locator('.lab-daygroup').getByText('Zahnarzt', { exact: true })).toBeVisible();
    await page.locator('.ds-section').getByRole('button', { name: 'Heute', exact: true }).click();
    await expect(page.getByText('Der Tag', { exact: true })).toBeVisible();
  });

  test('the day column: left from the split breakpoint, after the week\'s blocks on a phone', async ({ page }, info) => {
    await open(page, 'brand=omni&route=home&theme=light');
    const [day, review] = await Promise.all([
      page.locator('.lab-daygroup').boundingBox(),
      page.locator('section', { has: page.getByText('Rückblick KW 49', { exact: true }) }).boundingBox(),
    ]);
    if (width(info) >= 1024) expect(day!.x).toBeLessThan(review!.x);
    else expect(day!.y).toBeGreaterThan(review!.y);
  });
});

test.describe('forms, details, navigation', () => {
  test('fields side by side share the top line, help under one field moves nothing', async ({ page }, info) => {
    test.skip(width(info) < 744, 'one column on a phone');
    await open(page, 'brand=finance&route=form&theme=light');
    const top = (label: string) => page.locator('.ds-field', { has: page.getByText(label, { exact: true }) }).locator('input, button').first().boundingBox();
    const [name, amount, date, account] = await Promise.all([top('Name'), top('Betrag'), top('Datum'), top('Konto')]);
    expect(Math.abs(name!.y - amount!.y), 'Name and Betrag').toBeLessThanOrEqual(1);
    expect(Math.abs(date!.y - account!.y), 'Datum and Konto').toBeLessThanOrEqual(1);
  });

  test('desktop form: its own action row, buttons by content on the right', async ({ page }, info) => {
    test.skip(narrow(info), 'desktop only');
    await open(page, 'brand=finance&route=form&theme=light');
    const row = page.locator('.ds-form-col .ds-buttonrow');
    const save = row.getByRole('button', { name: 'Speichern' });
    await save.scrollIntoViewIfNeeded();
    const [s, r] = await Promise.all([save.boundingBox(), row.boundingBox()]);
    expect(s!.width).toBeLessThan(r!.width / 2);
    expect(Math.abs(s!.x + s!.width - (r!.x + r!.width))).toBeLessThanOrEqual(1);
  });

  test('the detail pane beside the list shows values and keeps a right margin', async ({ page }, info) => {
    test.skip(width(info) < 1024, 'split only');
    await open(page, 'brand=paper&route=list&theme=light');
    const values = await page.$$eval('.ds-split__detail .ds-kv__value', (els) => els.map((e) => e.textContent?.trim() ?? ''));
    expect(values.length).toBeGreaterThanOrEqual(5);
    for (const v of values) expect(v.length, 'no empty value').toBeGreaterThan(0);
    const right = await page.locator('.ds-split__detail').evaluate((d) => innerWidth - d.getBoundingClientRect().right);
    expect(right, 'right margin').toBeGreaterThanOrEqual(16);
    // Another document fills the pane with its own facts
    await page.locator('.ds-split__list .ds-row', { hasText: 'Hausrat-Police' }).click();
    await expect(page.locator('.ds-split__detail .ds-hero__title')).toHaveText('Hausrat-Police');
    await expect(page.locator('.ds-split__detail').getByText('Versicherungen › Hausrat').first()).toBeVisible();
  });

  test('a status is a tinted pill, not a stamp (Paper detail)', async ({ page }) => {
    await open(page, 'brand=paper&route=detail&theme=light');
    await expect(page.locator('.ds-hero__tags .ds-status')).toHaveText('offen');
    await expect(page.locator('.ds-hero__tags .ds-status--pill')).toHaveCount(1);
    await expect(page.locator('.ds-hero__tags .ds-stamp')).toHaveCount(0);
  });

  test('pages from the More sheet mark More as the active tab', async ({ page }, info) => {
    test.skip(!narrow(info), 'the tab bar shows below the desktop breakpoint');
    for (const route of ['states', 'sheets']) {
      await open(page, `brand=paper&route=${route}&theme=light`);
      await expect(page.locator('.ds-tab--more')).toHaveAttribute('aria-current', 'page');
      await expect(page.locator('.ds-tab[aria-current="page"]')).toHaveCount(1);
    }
    await open(page, 'brand=paper&route=home&theme=light');
    await expect(page.locator('.ds-tab--more')).not.toHaveAttribute('aria-current', 'page');
  });

  test('sidebar: no group is called like a destination (Paper "Ablage")', async ({ page }, info) => {
    test.skip(narrow(info), 'sidebar only');
    await open(page, 'brand=paper&route=home&theme=light');
    const r = await page.evaluate(() => ({
      heads: [...document.querySelectorAll('.ds-sidebar__head')].map((h) => h.textContent?.trim() ?? ''),
      items: [...document.querySelectorAll('.ds-sidebar__item')].map((i) => i.textContent?.trim() ?? ''),
    }));
    for (const h of r.heads) expect(r.items.some((i) => i.startsWith(h)), `group "${h}" named like an entry`).toBe(false);
  });

  test('Finance on a phone: the view segment shows every label in full', async ({ page }, info) => {
    test.skip(!narrow(info), 'phone and tablet');
    // Down to 320: the options share the width by content (round-2 Segment)
    await open(page, 'brand=finance&route=home&theme=light');
    const labels = await page.$$eval('.ds-content .ds-segment:not(.ds-segment--inline) .ds-segment__label', (ls) => ls.map((l) => ({ t: l.textContent, cut: l.scrollWidth > l.clientWidth + 1 })));
    expect(labels.length).toBeGreaterThan(0);
    expect(labels.filter((l) => l.cut).map((l) => l.t)).toEqual([]);
  });
});

test.describe('wide screens', () => {
  test('the overview has content for more columns (Paper start: four blocks in the columns)', async ({ page }) => {
    await open(page, 'brand=paper&route=home&theme=light');
    expect(await page.locator('.ds-layout__main .ds-cols > section').count()).toBeGreaterThanOrEqual(4);
    await open(page, 'brand=finance&route=home&theme=light');
    expect(await page.locator('.ds-layout__main .ds-cols > .ds-stacks__item > section').count()).toBeGreaterThanOrEqual(3);
  });

  test('from 1920: the overviews, states and sheets put their lists in columns (no list over 1220)', async ({ page }, info) => {
    test.skip(width(info) < 1920, 'wide screens');
    for (const brand of ['paper', 'finance', 'omni', 'acme']) for (const route of ['home', 'sheets', 'states']) {
      await open(page, `brand=${brand}&route=${route}&theme=light`);
      const wide = await page.$$eval('.ds-content :is(.ds-group, .ds-table-wrap)', (es) => es.filter((e) => e.checkVisibility()).map((e) => Math.round(e.getBoundingClientRect().width)).filter((w) => w > 1220));
      expect(wide, `${brand} ${route}`).toEqual([]);
    }
  });
});
