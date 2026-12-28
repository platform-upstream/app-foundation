// Benchmark (perf report 15): the lab with 1000 rows at 4x CPU in Chromium, against a budget, and
// the scroll memory of pwa-shell (Back restores the list's position, +-4 px) on every device.
// The budgets hold today's numbers with room for a busy machine (rc.7, median of 3 at 4x, timed
// from the touch: tab 160-185 ms with one long task, sheet 75-90 ms with one, no full style
// recalculation thanks to `Group long`), so a regression in tokens, :has() or the long group
// shows; they are not the app budget (100 ms, no long task), which 1000 rows do not meet. The
// sheet is cheap because the list is one stable element (App.tsx `benchList`): the sheet's open
// state at the app's root re-renders the shell, not the rows; what remains is showModal making
// 17 000 elements inert (about 50 ms at 4x).
import { expect, test, type Page } from '@playwright/test';
import { perfAudit } from './foundation/perf-audit.ts';

declare const process: { env: Record<string, string | undefined> }; // Node, without @types/node

const LIST = '?brand=paper&route=list&bench=1000';
const main = (page: Page) => page.locator('.app-shell-main');

// The perf audit sets its own phone viewport; one Chromium project is enough.
test.beforeEach(({}, info) => {
  if (info.title.startsWith('perf') || info.titlePath.some((t) => t.startsWith('perf '))) test.skip(info.project.name !== 'desktop-chromium-1440', 'measured once, in Chromium');
});

// Times need a quiet machine: the benchmark runs alone (pnpm test:perf, one worker), not in the
// parallel matrix.
if (process.env.LAB_PERF) perfAudit({
  steps: [
    {
      // A tab onto a page with 1000 rows: the long group keeps rows outside the screen cheap
      name: 'tab onto 1000 rows',
      path: '?brand=paper&route=home&bench=1000',
      act: (page) => page.locator('.ds-tabbar .ds-tab').nth(1).click(),
      ready: () => document.querySelectorAll('.app-shell-main .ds-row').length >= 1000,
      budget: { firstPaint: 260, longTasks: 2, fullRecalcs: 1, nodes: 18000 },
    },
    {
      // The More sheet over the long list: showModal makes the page inert
      name: 'sheet over 1000 rows',
      path: LIST,
      act: (page) => page.locator('.ds-tab--more').click(),
      ready: () => !!document.querySelector('dialog[open]'),
      budget: { firstPaint: 150, longTasks: 1, fullRecalcs: 1, nodes: 18000 },
    },
    {
      // A detail with its action bar back to a tab page: the footer leaves, the large title comes
      // (F150: one full style recalculation, not three; the shell heights are written before the
      // frame's style, the title is fitted in the frame's own layout)
      name: 'detail back to home',
      path: '?brand=paper&route=detail',
      act: (page) => page.locator('.ds-tabbar .ds-tab').first().click(),
      ready: () => !document.querySelector('.app-shell-footer') && !!document.querySelector('.ds-largetitle'),
      budget: { firstPaint: 150, longTasks: 1, fullRecalcs: 1 },
    },
  ],
  runs: 3,
});

test('Back restores the scroll position of the list (+-4 px)', async ({ page }) => {
  await page.goto(LIST);
  await expect(page.locator('.ds-row').nth(999)).toBeAttached();
  await main(page).evaluate((el) => { el.scrollTop = 3000; });
  await page.waitForTimeout(100);
  const before = await main(page).evaluate((el) => el.scrollTop);
  expect(before).toBeGreaterThan(2000);
  // Written with the next frame, which a busy machine draws late
  await expect.poll(() => page.evaluate(() => Object.values(JSON.parse(sessionStorage.getItem('ds-scroll') ?? '{}')))).toContain(Math.round(before));
  // Into a detail (a pushed entry) and back
  await page.evaluate(() => {
    const row = [...document.querySelectorAll<HTMLElement>('.app-shell-main .ds-row')].find((r) => { const b = r.getBoundingClientRect(); return b.top > 150 && b.bottom < innerHeight - 150; });
    row?.querySelector<HTMLElement>('button, a')?.click() ?? row?.click();
  });
  await expect(page).toHaveURL(/route=detail/);
  await page.goBack();
  await expect(page).toHaveURL(/route=list/);
  await expect.poll(() => main(page).evaluate((el) => el.scrollTop), { timeout: 3000 }).toBeGreaterThan(before - 5);
  expect(Math.abs(await main(page).evaluate((el) => el.scrollTop) - before)).toBeLessThanOrEqual(4);
});
