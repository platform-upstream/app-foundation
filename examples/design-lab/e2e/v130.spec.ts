// The fix of v1.30.0 (fundament register F183): the trend pill's air after Finanzguru's.
import { expect, test } from '@playwright/test';

test('the trend pill: corners of 10 px like a panel, never an ellipse (F184); 8 px before the arrow, 6 px to the figure, 10 px after it, medium weight, at least 26 px tall (F183)', async ({ page }, info) => {
  test.skip(!['desktop-chromium-1440', 'iphone-402'].includes(info.project.name), 'the pill does not depend on the device');
  await page.goto('./?brand=finance&route=home');
  await page.waitForSelector('.app-shell-main');
  const pill = await page.evaluate(() => {
    const el = document.createElement('span');
    el.className = 'ds-trend';
    el.dataset.tone = 'up';
    el.innerHTML = '<span class="ds-trend__arrow"></span><span>4.68 %</span>';
    (document.querySelector('.ds-content') ?? document.body).append(el);
    const s = getComputedStyle(el);
    const out = { radius: s.borderTopLeftRadius, start: s.paddingLeft, end: s.paddingRight, gap: s.columnGap, weight: s.fontWeight, height: el.getBoundingClientRect().height };
    el.remove();
    return out;
  });
  expect(pill).toMatchObject({ radius: '10px', start: '8px', end: '10px', gap: '6px', weight: '500' });
  expect(pill.height).toBeGreaterThanOrEqual(26);
});
