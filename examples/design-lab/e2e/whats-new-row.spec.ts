// The whats-new module's row at the top of the More sheet (WhatsNewRow, lab ?wn=new|seen):
// - while something is new its dot sits at the icon's top end corner, as on a More tile, drawn by
//   the same badge rules (accent dot), and stays inside the row's content box (never in its
//   padding or outside the row) at 375 and 1440;
// - the title is bold while new; with nothing new no dot and a regular title;
// WhatsNewPage (lab ?wn=page), light and dark:
// - a week of fixes only says "Kleine Korrekturen" once (its title) and lists the fixes, no
//   disclosure; beside features the fixes fold under a neutral chip (never red);
// - the page takes the shell's content width and centring (PageLayout), not a narrow left column.
import { expect, test, type Page, type TestInfo } from '@playwright/test';

const widths = (info: TestInfo) => ['iphone-375', 'desktop-chromium-1440'].includes(info.project.name);

async function openMore(page: Page, wn: 'new' | 'seen') {
  await page.goto(`./?brand=paper&route=home&theme=light&wn=${wn}&sheet=more`);
  await page.waitForSelector('dialog.ds-sheet[open] .ds-tiles');
  await page.evaluate(() => Promise.all(document.getAnimations()
    .filter((a) => a.effect?.getTiming().iterations !== Infinity)
    .map((a) => a.finished.catch(() => undefined))));
  return page.locator('dialog.ds-sheet[open] .wn-row');
}

test.describe('WhatsNewRow', () => {
  test('the dot sits at the icon, inside the row\'s content box', async ({ page }, info) => {
    test.skip(!widths(info), '375 and 1440');
    const row = await openMore(page, 'new');
    await expect(row).toHaveCount(1);
    await expect(row.locator('.ds-dot')).toHaveCount(0);
    const dot = row.locator('.ds-row__lead .nav-badge');
    await expect(dot).toHaveAttribute('data-dot', '');
    await expect(dot).toHaveAttribute('data-tone', 'accent');
    await expect(dot).toHaveAttribute('aria-label', /.+/);
    const m = await row.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      const box = { left: r.left + parseFloat(cs.paddingLeft), right: r.right - parseFloat(cs.paddingRight), top: r.top + parseFloat(cs.paddingTop), bottom: r.bottom - parseFloat(cs.paddingBottom) };
      const d = el.querySelector('.ds-row__lead .nav-badge')!.getBoundingClientRect();
      const chip = el.querySelector('.ds-row__lead .ds-ichip, .ds-row__lead > span > *')!.getBoundingClientRect();
      const probe = document.createElement('span');
      probe.style.background = 'var(--ds-badge-dot)';
      el.append(probe);
      const want = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return {
        box, dot: { left: d.left, right: d.right, top: d.top, bottom: d.bottom, w: d.width },
        chip: { right: chip.right, top: chip.top },
        bg: getComputedStyle(el.querySelector('.ds-row__lead .nav-badge')!).backgroundColor, want,
        weight: Number(getComputedStyle(el.querySelector('.ds-row__title')!).fontWeight),
      };
    });
    expect(m.dot.w).toBeGreaterThan(4);
    expect(m.dot.left, 'inside on the left').toBeGreaterThanOrEqual(m.box.left - 0.5);
    expect(m.dot.right, 'inside on the right').toBeLessThanOrEqual(m.box.right + 0.5);
    expect(m.dot.top, 'inside at the top').toBeGreaterThanOrEqual(m.box.top - 0.5);
    expect(m.dot.bottom, 'inside at the bottom').toBeLessThanOrEqual(m.box.bottom + 0.5);
    // At the icon's top end corner, as on a More tile
    expect(Math.abs(m.dot.top - m.chip.top)).toBeLessThanOrEqual(8);
    expect(Math.abs(m.dot.right - m.chip.right)).toBeLessThanOrEqual(8);
    expect(m.bg, 'the accent dot of the badges').toBe(m.want);
    expect(m.weight, 'bold while new').toBeGreaterThanOrEqual(600);
  });

  test('nothing new: no dot, a regular title', async ({ page }, info) => {
    test.skip(!widths(info), '375 and 1440');
    const row = await openMore(page, 'seen');
    await expect(row).toHaveCount(0);
    const plain = page.locator('dialog.ds-sheet[open] .ds-sheet__top .ds-row').first();
    await expect(plain).toContainText('Neuigkeiten');
    await expect(plain.locator('.nav-badge, .ds-dot')).toHaveCount(0);
  });
});

test.describe('WhatsNewPage', () => {
  for (const theme of ['light', 'dark'] as const) {
    test(`fixes once, a neutral chip, the shell's width (${theme})`, async ({ page }, info) => {
      test.skip(!widths(info), '375 and 1440');
      await page.goto(`./?brand=paper&route=home&theme=${theme}&wn=page`);
      await page.waitForSelector('.wn-page .wn-entry');
      const entries = page.locator('.wn-entry');
      await expect(entries).toHaveCount(3);
      // The week of fixes only: the title once, the list right under it
      const fixesOnly = entries.nth(2);
      await expect(fixesOnly.locator('h2')).toHaveText('Kleine Korrekturen');
      await expect(fixesOnly.locator('.ds-disclosure')).toHaveCount(0);
      await expect(fixesOnly.locator('.wn-fixes li')).toHaveCount(2);
      expect((await fixesOnly.innerText()).match(/Kleine Korrekturen/gi)?.length, 'said once').toBe(1);
      // Beside features: folded under a neutral chip
      const mixed = entries.nth(1);
      await expect(mixed.locator('.ds-disclosure')).toHaveCount(1);
      const chip = mixed.locator('.ds-disclosure__lead > .ds-ichip');
      await expect(chip).toHaveAttribute('data-color', 'neutral');
      const colours = await chip.evaluate((el) => {
        const probe = (v: string) => { const p = document.createElement('span'); p.style.background = `var(${v})`; el.parentElement!.append(p); const c = getComputedStyle(p).backgroundColor; p.remove(); return c; };
        return { bg: getComputedStyle(el).backgroundColor, fill: probe('--ds-color-bg-fill'), negative: probe('--ds-color-negative'), accent: probe('--ds-color-accent') };
      });
      expect(colours.bg).toBe(colours.fill);
      expect(colours.bg).not.toBe(colours.negative);
      expect(colours.bg).not.toBe(colours.accent);
      // The page's width is the content's (PageLayout), centred with it
      const box = await page.locator('.wn-page').evaluate((el) => {
        const c = el.closest('.ds-content')!;
        const cs = getComputedStyle(c);
        const r = c.getBoundingClientRect();
        const w = el.getBoundingClientRect();
        return { left: w.left - (r.left + parseFloat(cs.paddingLeft)), right: (r.right - parseFloat(cs.paddingRight)) - w.right, layout: !!el.closest('.ds-layout__main') };
      });
      expect(box.layout, 'inside PageLayout').toBe(true);
      expect(Math.abs(box.left)).toBeLessThanOrEqual(1);
      expect(Math.abs(box.right), 'no narrow left column').toBeLessThanOrEqual(1);
    });
  }
});
