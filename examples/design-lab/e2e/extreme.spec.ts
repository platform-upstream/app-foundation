// Values real people have and demo data never shows (long words without a break, one letter, emoji,
// zero, over 100 %), and things that are closed while they still open.
import { expect, test, type Page } from '@playwright/test';
import { auditPage, settle } from './foundation/phone-audit.ts';
import { designAudit } from './foundation/design-audit.ts';

const LONG = 'Rechtsschutzversicherungsgesellschaftsangelegenheiten';

async function open(page: Page, query: string) {
  await page.goto(`./?${query}`);
  await page.waitForSelector('.app-shell-main');
}

for (const [brand, theme] of [['finance', 'light'], ['omni', 'dark']] as const) {
  test(`extreme values: nothing leaves its box or gets lost (${brand}, ${theme})`, async ({ page }, info) => {
    test.skip(!['iphone-402', 'iphone-320', 'ipad-820-portrait', 'desktop-chromium-1440'].includes(info.project.name), 'four widths tell');
    await open(page, `brand=${brand}&theme=${theme}&probe=extreme`);
    await settle(page);
    const seen = await page.evaluate(() => {
      const out: string[] = [];
      const content = document.querySelector<HTMLElement>('.ds-content')!;
      const edge = content.getBoundingClientRect();
      const name = (el: Element) => `${el.className || `${el.parentElement?.className || el.parentElement?.tagName} > ${el.tagName}`} "${(el.textContent ?? '').slice(0, 24)}"`;
      const main = document.querySelector('.app-shell-main')!;
      if (main.scrollWidth > main.clientWidth + 1) out.push(`the page scrolls sideways: ${main.scrollWidth} > ${main.clientWidth}`);
      // Every line of text ends inside the content, unless something on the way cuts or scrolls it
      const walk = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) {
        const el = walk.currentNode.parentElement!;
        if (!walk.currentNode.textContent?.trim() || el.closest('.ds-sr')) continue;
        const range = document.createRange();
        range.selectNodeContents(walk.currentNode);
        const box = range.getBoundingClientRect();
        let cut = false;
        for (let up: Element | null = el; up && up !== content; up = up.parentElement) if (getComputedStyle(up).overflowX !== 'visible') cut = true;
        if (!cut && (box.right > edge.right + 1 || box.left < edge.left - 1)) out.push(`text outside: ${name(el)} ${Math.round(box.right - edge.right)}px`);
      }
      // A button keeps its words, a round mark stays round
      for (const el of content.querySelectorAll<HTMLElement>('.ds-btn, .ds-status')) if (el.scrollWidth > el.clientWidth + 1) out.push(`words cut: ${name(el)}`);
      for (const el of content.querySelectorAll<HTMLElement>('.ds-initials, .ds-ichip, .ds-switch')) {
        const box = el.getBoundingClientRect();
        if (!el.matches('.ds-switch') && Math.abs(box.width - box.height) > 1) out.push(`squeezed: ${name(el)} ${Math.round(box.width)}x${Math.round(box.height)}`);
      }
      const text = content.innerText;
      for (const bad of ['\uFFFD', 'NaN', 'undefined', 'Infinity', 'null']) if (text.includes(bad)) out.push(`shows ${bad}`);
      for (const el of content.querySelectorAll<HTMLElement>('.ds-progress')) {
        const track = el.getBoundingClientRect();
        for (const part of el.querySelectorAll('*')) if (part.getBoundingClientRect().right > track.right + 1) out.push(`progress past its track: ${name(part)}`);
      }
      return [...new Set(out)];
    });
    const audit = await auditPage(page, designAudit({ axe: false, skip: ['layout-shift', ...(info.project.use.hasTouch ? [] : ['tap-target'])] }));
    // Two last resorts are right here: a figure of ten digits in a third of 320 px breaks after its
    // thousands, and a title of one word longer than the page breaks inside it
    const found = audit.filter((f) => !(f.check === 'number-split' && f.selector?.includes('ds-stat__num')) && !(f.check === 'ds-label-break' && f.detail.includes(LONG)));
    expect([...seen, ...found.map((f) => `${f.check}: ${f.selector ?? ''} ${f.detail}`)]).toEqual([]);
  });
}

/** The opacity a layer has early on its way in, and right after it was told to go. */
async function turned(page: Page, selector: string, close: string) {
  return page.evaluate(async ({ selector, close }) => {
    const frame = () => new Promise(requestAnimationFrame);
    let el: HTMLElement | null = null;
    for (let i = 0; i < 60 && !(el = document.querySelector(selector)); i++) await frame();
    if (!el) throw new Error(`no ${selector}`);
    const running = () => el!.getAnimations().filter((a) => a.playState !== 'finished');
    for (let i = 0; i < 30 && !running().length; i++) await frame();
    const entering = running();
    if (!entering.length) throw new Error('nothing moves on the way in');
    for (const a of entering) { a.pause(); a.currentTime = Number(a.effect!.getComputedTiming().duration) * 0.15; }
    const before = Number(getComputedStyle(el).opacity);
    // The way back is as short as the way in was (some 60 ms), less than a busy machine's frame: it is
    // caught when the state is set, not in the next frame
    const leaving = await new Promise<Animation[]>((resolve, reject) => {
      const watch = new MutationObserver(() => {
        if (!el!.matches('[data-exiting], [data-leaving]')) return;
        watch.disconnect();
        const back = running().filter((a) => !entering.includes(a));
        if (back.length) resolve(back);
        else reject(new Error(`nothing moves on the way out, connected: ${el!.isConnected}`));
      });
      watch.observe(el!, { attributes: true });
      setTimeout(() => reject(new Error('never told to go')), 5000);
      if (close === 'toast') (window as unknown as { away: () => void }).away();
      else (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    });
    for (const a of leaving) { a.pause(); a.currentTime = 0; }
    const after = Number(getComputedStyle(el).opacity);
    for (const a of leaving) a.finish();
    return { before, after };
  }, { selector, close });
}

test('a toast taken away while it comes in turns round where it is', async ({ page }) => {
  await open(page, 'brand=finance&probe=interrupt');
  await page.getByRole('button', { name: 'Melden' }).click();
  const { before, after } = await turned(page, '.ds-toast', 'toast');
  expect(before).toBeGreaterThan(0.05);
  expect(before).toBeLessThan(0.95);
  expect(Math.abs(after - before), `${before} to ${after}`).toBeLessThan(0.08);
  await expect(page.locator('.ds-toast'), 'gone at the end').toHaveCount(0);
});

test('a calendar closed while it opens turns round where it is', async ({ page }, info) => {
  test.skip(!/^(desktop|ipad)/.test(info.project.name), 'a phone opens a sheet');
  await open(page, 'brand=finance&probe=interrupt');
  await page.locator('.ds-content button').last().click();
  const { before, after } = await turned(page, '.ds-calpop', 'escape');
  expect(before).toBeGreaterThan(0.05);
  expect(Math.abs(after - before), `${before} to ${after}`).toBeLessThan(0.08);
  await expect(page.locator('.ds-calpop')).toHaveCount(0);
});
