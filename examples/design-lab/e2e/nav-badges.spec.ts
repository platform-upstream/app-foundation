// Badges at nav icons and the More sheet's tile labels:
// - a badge's tone (ShellBadge): a dot is accent by default (the brand's mark colour, 3:1 on the
//   bar and the sheet in every brand, light and dark), `tone: 'danger'` makes it red, a count stays
//   red unless it asks for accent;
// - a tile label never breaks inside a word ("Einstellunge-n") at 320, 375 and 390, also at text
//   +2: the grid makes its labels small, then drops a column.
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { designRules } from './foundation/design-audit.ts';

const BRANDS = ['paper', 'finance', 'omni', 'acme'] as const;
const PHONES = [320, 375, 390];
const phoneProject = (info: TestInfo) => ['iphone-375', 'desktop-chromium-1440'].includes(info.project.name);

async function open(page: Page, query: string) {
  await page.goto(`./?${query}`);
  await page.waitForSelector('.app-shell-main');
  await page.waitForTimeout(150);
}

/** Colours of the badges in `scope`, the token colours they should have, the ground under them,
 *  each as canvas RGB, and the contrast of each dot against the ground. */
function readBadges(args: { scope: string; ground: string }) {
  const root = document.querySelector<HTMLElement>(args.scope)!;
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  const rgb = (css: string) => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000';
    ctx.fillStyle = css;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return [r, g, b];
  };
  const lum = ([r, g, b]: number[]) => {
    const c = (v: number) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b);
  };
  const contrast = (a: number[], b: number[]) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  // The tokens, resolved where the badges are (light or dark)
  const probe = (prop: string) => {
    const el = document.createElement('span');
    el.style.background = `var(${prop})`;
    root.append(el);
    const v = getComputedStyle(el).backgroundColor;
    el.remove();
    return rgb(v);
  };
  const want = { dot: probe('--ds-badge-dot'), danger: probe('--ds-badge-bg'), accent: probe('--ds-badge-accent-bg'), ground: probe(args.ground) };
  const badges = [...root.querySelectorAll<HTMLElement>('.nav-badge')].map((b) => ({
    label: b.getAttribute('aria-label'), dot: b.hasAttribute('data-dot'), tone: b.getAttribute('data-tone'), bg: rgb(getComputedStyle(b).backgroundColor),
  }));
  return { want, badges, contrast: badges.filter((b) => b.dot).map((b) => ({ label: b.label, ratio: Math.round(contrast(b.bg, want.ground) * 100) / 100 })) };
}

test.describe('nav badges: tone', () => {
  for (const theme of ['light', 'dark'] as const) {
    test(`a dot is accent by default, danger on request, counts stay red; dots 3:1 on bar and sheet (${theme})`, async ({ page }, info) => {
      test.skip(!phoneProject(info), 'colours do not depend on the device');
      await page.setViewportSize({ width: 390, height: 844 });
      const report: string[] = [];
      for (const brand of BRANDS) for (const bar of ['docked', 'capsule'] as const) {
        await open(page, `brand=${brand}&route=home&theme=${theme}&bar=${bar}`);
        const tabs = await page.evaluate(readBadges, { scope: '.ds-dock', ground: bar === 'docked' ? '--ds-tabbar-docked-bg' : '--ds-glass-tint' });
        const kit = tabs.badges.find((b) => b.label === 'Neue Bausteine')!;
        expect(kit, `${brand}: the Kit tab's dot`).toBeTruthy();
        expect(kit.tone, brand).toBe('accent');
        expect(kit.bg, `${brand} ${bar}: a dot without tone is the accent dot`).toEqual(tabs.want.dot);
        for (const count of tabs.badges.filter((b) => !b.dot)) {
          expect(count.tone, `${brand}: ${count.label}`).toBe('danger');
          expect(count.bg, `${brand}: a count stays red`).toEqual(tabs.want.danger);
        }
        for (const c of tabs.contrast) {
          report.push(`${brand} ${theme} ${bar} bar: ${c.ratio}`);
          expect(c.ratio, `${brand} ${theme} ${bar}: ${c.label} against the bar`).toBeGreaterThanOrEqual(3);
        }
      }
      for (const brand of BRANDS) {
        await open(page, `brand=${brand}&route=home&theme=${theme}&sheet=more`);
        await page.waitForSelector('.ds-tiles');
        const sheet = await page.evaluate(readBadges, { scope: 'dialog.ds-sheet', ground: '--ds-glass-sheet' });
        const accent = sheet.badges.find((b) => b.label === 'Neuer Absender')!;
        const danger = sheet.badges.find((b) => b.label === 'Frist überschritten')!;
        expect(accent.tone).toBe('accent');
        expect(accent.bg, `${brand}: a tile's dot without tone is the accent dot`).toEqual(sheet.want.dot);
        expect(danger.tone).toBe('danger');
        expect(danger.bg, `${brand}: tone danger is red`).toEqual(sheet.want.danger);
        expect(danger.bg, `${brand}: danger and accent differ`).not.toEqual(sheet.want.dot);
        const dot = sheet.contrast.find((c) => c.label === 'Neuer Absender')!;
        report.push(`${brand} ${theme} sheet: ${dot.ratio}`);
        expect(dot.ratio, `${brand} ${theme}: the accent dot against the sheet`).toBeGreaterThanOrEqual(3);
      }
      info.annotations.push({ type: 'contrast', description: report.join('; ') });
    });
  }
});

test.describe('More sheet: tile labels', () => {
  for (const large of [false, true]) {
    test(`never break inside a word at 320, 375 and 390${large ? ' (text +2)' : ''}`, async ({ page }, info) => {
      test.skip(!phoneProject(info), 'the widths are set here');
      for (const w of PHONES) {
        await page.setViewportSize({ width: w, height: 844 });
        for (const brand of BRANDS) {
          await open(page, `brand=${brand}&route=home&theme=light&sheet=more&tiles=long${large ? '&text=large' : ''}`);
          await page.waitForSelector('.ds-tile__label');
          await page.evaluate(() => document.fonts.ready);
          await page.waitForTimeout(100);
          const r = await page.evaluate(() => {
            const list = document.querySelector('.ds-tiles')!;
            const labels = [...list.querySelectorAll<HTMLElement>('.ds-tile__label')];
            const words = labels.flatMap((label) => {
              const text = label.firstChild as Text;
              const room = label.parentElement!.clientWidth;
              const range = document.createRange();
              return [...(text.textContent ?? '').matchAll(/\S+/g)].map((m) => {
                range.setStart(text, m.index!);
                range.setEnd(text, m.index! + m[0].length);
                const rects = [...range.getClientRects()].filter((q) => q.width > 0.5);
                const tile = label.parentElement!.getBoundingClientRect();
                const box = range.getBoundingClientRect();
                return { word: m[0], lines: new Set(rects.map((q) => Math.round(q.top))).size, inside: box.left >= tile.left - 0.5 && box.right <= tile.right + 0.5, width: Math.round(box.width), room };
              });
            });
            const cs = getComputedStyle(labels[0]);
            return { words, hyphens: cs.hyphens, wrap: cs.overflowWrap, wordBreak: cs.wordBreak, columns: getComputedStyle(list).gridTemplateColumns.split(' ').length, size: parseFloat(cs.fontSize) };
          });
          const where = `${brand} at ${w}${large ? ' text +2' : ''}`;
          expect(r.hyphens, where).toBe('manual');
          expect(r.wrap, where).toBe('normal');
          expect(r.wordBreak, where).toBe('normal');
          expect(r.size, `${where}: labels at 12 or more`).toBeGreaterThanOrEqual(12);
          expect(r.columns, `${where}: at least two columns`).toBeGreaterThanOrEqual(2);
          for (const word of ['Einstellungen', 'Benachrichtigungen', 'Haushaltsbuch']) expect(r.words.some((x) => x.word === word), `${where}: ${word} shown`).toBe(true);
          for (const x of r.words) {
            expect(x.lines, `${where}: "${x.word}" on one line`).toBe(1);
            expect(x.inside, `${where}: "${x.word}" (${x.width}) inside its tile (${x.room})`).toBe(true);
          }
          // The audit's own rule agrees (a word torn without hyphenation)
          const found = await designRules().find((rule) => rule.name === 'ds-label-break')!.run(page);
          expect(found, where).toEqual([]);
        }
      }
    });
  }

  test('the checks see the old torn word (14 px, four columns, break-word)', async ({ page }, info) => {
    test.skip(!phoneProject(info), 'the widths are set here');
    await page.setViewportSize({ width: 375, height: 844 });
    await open(page, 'brand=finance&route=home&theme=light&sheet=more&tiles=long');
    await page.waitForSelector('.ds-tile__label');
    await page.addStyleTag({ content: '.ds-tiles { grid-template-columns: repeat(4, minmax(0, 1fr)) !important; } .ds-tiles .ds-tile__label { font-size: 14px !important; overflow-wrap: break-word !important; }' });
    const torn = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ds-tile__label')].filter((label) => {
      const range = document.createRange();
      range.selectNodeContents(label.firstChild!);
      return label.textContent!.split(/\s+/).length === 1 && new Set([...range.getClientRects()].filter((q) => q.width > 0.5).map((q) => Math.round(q.top))).size > 1;
    }).map((l) => l.textContent));
    expect(torn).toContain('Benachrichtigungen');
    const found = await designRules().find((rule) => rule.name === 'ds-label-break')!.run(page);
    expect(found.map((f) => f.text)).toContain('Benachrichtigungen');
  });

  test('the lab\'s usual set keeps four columns at 390 (only a word too wide changes the grid)', async ({ page }, info) => {
    test.skip(!phoneProject(info), 'the widths are set here');
    await page.setViewportSize({ width: 390, height: 844 });
    for (const brand of BRANDS) {
      await open(page, `brand=${brand}&route=home&theme=light&sheet=more`);
      await page.waitForSelector('.ds-tile__label');
      const columns = await page.evaluate(() => getComputedStyle(document.querySelector('.ds-tiles')!).gridTemplateColumns.split(' ').length);
      expect(columns, brand).toBe(4);
    }
  });
});
