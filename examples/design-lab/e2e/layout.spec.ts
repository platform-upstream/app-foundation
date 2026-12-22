// Layout rules of the design language over the device matrix (one test per visible rule): one right
// edge per page, lead and text edges, separators, the inset hover, control heights (buttons
// included), section heads, one button kind per level, the top bar and detail head, own icons per
// destination, row weights and tracking, box over page, the layer order of the build and a
// preflight, the kit's dark preview, the docked tab bar, the desktop column, split view, tables,
// figures, the upright tablet, 320, the toast's fade.
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { auditPage } from './foundation/phone-audit.ts';
import { designAudit } from './foundation/design-audit.ts';

type Shot = Awaited<ReturnType<Page['screenshot']>>;

const BRANDS = ['paper', 'finance', 'omni', 'acme'] as const;
const width = (info: TestInfo) => info.project.use.viewport?.width ?? 0;
const touch = (info: TestInfo) => Boolean(info.project.use.hasTouch);
const narrow = (info: TestInfo) => width(info) < 900;

async function open(page: Page, query: string) {
  await page.goto(`./?${query}`);
  await page.waitForSelector('.app-shell-main');
  await page.waitForTimeout(150);
}

/** Right edges (rounded) of the given selectors' visible boxes. */
const rights = (page: Page, sel: string) => page.$$eval(sel, (els) => els.filter((e) => (e as HTMLElement).offsetParent !== null).map((e) => Math.round(e.getBoundingClientRect().right)));

test.describe('one right edge', () => {
  for (const brand of BRANDS) {
    test(`${brand}: amounts, end buttons, chevrons and head actions end on one edge per column`, async ({ page }) => {
      await open(page, `brand=${brand}&route=home&theme=light`);
      const groups = await page.$$eval('.ds-group', (gs) => gs.filter((g) => g.checkVisibility()).map((g) => {
        const r = g.getBoundingClientRect();
        // A chevron sits 4 px out on purpose: its glyph has 4 px of air inside the box (optical edge)
        const ends = [...g.querySelectorAll(':scope > li > .ds-row > .ds-row__end, :scope > li > .ds-row > .ds-row__chev, :scope > li > .ds-row__action > :last-child')].map((e) => e.getBoundingClientRect().right - (e.classList.contains('ds-row__chev') ? parseFloat(getComputedStyle(e).marginRight) * -1 : 0));
        // the section head right above this group (its sum or action)
        let head = g.previousElementSibling;
        while (head && !head.classList.contains('ds-section')) head = head.previousElementSibling;
        const headEnd = head?.querySelector('.ds-section__end');
        return { right: r.right, ends, head: headEnd ? headEnd.getBoundingClientRect().right : null, pad: parseFloat(getComputedStyle(g).getPropertyValue('--ds-row-pad')) || 16 };
      }));
      for (const g of groups) {
        for (const e of g.ends) expect(Math.abs(g.right - g.pad - e), 'row end on the amount edge').toBeLessThanOrEqual(1.5);
        if (g.head != null) expect(Math.abs(g.right - g.pad - g.head), 'section head end on the amount edge').toBeLessThanOrEqual(1.5);
      }
    });
  }

  test('one button kind per level: head actions, end buttons, action lines', async ({ page }) => {
    await open(page, 'brand=paper&route=home&theme=light');
    const kinds = await page.evaluate(() => {
      const cls = (e: Element) => [...e.classList].filter((c) => c.startsWith('ds-btn') || c.startsWith('ds-textaction')).sort().join(' ');
      return {
        head: [...document.querySelectorAll('.ds-section__end > :is(.ds-btn, .ds-textaction)')].map(cls),
        end: [...document.querySelectorAll('.ds-row__action > *')].map(cls),
        lines: [...document.querySelectorAll('.ds-row-actions, .ds-suggest .ds-actions--row, .ds-suggest > :last-child')].map((l) => [...l.children].map((c) => (c.classList.contains('ds-btn') ? 'pill' : c.classList.contains('ds-textaction') ? 'text' : 'other'))),
      };
    });
    expect(new Set(kinds.end).size, `end buttons: ${kinds.end}`).toBeLessThanOrEqual(1);
    expect(kinds.end.length).toBeGreaterThan(0);
    for (const k of kinds.head) expect(k).toMatch(/ds-btn--(secondary|quiet)|ds-textaction/);
    for (const line of kinds.lines.filter((l) => l.length > 1)) expect(new Set(line.filter((k) => k !== 'other')).size, `one kind per action line: ${line}`).toBeLessThanOrEqual(1);
    // the same height for every end button
    const heights = await page.$$eval('.ds-row__action > .ds-btn', (bs) => bs.map((b) => Math.round(b.getBoundingClientRect().height)));
    expect(new Set(heights).size).toBe(1);
  });
});

test.describe('rows', () => {
  test('lead at the lead inset, one text edge per group, separators from the text edge', async ({ page }) => {
    await open(page, 'brand=paper&route=home&theme=light');
    const groups = await page.$$eval('.ds-group', (gs) => gs.filter((g) => g.checkVisibility()).map((g) => {
      const gl = g.getBoundingClientRect().left;
      const inset = parseFloat(getComputedStyle(g).getPropertyValue('--ds-lead-inset'));
      const leads = [...g.querySelectorAll(':scope > li > .ds-row > .ds-row__lead > *')].map((l) => l.getBoundingClientRect().left - gl);
      const texts = [...g.querySelectorAll(':scope > li > .ds-row > .ds-row__body')].map((b) => Math.round(b.getBoundingClientRect().left - gl));
      const seps = [...g.querySelectorAll(':scope > li + li')].map((li) => {
        const cs = getComputedStyle(li, '::before');
        return cs.content === 'none' ? null : Math.round(li.getBoundingClientRect().left - gl + parseFloat(cs.left));
      }).filter((x) => x != null);
      return { inset, leads, texts, seps };
    }));
    for (const g of groups) {
      for (const l of g.leads) expect(Math.abs(l - g.inset), 'lead at the lead inset').toBeLessThanOrEqual(1);
      expect(Math.max(...g.texts) - Math.min(...g.texts), 'one text edge').toBeLessThanOrEqual(1);
      for (const s of g.seps) expect(Math.abs((s as number) - g.texts[0]), 'separator from the text edge').toBeLessThanOrEqual(1);
    }
  });

  test('hover: one inset surface over lead, row and actions, inside the box, weaker than pressed', async ({ page }, info) => {
    test.skip(touch(info), 'hover is for a mouse');
    await open(page, 'brand=paper&route=home&theme=light');
    const row = page.locator('.ds-group').first().locator('li').first();
    await row.locator('.ds-row').hover();
    const r = await row.evaluate((li) => {
      const cs = getComputedStyle(li, '::after');
      const b = li.getBoundingClientRect();
      const box = { left: b.left + parseFloat(cs.left), right: b.right - parseFloat(cs.right), top: b.top + parseFloat(cs.top), bottom: b.bottom - parseFloat(cs.bottom) };
      const g = li.closest('.ds-group')!.getBoundingClientRect();
      const lead = li.querySelector('.ds-row__lead > *')!.getBoundingClientRect();
      const acts = li.querySelector('.ds-row-actions')?.getBoundingClientRect();
      return { box, g, lead, acts, bg: cs.backgroundColor, radius: cs.borderTopLeftRadius };
    });
    expect(r.bg).not.toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
    expect(r.box.left).toBeGreaterThanOrEqual(r.g.left);
    expect(r.box.right).toBeLessThanOrEqual(r.g.right);
    expect(r.box.left).toBeLessThan(r.lead.left);
    expect(r.box.top).toBeLessThan(r.lead.top);
    if (r.acts) expect(r.box.bottom).toBeGreaterThanOrEqual(r.acts.bottom - 1);
    expect(parseFloat(r.radius)).toBeGreaterThan(0);
  });

  test('section heads are equally high with and without an action', async ({ page }) => {
    await open(page, 'brand=paper&route=home&theme=light');
    const hs = await page.$$eval('.ds-section--lg', (s) => s.map((h) => Math.round(h.getBoundingClientRect().height)));
    expect(hs.length).toBeGreaterThan(1);
    expect(Math.max(...hs) - Math.min(...hs)).toBeLessThanOrEqual(1);
  });
});

test.describe('controls', () => {
  test('one control height on a page: field, segment, select (and chips, search with a mouse)', async ({ page }, info) => {
    await open(page, 'brand=finance&route=form&theme=light');
    const h = await page.evaluate(() => {
      const one = (s: string) => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().height) : null; };
      return { field: one('.ds-field input:not([type=range])'), segment: one('.ds-segment'), select: one('.ds-field__select') };
    });
    expect(Math.abs(h.field! - h.segment!)).toBeLessThanOrEqual(1);
    expect(Math.abs(h.field! - h.select!)).toBeLessThanOrEqual(1);
    await open(page, 'brand=paper&route=list&theme=light');
    const l = await page.evaluate(() => ({
      search: Math.round(document.querySelector('.ds-search__field')!.getBoundingClientRect().height),
      chip: Math.round(document.querySelector('.ds-chip__pill')!.getBoundingClientRect().height),
    }));
    if (touch(info)) expect(l.search).toBeGreaterThanOrEqual(l.chip); // Nik: chips 36, search 44 on touch
    else expect(Math.abs(l.search - l.chip)).toBeLessThanOrEqual(1);
  });

  test('buttons share the page\'s control height: page head, the form\'s action row, and beside the sidebar every default button (iPad touch too); 50 only in the phone action foot', async ({ page }, info) => {
    await open(page, 'brand=paper&route=list&theme=light');
    const l = await page.evaluate(() => ({
      search: Math.round(document.querySelector('.ds-search__field')!.getBoundingClientRect().height),
      buttons: [...document.querySelectorAll('.ds-largetitle__actions .ds-btn')].map((b) => Math.round(b.getBoundingClientRect().height)),
    }));
    for (const b of l.buttons) expect(Math.abs(b - l.search), `head buttons ${l.buttons} vs search ${l.search}`).toBeLessThanOrEqual(1);
    if (!narrow(info)) expect(l.buttons.length).toBeGreaterThan(0);
    await open(page, 'brand=finance&route=form&theme=light');
    const f = await page.evaluate(() => {
      const field = Math.round(document.querySelector('.ds-field input:not([type=range])')!.getBoundingClientRect().height);
      const sel = (s: string) => [...document.querySelectorAll<HTMLElement>(s)].filter((b) => b.checkVisibility()).map((b) => Math.round(b.getBoundingClientRect().height));
      return { field, head: sel('.ds-largetitle__actions .ds-btn'), content: sel('.ds-content .ds-btn:not(.ds-btn--small, .ds-row__action > .ds-btn)'), foot: sel('.ds-actionbar .ds-btn') };
    });
    if (narrow(info)) {
      for (const b of f.foot) expect(b, 'action foot keeps the larger button').toBeGreaterThanOrEqual(f.field);
    } else {
      expect(f.content.length, 'the form\'s own action row').toBeGreaterThan(0);
      for (const b of [...f.head, ...f.content]) expect(Math.abs(b - f.field), `buttons ${f.head} ${f.content} vs field ${f.field}`).toBeLessThanOrEqual(1);
    }
  });

  test('views: a segment on a phone, text tabs beside the sidebar; the period inline at the figure', async ({ page }, info) => {
    await open(page, 'brand=finance&route=home&theme=light');
    const switcher = await page.evaluate(() => (document.querySelector('.ds-content > .ds-segment') ? 'segment' : document.querySelector('.ds-content > .ds-tabs-wrap') ? 'tabs' : 'none'));
    expect(switcher).toBe(narrow(info) ? 'segment' : 'tabs');
    const inline = await page.locator('.ds-figure__head .ds-segment--inline').boundingBox();
    const head = await page.locator('.ds-figure__head').boundingBox();
    expect(inline!.width).toBeLessThan(head!.width);
  });
});

test.describe('type', () => {
  test('row weights and tracking are tokens: Omni 600 / 500 with tracking 0 (as Omni today), the default 500 / 400 tight', async ({ page }) => {
    const read = () => page.evaluate(() => {
      const row = [...document.querySelectorAll('.ds-row')].find((r) => r.querySelector('.ds-row__subtitle') && !r.classList.contains('ds-row--unread'))!;
      return {
        title: getComputedStyle(row.querySelector('.ds-row__title')!).fontWeight,
        sub: getComputedStyle(row.querySelector('.ds-row__subtitle')!).fontWeight,
        tracking: parseFloat(getComputedStyle(document.documentElement).letterSpacing) || 0,
      };
    });
    await open(page, 'brand=omni&route=home&theme=light');
    expect(await read()).toEqual({ title: '600', sub: '500', tracking: 0 });
    await open(page, 'brand=paper&route=home&theme=light');
    const p = await read();
    expect([p.title, p.sub]).toEqual(['500', '400']);
    expect(p.tracking).toBeLessThan(0);
  });
});

test.describe('colour', () => {
  test('chart palette: the kit shows the series as hex, a brand moves slot 1 with --brand-data-1, dark gives the dark tones', async ({ page }) => {
    await open(page, 'brand=finance&route=kit&theme=light');
    const hexes = () => page.$$eval('.ds-swatch[data-hex]', (els) => els.map((e) => e.getAttribute('data-hex')));
    const light = await hexes();
    expect(light).toHaveLength(8);
    expect(light[0]).toBe('#2a80e2');
    await page.evaluate(() => document.documentElement.style.setProperty('--brand-data-1', '#883f73'));
    await expect.poll(async () => (await hexes())[0]).toBe('#883f73');
    const chip = await page.$eval('.ds-swatch[data-hex] .ds-swatch__chip', (e) => getComputedStyle(e).backgroundColor);
    expect(chip).toBe('rgb(136, 63, 115)');
    await page.evaluate(() => { document.documentElement.style.removeProperty('--brand-data-1'); document.documentElement.dataset.theme = 'dark'; });
    await expect.poll(async () => (await hexes())[0]).toBe('#2a80e2');
  });
  for (const brand of BRANDS) for (const theme of ['light', 'dark'] as const) {
    test(`${brand} ${theme}: the box is lighter than the page (ΔL* ≥ ${theme === 'light' ? 3.5 : 6})`, async ({ page }) => {
      await open(page, `brand=${brand}&route=home&theme=${theme}`);
      const gap = await page.evaluate(() => {
        const rgb = (s: string) => s.match(/[\d.]+/g)!.slice(0, 3).map(Number);
        const L = ([r, g, b]: number[]) => {
          const lin = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
          const y = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
          return y > 216 / 24389 ? 116 * Math.cbrt(y) - 16 : (24389 / 27) * y;
        };
        const probe = document.createElement('div');
        probe.style.cssText = 'position:absolute;width:1px;height:1px;background:var(--ds-color-bg-surface);color:var(--ds-color-bg-page)';
        document.body.append(probe);
        const cs = getComputedStyle(probe);
        const out = L(rgb(cs.backgroundColor)) - L(rgb(cs.color));
        probe.remove();
        return out;
      });
      expect(gap).toBeGreaterThanOrEqual(theme === 'light' ? 3.5 : 6);
    });
  }

  test('the kit shows a dark preview inside a light page (light-dark kept in the build)', async ({ page }) => {
    await open(page, 'brand=paper&route=kit&theme=light');
    const bg = await page.$eval('.ds-kit-mode[data-theme="dark"]', (e) => getComputedStyle(e).backgroundColor);
    const [r, g, b] = bg.match(/\d+/g)!.map(Number);
    expect(r + g + b).toBeLessThan(120);
  });

  test('the built CSS declares the layers in order: theme, base, foundation, design.tokens, design.brand, design.a11y, design.components', async ({ page }) => {
    await open(page, 'brand=paper&route=home&theme=light');
    const order = await page.evaluate(() => {
      const seen: string[] = [];
      const add = (n: string) => { if (!seen.includes(n)) seen.push(n); };
      const walk = (rules: CSSRuleList, prefix: string) => {
        for (const r of rules) {
          if (r instanceof CSSLayerStatementRule) r.nameList.forEach((n) => { if (prefix) add(prefix.slice(0, -1)); add(prefix + n); });
          else if (r instanceof CSSLayerBlockRule) { if (prefix) add(prefix.slice(0, -1)); add(prefix + r.name); walk(r.cssRules, `${prefix}${r.name}.`); }
          else if ('cssRules' in r && !(r instanceof CSSLayerBlockRule)) walk((r as CSSGroupingRule).cssRules, prefix);
        }
      };
      for (const sheet of document.styleSheets) walk(sheet.cssRules, '');
      return seen;
    });
    const want = ['theme', 'base', 'foundation', 'design.tokens', 'design.brand', 'design.a11y', 'design.components'];
    expect(order.filter((n) => want.includes(n))).toEqual(want);
  });

  test('a preflight in @layer base loses against the foundation (shell) as well', async ({ page }) => {
    await open(page, 'brand=paper&route=home&theme=light');
    await page.addStyleTag({ content: '@layer base { body { margin: 30px; } .app-shell { display: block; } }' });
    const r = await page.evaluate(() => ({ margin: getComputedStyle(document.body).marginTop, display: getComputedStyle(document.querySelector('.app-shell')!).display }));
    expect(r.margin).toBe('0px');
    expect(r.display).toBe('flex');
  });

  test('a preflight in @layer base loses against the components', async ({ page }) => {
    await open(page, 'brand=finance&route=form&theme=light');
    await page.addStyleTag({ content: '@layer base { button { background: rgb(255, 0, 0); padding: 30px; border-radius: 0; } }' });
    const btn = await page.$eval('.ds-segment__option', (e) => ({ bg: getComputedStyle(e).backgroundColor, pad: getComputedStyle(e).paddingTop }));
    expect(btn.bg).not.toBe('rgb(255, 0, 0)');
    expect(btn.pad).not.toBe('30px');
  });
});

test.describe('tab bar (docked)', () => {
  test('an accent tab (Paper\'s Scannen): its pill clear of its label, every label on one line, the glyph in the on-accent ink', async ({ page }, info) => {
    test.skip(!narrow(info), 'the sidebar replaces the tab bar');
    for (const brand of ['paper', 'omni'] as const) {
      await open(page, `brand=${brand}&route=home&theme=light&bar=docked&tabaccent=on`);
      const r = await page.evaluate(() => {
        const tabs = [...document.querySelectorAll('.ds-dock .ds-tab')];
        const accent = document.querySelector('.ds-dock .ds-tab--accent')!;
        const pill = accent.querySelector('.ds-tab__icon')!;
        return {
          tops: tabs.map((t) => Math.round(t.querySelector('.ds-tab__label')!.getBoundingClientRect().top)),
          pillBottom: pill.getBoundingClientRect().bottom,
          labelTop: accent.querySelector('.ds-tab__label')!.getBoundingClientRect().top,
          ink: getComputedStyle(pill.querySelector('svg')!).color,
          onAccent: getComputedStyle(document.documentElement).getPropertyValue('--ds-color-text-on-accent').trim(),
          bg: getComputedStyle(pill).backgroundColor,
        };
      });
      expect(new Set(r.tops).size, `${brand}: labels on one line ${r.tops}`).toBe(1);
      expect(r.pillBottom, `${brand}: pill clear of its label`).toBeLessThanOrEqual(r.labelTop + 0.5);
      expect(r.ink, `${brand}: glyph not the tab's ink`).not.toBe(r.bg);
    }
  });
  for (const large of [false, true]) {
    test(`opaque, labels whole, sides kept, counts beside the icon${large ? ' (text +2)' : ''}`, async ({ page }, info) => {
      test.skip(!narrow(info), 'the sidebar replaces the tab bar');
      for (const brand of BRANDS) {
        await open(page, `brand=${brand}&route=home&theme=light${large ? '&text=large' : ''}`);
        const r = await page.evaluate(() => {
          const dock = document.querySelector('.ds-dock')!;
          const tabs = [...dock.querySelectorAll('.ds-tab')];
          const bg = getComputedStyle(dock).backgroundColor;
          const labels = tabs.map((t) => { const l = t.querySelector('.ds-tab__label') as HTMLElement; return { s: l.scrollWidth, c: l.clientWidth, size: parseFloat(getComputedStyle(l).fontSize) }; });
          const first = tabs[0].querySelector('.ds-tab__icon')!.getBoundingClientRect();
          const last = tabs[tabs.length - 1].getBoundingClientRect();
          const counts = [...dock.querySelectorAll('.nav-badge, .ds-tab__count')].map((b) => {
            const icon = b.closest('.ds-tab__icon')!.querySelector('svg')!.getBoundingClientRect();
            const box = b.getBoundingClientRect();
            return { gap: box.left - icon.right, below: box.top < icon.bottom };
          });
          return { style: dock.getAttribute('data-style'), bg, labels, firstLeft: tabs[0].getBoundingClientRect().left, lastRight: last.right, vw: innerWidth, icon: first, counts };
        });
        expect(r.style).toBe('docked');
        expect(r.bg).toMatch(/^rgb\(/); // opaque, not rgba
        for (const l of r.labels) { expect(l.s, 'label not cut').toBeLessThanOrEqual(l.c + 1); expect(l.size).toBeGreaterThanOrEqual(11); }
        expect(r.firstLeft).toBeGreaterThanOrEqual(8);
        expect(r.vw - r.lastRight).toBeGreaterThanOrEqual(8);
        expect(r.counts.length).toBeGreaterThan(0);
        for (const c of r.counts) expect(c.gap, 'badge and count 2 px clear of the icon box, never touching').toBeGreaterThanOrEqual(1.5);
      }
    });
  }
});

test.describe('navigation', () => {
  test('every destination has its own icon (tab bar and More, sidebar)', async ({ page }) => {
    for (const brand of BRANDS) {
      await open(page, `brand=${brand}&route=home&theme=light`);
      const icons = await page.evaluate(() => [...document.querySelectorAll('.ds-dock .ds-tab, .ds-sidebar__item')]
        .filter((e) => (e as HTMLElement).checkVisibility()).map((e) => e.querySelector('svg')?.innerHTML ?? ''));
      expect(icons.length).toBeGreaterThan(3);
      expect(new Set(icons).size, `${brand}: two destinations share an icon`).toBe(icons.length);
    }
  });

  test('sidebar: 248 at 900–1239, 256 from 1240; every entry whole with its count, large text wraps between words; audit ds-sidebar-cut', async ({ page }, info) => {
    test.skip(narrow(info), 'sidebar from 900');
    const skip = ['tap-target', 'layout-shift', 'covered-target', 'ds-small-text', 'ds-text-inset', 'ds-contrast', 'ds-overlap', 'ds-page-margin', 'ds-overlay'];
    for (const brand of ['paper', 'finance', 'acme'] as const) for (const text of ['', '&text=large']) {
      await open(page, `brand=${brand}&route=list&theme=light${text}`);
      const r = await page.evaluate(() => ({
        side: document.querySelector('.ds-sidebar')!.getBoundingClientRect().width,
        // A word never breaks: each line of a name starts at a word
        split: [...document.querySelectorAll<HTMLElement>('.ds-sidebar__item > span:not(.ds-sidebar__count, .ds-sidebar__dot, .ds-sr)')].filter((s) => s.scrollWidth > s.clientWidth + 1).map((s) => s.textContent),
      }));
      expect(r.side, `${brand}${text}`).toBe(width(info) < 1240 ? 248 : 256);
      expect(r.split, `${brand}${text}`).toEqual([]);
      const found = (await auditPage(page, designAudit({ axe: false, skip }))).filter((f) => f.check === 'ds-sidebar-cut');
      expect(found, `${brand}${text}`).toEqual([]);
    }
    // Beside the narrow sidebar on an iPad in landscape, list and detail both keep their room
    if (width(info) >= 1024 && width(info) < 1240) {
      await open(page, 'brand=paper&route=list&theme=light');
      const w = await page.evaluate(() => ({ list: document.querySelector('.ds-split__list')?.getBoundingClientRect().width ?? 0, detail: document.querySelector('.ds-split__detail')?.getBoundingClientRect().width ?? 0 }));
      expect(w.list, 'list').toBeGreaterThanOrEqual(width(info) >= 1180 ? 420 : 340);
      expect(w.detail, 'detail at least the list').toBeGreaterThanOrEqual(w.list);
    }
  });

  test('tab bar: the chosen label turns bold, no label moves when the tab changes; audit ds-tab-shift', async ({ page }, info) => {
    test.skip(!narrow(info), 'the tab bar below 900');
    for (const q of ['brand=paper', 'brand=finance', 'brand=paper&bar=docked']) {
      await open(page, `${q}&route=home&theme=light`);
      const labels = () => page.$$eval('.ds-dock .ds-tab__label', (ls) => ls.map((l) => {
        const r = l.getBoundingClientRect();
        return { x: Math.round(r.left * 2) / 2, w: Math.round(r.width * 2) / 2, weight: getComputedStyle(l).fontWeight, on: !!l.closest('[aria-current], [data-active]') };
      }));
      const before = await labels();
      expect(before.filter((l) => l.on).map((l) => l.weight), q).toEqual(['700']);
      expect(new Set(before.filter((l) => !l.on).map((l) => l.weight)), q).toEqual(new Set(['500']));
      await page.locator('.ds-dock .ds-tab').nth(1).click();
      await page.waitForTimeout(300);
      const after = await labels();
      expect(after.map((l) => [l.x, l.w]), `${q}: no label moves`).toEqual(before.map((l) => [l.x, l.w]));
      expect(after.findIndex((l) => l.on), q).toBe(1);
      const found = (await auditPage(page, designAudit({ axe: false, skip: ['tap-target', 'layout-shift', 'covered-target', 'ds-small-text', 'ds-text-inset', 'ds-contrast', 'ds-overlap', 'ds-page-margin', 'ds-overlay'] }))).filter((f) => f.check === 'ds-tab-shift');
      expect(found, q).toEqual([]);
    }
  });

  test('audit ds-tab-shift finds a bold label without its reserve', async ({ page }, info) => {
    test.skip(!narrow(info), 'the tab bar below 900');
    await open(page, 'brand=paper&route=home&theme=light');
    await page.addStyleTag({ content: '.ds-tab__label::after { content: none; }' });
    const found = (await auditPage(page, designAudit({ axe: false, skip: ['tap-target', 'layout-shift', 'covered-target', 'ds-small-text', 'ds-text-inset', 'ds-contrast', 'ds-overlap', 'ds-page-margin', 'ds-overlay'] }))).filter((f) => f.check === 'ds-tab-shift');
    expect(found.length).toBeGreaterThan(0);
  });

  test('sidebar: one pill under the chosen entry slides to the next; hover ink and firmer; reduced motion without the slide', async ({ page }, info) => {
    test.skip(narrow(info), 'sidebar from 900');
    await open(page, 'brand=paper&route=home&theme=light');
    const state = () => page.evaluate(() => {
      const pill = document.querySelector<HTMLElement>('.ds-sidebar__pill')!.getBoundingClientRect();
      const cur = document.querySelector<HTMLElement>('.ds-sidebar__item[aria-current]')!;
      const c = cur.getBoundingClientRect();
      return { pill: [pill.left, pill.top, pill.width, pill.height].map(Math.round), cur: [c.left, c.top, c.width, c.height].map(Math.round), bg: getComputedStyle(cur).backgroundColor, weight: getComputedStyle(cur).fontWeight, label: cur.textContent };
    });
    const a = await state();
    expect(a.pill, 'the pill under the chosen entry').toEqual(a.cur);
    expect(a.bg, 'the entry itself transparent').toBe('rgba(0, 0, 0, 0)');
    expect(a.weight).toBe('600');
    const next = page.locator('.ds-sidebar__item:not([aria-current])').first();
    if (!touch(info)) {
      await next.hover();
      await page.waitForTimeout(250);
      const h = await next.evaluate((e) => ({ color: getComputedStyle(e).color, weight: getComputedStyle(e).fontWeight, ink: getComputedStyle(document.querySelector('.ds-content')!).color }));
      expect(h.weight, 'hover firmer').toBe('600');
      expect(h.color, 'hover in ink').toBe(h.ink);
    }
    await next.click();
    await page.waitForTimeout(400);
    const b = await state();
    expect(b.label).not.toBe(a.label);
    expect(b.pill, 'the pill moved under the new entry').toEqual(b.cur);
    const moving = await page.evaluate(() => getComputedStyle(document.querySelector('.ds-sidebar__pill')!).transitionProperty);
    expect(moving).toContain('transform');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('.ds-sidebar__pill')!).transitionDuration)).toMatch(/^0s|^0\.001s|^1e-05s/);
  });

  test('audit ds-sidebar-cut finds a name cut by a narrow sidebar', async ({ page }, info) => {
    test.skip(narrow(info), 'sidebar from 900');
    await open(page, 'brand=paper&route=list&theme=light');
    await page.addStyleTag({ content: ':root { --ds-sidebar-width: 180px !important; } .ds-sidebar__item > span { white-space: nowrap; overflow: hidden; }' });
    const found = (await auditPage(page, designAudit({ axe: false, skip: ['tap-target', 'layout-shift', 'covered-target', 'ds-small-text', 'ds-text-inset', 'ds-contrast', 'ds-overlap', 'ds-page-margin', 'ds-overlay'] }))).filter((f) => f.check === 'ds-sidebar-cut');
    expect(found.length).toBeGreaterThan(0);
  });
});

test.describe('top bar and detail head', () => {
  test('audit ds-head-actions finds actions under the line and short of the column edge', async ({ page }, info) => {
    test.skip((info.project.use.viewport?.width ?? 0) < 1200, 'beside the sidebar');
    await open(page, 'brand=paper&route=detail&theme=light');
    await page.addStyleTag({ content: '.ds-hero__actions { margin-block: 12px 0; margin-inline-end: 40px; }' });
    const found = (await auditPage(page, designAudit({ axe: false, skip: ['tap-target', 'layout-shift', 'covered-target', 'ds-small-text', 'ds-text-inset', 'ds-contrast', 'ds-overlap', 'ds-page-margin', 'ds-overlay'] }))).filter((f) => f.check === 'ds-head-actions');
    expect(found.map((f) => f.detail).join(' | ')).toMatch(/first line.*right content edge|right content edge.*first line/);
  });

  test('title actions: centred on the title\'s first line (one line and wrapped) and ending on the panel\'s right content edge, at 820, 1180, 1440 and 2560; audit ds-head-actions', async ({ page }, info) => {
    // One project per engine runs the four widths (the sizes are set here, not by the project)
    test.skip(!['ipad-820-portrait', 'desktop-chromium-1440', 'desktop-firefox-1440'].includes(info.project.name), 'one project per engine');
    test.setTimeout(300_000);
    const only = (found: Awaited<ReturnType<typeof auditPage>>) => found.filter((f) => f.check === 'ds-head-actions');
    const opts = designAudit({ axe: false, skip: ['tap-target', 'layout-shift', 'covered-target', 'ds-small-text', 'ds-text-inset', 'ds-contrast', 'ds-overlap', 'ds-page-margin', 'ds-overlay'] });
    for (const width of [820, 1180, 1440, 2560]) {
      await page.setViewportSize({ width, height: 1000 });
      // Finance: a one-line title; Paper: a detail title that wraps; the lists: a page head with a
      // count and the detail beside the list
      for (const q of ['brand=finance&route=detail', 'brand=paper&route=detail', 'brand=paper&route=list', 'brand=finance&route=list', 'brand=omni&route=list', 'brand=omni&route=detail', 'brand=acme&route=home']) {
        await open(page, `${q}&theme=light`);
        expect(only(await auditPage(page, opts)), `${q} at ${width}`).toEqual([]);
      }
      // A page title that wraps: logo and actions stay on its first line
      await open(page, 'brand=finance&route=list&theme=light');
      await page.locator('.ds-largetitle h1 > span').first().evaluate((el) => { el.textContent = 'Verträge, Abos und wiederkehrende Zahlungen im Überblick'; });
      await page.waitForTimeout(50);
      expect(only(await auditPage(page, opts)), `wrapped page title at ${width}`).toEqual([]);
    }
  });

  test('phone: a bar title is centred where it fits, else it fills the room between Back and the actions; never under a button', async ({ page }, info) => {
    test.skip(width(info) >= 744, 'the phone bar (the finance detail does not scroll on a tablet)');
    for (const text of ['normal', 'large'] as const) {
      for (const brand of ['paper', 'finance'] as const) {
        await open(page, `brand=${brand}&route=detail&theme=light${text === 'large' ? '&text=large' : ''}`);
        // Room to scroll the title away, however short the demo detail is
        await page.addStyleTag({ content: '.ds-content { padding-bottom: 100vh; }' });
        await page.locator('.app-shell-main').evaluate((m) => m.scrollTo(0, 600));
        await expect(page.locator('.ds-topbar')).toHaveAttribute('data-collapsed', '');
        const measure = () => page.evaluate(() => {
          const title = document.querySelector<HTMLElement>('.ds-topbar__title')!;
          const range = document.createRange();
          range.selectNodeContents(title);
          const t = title.getBoundingClientRect();
          const ink = range.getBoundingClientRect();
          const back = document.querySelector('.ds-topbar .ds-back')!.getBoundingClientRect();
          const acts = document.querySelector('.ds-topbar .ds-topbar__actions')!.getBoundingClientRect();
          const bar = document.querySelector('.ds-topbar__bar')!;
          return { tl: t.left, tr: t.right, inkL: ink.left, back: back.right, act: acts.left, cut: title.scrollWidth > title.clientWidth, fill: bar.hasAttribute('data-title-fill'), mid: (bar.getBoundingClientRect().left + bar.getBoundingClientRect().right) / 2 };
        });
        // A short title: centred on the bar
        await page.evaluate(() => { document.querySelector('.ds-topbar__title')!.textContent = 'Kurz'; });
        await expect.poll(async () => (await measure()).fill, `${brand}/${text}: a short title is centred`).toBe(false);
        const short = await measure();
        expect(Math.abs((short.tl + short.tr) / 2 - short.mid)).toBeLessThanOrEqual(1);
        // A long one: from the end of Back to the actions, with an ellipsis
        await page.evaluate(() => { document.querySelector('.ds-topbar__title')!.textContent = 'Bericht November 2026 mit allen Konten, Karten und dem Depot'; });
        await expect.poll(async () => { const m = await measure(); return m.cut && m.tl >= m.back && m.tr <= m.act; }, `${brand}/${text}: a long title fits between the buttons`).toBe(true);
        const long = await measure();
        expect(long.tl, `${brand}/${text}: title clear of Back`).toBeGreaterThanOrEqual(long.back);
        expect(long.tr, `${brand}/${text}: title clear of the actions`).toBeLessThanOrEqual(long.act);
        expect(long.cut, 'the long title ends in an ellipsis').toBe(true);
        if (long.fill) expect(long.inkL - long.back, 'the text starts beside Back').toBeLessThanOrEqual(12);
        const found = await auditPage(page, designAudit({ axe: false, skip: ['tap-target', 'layout-shift', 'covered-target', 'ds-small-text', 'ds-text-inset', 'ds-contrast', 'ds-overlap', 'ds-page-margin', 'ds-overlay'] }));
        expect(found.filter((f) => f.check === 'ds-head-overlap')).toEqual([]);
      }
    }
    // The rule sees a title forced under the buttons
    await page.addStyleTag({ content: '.ds-topbar__title { left: 0 !important; right: 0 !important; }' });
    const found = await auditPage(page, designAudit({ axe: false, skip: ['tap-target', 'layout-shift', 'covered-target', 'ds-small-text', 'ds-text-inset', 'ds-contrast', 'ds-overlap', 'ds-page-margin', 'ds-overlay'] }));
    expect(found.filter((f) => f.check === 'ds-head-overlap').length).toBeGreaterThan(0);
  });
  test('phone: the head action sits at the right, not beside Back', async ({ page }, info) => {
    test.skip(!narrow(info), 'phone and tablet');
    for (const brand of BRANDS) {
      await open(page, `brand=${brand}&route=detail&theme=light`);
      const r = await page.evaluate(() => {
        const bar = document.querySelector('.ds-topbar__bar')!;
        const cs = getComputedStyle(bar);
        const a = document.querySelector('.ds-topbar__actions')!.getBoundingClientRect();
        return { right: a.right, end: bar.getBoundingClientRect().right - parseFloat(cs.paddingRight), back: document.querySelector('.ds-back')!.getBoundingClientRect().right };
      });
      expect(Math.abs(r.right - r.end), `${brand}: head action at the bar's end`).toBeLessThanOrEqual(1);
      expect(r.right - r.back).toBeGreaterThan(100);
    }
  });

  for (const brand of ['paper', 'omni'] as const) {
    test(`${brand} beside the sidebar: back on the content edge, the page's actions at the title block in the page head's height`, async ({ page }, info) => {
      test.skip(narrow(info), 'desktop only');
      await open(page, `brand=${brand}&route=list&theme=light`);
      const head = await page.$$eval('.ds-largetitle__actions .ds-btn', (bs) => bs.map((b) => Math.round(b.getBoundingClientRect().height)));
      await open(page, `brand=${brand}&route=detail&theme=light`);
      const r = await page.evaluate(() => {
        const c = document.querySelector('.ds-content')!;
        const cs = getComputedStyle(c);
        const box = c.getBoundingClientRect();
        const title = document.querySelector('.ds-hero__title')!.getBoundingClientRect();
        const acts = [...document.querySelectorAll('.ds-hero__actions .ds-btn')].map((b) => b.getBoundingClientRect());
        return {
          a: box.left + parseFloat(cs.paddingLeft),
          back: document.querySelector('.ds-back')!.getBoundingClientRect().left,
          tools: document.querySelectorAll('.ds-topbar__tools .ds-btn').length,
          heights: acts.map((b) => Math.round(b.height)),
          titleBottom: title.bottom, actsTop: Math.min(...acts.map((b) => b.top)),
          heroW: document.querySelector('.ds-hero')!.getBoundingClientRect().width, titleTop: title.top,
        };
      });
      expect(Math.abs(r.back - r.a), 'back starts on the content edge').toBeLessThanOrEqual(1);
      expect(r.tools, 'no buttons at the window edge of the top bar').toBe(0);
      expect(r.heights.length, 'Teilen, Später, Erledigt').toBe(3);
      // Beside the title when the head has room (--ds-cq-hero 584), else right under the title block
      if (r.heroW >= 584) expect(r.actsTop, 'actions at the title block, not above it').toBeLessThan(r.titleBottom);
      else expect(r.actsTop, 'actions under the title').toBeGreaterThanOrEqual(r.titleBottom);
      expect(head.length).toBeGreaterThan(0);
      for (const h of [...r.heights, ...head]) expect(Math.abs(h - head[0]), `detail actions ${r.heights} and page head ${head}`).toBeLessThanOrEqual(1);
    });
  }

  test('Omni mail beside the list: actions on the right of the detail head, page-head height; the choice a tint without a ring, the unread dot clear of the lead; month heads in the box', async ({ page }, info) => {
    test.skip(width(info) < 1024, 'split only');
    await open(page, 'brand=omni&route=list&theme=light');
    const r = await page.evaluate(() => {
      const detail = document.querySelector('.ds-split__detail')!;
      const dcs = getComputedStyle(detail);
      const d = detail.getBoundingClientRect();
      const title = document.querySelector('.ds-split__detail .ds-hero__title')!.getBoundingClientRect();
      const acts = [...document.querySelectorAll('.ds-hero__actions .ds-btn')].map((b) => b.getBoundingClientRect());
      const hero = document.querySelector('.ds-split__detail .ds-hero')!.getBoundingClientRect();
      const measure = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ds-measure')) || 640;
      const li = document.querySelector('.ds-row[aria-current]')!.closest('li')!;
      const after = getComputedStyle(li, '::after');
      const dot = li.querySelector('.ds-dot')!.getBoundingClientRect();
      const lead = li.querySelector('.ds-row__lead > *')!.getBoundingClientRect();
      const month = document.querySelector('.ds-split__list .ds-monthhead')!;
      const group = month.nextElementSibling!;
      return {
        heroL: hero.left, heroR: hero.right, heroW: hero.width, titleW: title.width, measure, titleBottom: document.querySelector('.ds-split__detail .ds-hero__title')!.getBoundingClientRect().bottom,
        end: d.right - parseFloat(dcs.paddingRight), acts: acts.map((a) => ({ r: a.right, l: a.left, h: a.height, t: a.top })), titleLeft: title.right, titleTop: title.top,
        search: document.querySelector('.ds-largetitle__actions .ds-btn')!.getBoundingClientRect().height,
        dot: { l: dot.left, r: dot.right }, lead: lead.left, ringColor: after.boxShadow,
        monthBg: getComputedStyle(month).backgroundColor, groupBg: getComputedStyle(group).backgroundColor,
        joined: Math.abs(month.getBoundingClientRect().bottom - group.getBoundingClientRect().top),
      };
    });
    expect(r.acts.length).toBe(2);
    // Abnahme Fund 5: the head ends on the box edge or at the reading measure, never further
    expect(r.heroR, 'head within the detail box').toBeLessThanOrEqual(r.end + 1);
    // The title keeps the reading measure; the actions end on the detail's content edge
    expect(r.titleW, 'title at most the measure').toBeLessThanOrEqual(r.measure + 1);
    const beside = r.heroW >= 584; // --ds-cq-hero: title at its minimum + gap + actions
    if (beside) expect(Math.abs(r.acts[r.acts.length - 1].r - r.end), 'actions end on the detail\'s content edge').toBeLessThanOrEqual(2);
    else expect(Math.abs(Math.min(...r.acts.map((a) => a.l)) - r.heroL), 'actions under the head, on its left').toBeLessThanOrEqual(1);
    for (const a of r.acts) {
      expect(Math.abs(a.h - r.search), 'standard (page-head) height').toBeLessThanOrEqual(1);
      if (beside) expect(a.t, 'on the title row, not under the title').toBeLessThan(r.titleTop + 8);
      else expect(a.t, 'under the title').toBeGreaterThanOrEqual(r.titleBottom);
    }
    // Round 2: the chosen entry is a quiet tint, the ink ring (2 px) only for the keyboard (:focus-visible)
    const ring = parseFloat(r.ringColor.match(/([\d.]+)px inset/)?.[1] ?? '0');
    expect(ring, `no ink ring on the choice: ${r.ringColor}`).toBeLessThan(1);
    expect(r.lead - r.dot.r, 'dot clear of the lead').toBeGreaterThanOrEqual(2);
    expect(r.monthBg).toBe(r.groupBg);
    expect(r.joined).toBeLessThanOrEqual(1);
  });
});

test.describe('layout', () => {
  test('sidebar: a dot without a number sits where a count sits, spoken by its label', async ({ page }, info) => {
    test.skip(narrow(info), 'desktop only');
    await open(page, 'brand=paper&route=home&theme=light');
    const r = await page.evaluate(() => {
      const item = [...document.querySelectorAll('.ds-sidebar__item')].find((e) => e.textContent?.includes('Absender'))!;
      const dot = item.querySelector('.ds-sidebar__dot')!.getBoundingClientRect();
      const counted = [...document.querySelectorAll('.ds-sidebar__item')].find((e) => e.querySelector('.ds-sidebar__count'))!;
      const count = counted.querySelector('.ds-sidebar__count')!.getBoundingClientRect();
      const label = item.querySelector(':scope > span')!.getBoundingClientRect();
      return { w: dot.width, h: dot.height, dotMid: (dot.left + dot.right) / 2, countMid: (count.left + count.right) / 2, labelRight: label.right, dotLeft: dot.left, text: item.textContent };
    });
    expect([r.w, r.h]).toEqual([8, 8]);
    expect(r.dotLeft).toBeGreaterThan(r.labelRight);
    expect(Math.abs(r.dotMid - r.countMid), 'the dot centred in the count column').toBeLessThanOrEqual(8);
    expect(r.text).toContain('Neuer Absender');
  });
  test('a head the page renders itself (PageHead inside .ds-content) sits where the shell\'s head sits, and tells the bar title and collapse', async ({ page }, info) => {
    const head = () => page.evaluate(() => {
      const t = document.querySelector('.ds-largetitle')!;
      const box = t.getBoundingClientRect();
      const h1 = t.querySelector('h1')!.getBoundingClientRect();
      const next = (t.parentElement!.classList.contains('ds-content') ? t.nextElementSibling : document.querySelector('.ds-content')!.firstElementChild)!.getBoundingClientRect();
      return { left: Math.round(box.left), right: Math.round(box.right), top: Math.round(box.top), height: Math.round(box.height), h1: Math.round(h1.left), gap: Math.round(next.top - box.bottom), nextLeft: Math.round(next.left) };
    });
    for (const brand of ['paper', 'omni'] as const) {
      await open(page, `brand=${brand}&route=sheets&theme=light`);
      const shell = await head();
      await open(page, `brand=${brand}&route=states&theme=light`);
      expect(await page.locator('.ds-content > .ds-largetitle').count(), 'the head inside the content').toBe(1);
      const own = await head();
      for (const k of ['left', 'right', 'top', 'height', 'h1', 'gap', 'nextLeft'] as const) expect(Math.abs(own[k] - shell[k]), `${brand}: ${k}`).toBeLessThanOrEqual(1);
    }
    if (!narrow(info)) return;
    await page.locator('.app-shell-main').evaluate((m) => m.scrollTo(0, 400));
    await expect(page.locator('.ds-topbar')).toHaveAttribute('data-collapsed', '');
    await expect(page.locator('.ds-topbar__title')).toHaveText('Zustände');
  });
  test('desktop: the content block up to 1440 on the sidebar edge (A = sidebar + page pad), centred in a wider room, the title on its edge', async ({ page }, info) => {
    test.skip(narrow(info), 'desktop only');
    await open(page, 'brand=paper&route=home&theme=light');
    const r = await page.evaluate(() => {
      const side = document.querySelector('.ds-sidebar')!.getBoundingClientRect().right;
      const content = document.querySelector('.ds-content')!;
      const cs = getComputedStyle(content);
      const box = content.getBoundingClientRect();
      const first = content.firstElementChild!.getBoundingClientRect().left;
      const h1 = document.querySelector('.ds-largetitle h1')!.getBoundingClientRect().left;
      return { side, pad: parseFloat(cs.paddingLeft), inner: box.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), first, h1, cl: box.left };
    });
    // Up to the block's maximum (1440 + pads) the block fills the room on edge A; beyond it it is centred
    const room = width(info) - r.side;
    const block = 1440 + 2 * r.pad;
    const shift = Math.max(0, (room - block) / 2);
    expect(Math.abs(r.cl - (r.side + shift))).toBeLessThanOrEqual(1);
    expect(Math.abs(r.first - (r.side + shift + r.pad)), 'content edge A (plus the centring)').toBeLessThanOrEqual(1);
    expect(Math.abs(r.first - r.h1), 'the title on A').toBeLessThanOrEqual(1);
    expect(r.pad).toBe(width(info) < 1240 ? 24 : width(info) >= 1600 ? 40 : 32);
    expect(r.inner).toBeLessThanOrEqual(1441);
  });

  test('desktop sidebar: every destination an entry, no More button, a profile row; the sidebar white (surface v1), the chosen entry the soft tint (on the sliding pill) without a ring, counts sized to the number', async ({ page }, info) => {
    test.skip(narrow(info), 'desktop only');
    await open(page, 'brand=paper&route=home&theme=light');
    const r = await page.evaluate(() => {
      const side = document.querySelector('.ds-sidebar')!;
      const cur = side.querySelector('.ds-sidebar__item[aria-current]')!;
      const probe = document.createElement('div');
      probe.style.cssText = 'background:var(--ds-color-bg-surface);color:var(--ds-color-bg-selected)';
      document.body.append(probe);
      const surface = getComputedStyle(probe).backgroundColor;
      const selected = getComputedStyle(probe).color;
      probe.remove();
      return {
        more: [...side.querySelectorAll('button')].some((b) => /Mehr/.test(b.textContent ?? '')),
        items: side.querySelectorAll('.ds-sidebar__item').length,
        profile: !!side.querySelector('.ds-sidebar__profile'),
        bg: getComputedStyle(side.querySelector('.ds-sidebar__pill') ?? cur).backgroundColor, sideBg: getComputedStyle(side).backgroundColor, surface, selected, ring: getComputedStyle(cur).boxShadow,
        counts: [...side.querySelectorAll('.ds-sidebar__count')].map((c) => c.getBoundingClientRect().width),
      };
    });
    expect(r.more, 'no More button').toBe(false);
    expect(r.items).toBeGreaterThanOrEqual(10);
    expect(r.profile).toBe(true);
    expect(r.sideBg, 'sidebar in the box tone').toBe(r.surface);
    expect(r.bg, 'chosen entry the soft tint').toBe(r.selected);
    expect(r.ring === 'none' || /0px 0px 0px/.test(r.ring), `no ring: ${r.ring}`).toBe(true);
    for (const w of r.counts) expect(w, 'count is a small pill, not stretched').toBeLessThan(40);
  });

  test('overview: a 360 side column beside the main once the main keeps a 420 column and the narrowest table (content >= 820), else below', async ({ page }, info) => {
    for (const brand of ['paper', 'finance'] as const) {
      await open(page, `brand=${brand}&route=home&theme=light`);
      const r = await page.evaluate(() => {
        const main = document.querySelector('.ds-layout__main')!.getBoundingClientRect();
        const aside = document.querySelector('.ds-layout__aside')!.getBoundingClientRect();
        const c = document.querySelector('.ds-content') as HTMLElement;
        const cs = getComputedStyle(c);
        const inner = c.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const v = (n: string) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(n));
        return { inner, sum: Math.max(v('--ds-cols-min'), v('--ds-col-date') + v('--ds-col-title-min') + v('--ds-col-amount')) + v('--ds-gutter') + v('--ds-aside-w'), main: { l: main.left, r: main.right, t: main.top, b: main.bottom }, aside: { l: aside.left, w: aside.width, t: aside.top } };
      });
      // The container query's 820 is the token sum (gutter 20 below 1600; at 1600+ the content is far wider)
      if (r.inner < 1000) expect(r.sum, 'narrowest table + gutter + aside = 820').toBe(820);
      if (width(info) >= 1024 && r.inner >= 820) {
        expect(r.main.r - r.main.l, `${brand}: the main keeps a 420 column`).toBeGreaterThanOrEqual(419);
        expect(Math.abs(r.aside.w - 360), `${brand}: side column 360`).toBeLessThanOrEqual(1);
        expect(r.aside.l).toBeGreaterThan(r.main.r);
        expect(Math.abs(r.aside.t - r.main.t), 'both columns start at the same height').toBeLessThanOrEqual(1);
      } else expect(r.aside.t, `${brand}: side column under the main`).toBeGreaterThanOrEqual(r.main.b);
    }
  });

  test('overviews: two columns of boxes in the main column where there is room', async ({ page }, info) => {
    await open(page, 'brand=paper&route=home&theme=light');
    const cols = await page.$eval('.ds-cols', (c) => getComputedStyle(c).gridTemplateColumns.split(' ').length);
    // Two columns only where each keeps 420 (--ds-cols-min): at 1440 the main column and the side column
    expect(cols).toBe(width(info) >= 1600 ? 2 : 1);
  });

  for (const brand of ['paper', 'finance', 'omni', 'acme']) {
    test(`overview ${brand}: nearness, the title's text --ds-section-to-group (8) from its box, every head --ds-section-head high whatever it holds; audit ds-section-proximity`, async ({ page }) => {
      for (const route of ['home', 'list', 'detail', 'states', 'kit']) {
        await open(page, `brand=${brand}&route=${route}&theme=light`);
        const r = await page.evaluate(() => {
          const root = getComputedStyle(document.documentElement);
          const want = parseFloat(root.getPropertyValue('--ds-section-to-group'));
          const air = parseFloat(root.getPropertyValue('--ds-section-action-air'));
          const out: string[] = [];
          const head = parseFloat(root.getPropertyValue('--ds-section-head'));
          for (const h of document.querySelectorAll<HTMLElement>('.ds-section')) {
            if (!h.checkVisibility()) continue;
            const cs = getComputedStyle(h);
            const title = h.querySelector<HTMLElement>(':scope > h2')!;
            const ts = getComputedStyle(title);
            const t = title.getBoundingClientRect();
            const line = parseFloat(ts.lineHeight);
            let textBottom = t.bottom - parseFloat(ts.paddingBottom);
            const lines = Math.round((textBottom - t.top - parseFloat(ts.paddingTop)) / line);
            // A hint under the title (SectionHead hint) is part of the head: the head grows by it,
            // its last line keeps the 8 to the box
            const hint = h.querySelector<HTMLElement>(':scope > .ds-section__hint');
            const hinted = !!hint?.checkVisibility();
            const hintGrow = hinted ? hint!.getBoundingClientRect().height - parseFloat(ts.paddingBottom) : 0;
            if (hinted) textBottom = hint!.getBoundingClientRect().bottom - parseFloat(getComputedStyle(hint!).paddingBottom);
            const end = h.querySelector<HTMLElement>(':scope > .ds-section__end');
            const beside = !end || end.getBoundingClientRect().top < textBottom - 1;
            const hr = h.getBoundingClientRect();
            // A one-line head is --ds-section-head high whatever it holds (inside a box: plus its 8 on top)
            const inside = cs.backgroundColor !== 'rgba(0, 0, 0, 0)';
            if (lines === 1 && beside && Math.abs(hr.height - head - hintGrow - (inside ? parseFloat(cs.paddingTop) : 0)) > 1) out.push(`${h.textContent}: head ${hr.height}`);
            const next = h.nextElementSibling as HTMLElement | null;
            if (!next?.matches('.ds-group, .ds-kv') || !beside) continue;
            // A head inside the box (Omni desktop) joins it: no gap
            if (inside) { if (Math.abs(next.getBoundingClientRect().top - hr.bottom) > 1) out.push(`${h.textContent}: inside, not joined`); continue; }
            const below = next.getBoundingClientRect().top - textBottom;
            const button = h.querySelector('.ds-section__end > :is(.ds-btn, .ds-headbtn, .ds-segment)');
            // A text action's 44 target never reaches over the box: its head keeps at least the head's own air
            const textaction = h.querySelector('.ds-section__end > .ds-textaction');
            if (button) { if (next.getBoundingClientRect().top - button.getBoundingClientRect().bottom < air - 0.5) out.push(`${h.textContent}: button on the box`); }
            else if (textaction) { if (below < want - 1 || below > Math.max(want, (head - line) / 2) + 1) out.push(`${h.textContent}: text ${Math.round(below)} from its box (text action)`); }
            else if (Math.abs(below - want) > 1) out.push(`${h.textContent}: text ${Math.round(below)} from its box`);
          }
          return out;
        });
        expect(r, route).toEqual([]);
      }
      const found = await auditPage(page, designAudit({ axe: false, skip: ['tap-target', 'layout-shift', 'covered-target', 'ds-small-text', 'ds-text-inset', 'ds-contrast', 'ds-overlap', 'ds-page-margin', 'ds-overlay'] }));
      expect(found.filter((f) => f.check === 'ds-section-proximity' || f.check === 'ds-head-actions')).toEqual([]);
    });
  }

  test('audit ds-section-proximity finds a head nearer the box above than its own', async ({ page }) => {
    await open(page, 'brand=paper&route=home&theme=light');
    await page.addStyleTag({ content: '.ds-section { margin-top: 4px; margin-bottom: 24px; }' });
    const found = (await auditPage(page, designAudit({ axe: false, skip: ['tap-target', 'layout-shift', 'covered-target', 'ds-small-text', 'ds-text-inset', 'ds-contrast', 'ds-overlap', 'ds-page-margin', 'ds-overlay'] }))).filter((f) => f.check === 'ds-section-proximity');
    expect(found.length).toBeGreaterThan(0);
  });

  test('Stacks: sections stay whole, every column starts level at the top, columns end close (Omni and Finance overview)', async ({ page }, info) => {
    test.skip(width(info) < 1200, 'columns beside the sidebar');
    for (const [brand, w] of [['omni', 2560], ['finance', 2560], ['omni', 1920], ['finance', width(info)]] as const) {
      await page.setViewportSize({ width: w, height: 1200 });
      await open(page, `brand=${brand}&route=home&theme=light`);
      const r = await page.evaluate(() => {
        const box = document.querySelector<HTMLElement>('.ds-stacks')!;
        const items = [...box.querySelectorAll<HTMLElement>(':scope > .ds-stacks__item')].map((i) => i.getBoundingClientRect());
        const cols = new Map<number, DOMRect[]>();
        for (const i of items) cols.set(Math.round(i.left), [...(cols.get(Math.round(i.left)) ?? []), i]);
        const tops = [...cols.values()].map((c) => Math.min(...c.map((i) => i.top)));
        const ends = [...cols.values()].map((c) => Math.max(...c.map((i) => i.bottom)));
        // no overlap inside a column
        const overlap = [...cols.values()].some((c) => c.sort((a, b) => a.top - b.top).some((i, n) => n > 0 && i.top < c[n - 1]!.bottom - 1));
        const tallest = Math.max(...items.map((i) => i.height));
        return { n: cols.size, tops, ends, overlap, tallest, placed: box.hasAttribute('data-placed') };
      });
      expect(r.overlap, `${brand} ${w}`).toBe(false);
      if (r.n > 1) {
        expect(r.placed).toBe(true);
        expect(Math.max(...r.tops) - Math.min(...r.tops), `${brand} ${w}: tops level`).toBeLessThanOrEqual(1);
        // greedy: no column ends later than another by more than its tallest block
        expect(Math.max(...r.ends) - Math.min(...r.ends), `${brand} ${w}: columns end close`).toBeLessThanOrEqual(r.tallest + 1);
      }
    }
  });

  for (const brand of ['paper', 'finance', 'omni', 'acme']) {
    test(`overview ${brand}: no cut meta line and no wrapped row title in the demo`, async ({ page }, info) => {
      test.skip(narrow(info), 'beside the sidebar');
      await open(page, `brand=${brand}&route=home&theme=light`);
      const bad = await page.evaluate(() => {
        const out: string[] = [];
        for (const s of document.querySelectorAll<HTMLElement>('.ds-row__subtitle > span, .ds-row__meta-line > span')) {
          if (s.checkVisibility() && s.scrollWidth > s.clientWidth + 1) out.push(`cut: ${s.textContent}`);
        }
        for (const t of document.querySelectorAll<HTMLElement>('.ds-row__title > span:last-child')) {
          const lh = parseFloat(getComputedStyle(t).lineHeight);
          if (t.checkVisibility() && t.getBoundingClientRect().height > lh * 1.5) out.push(`wraps: ${t.textContent}`);
        }
        return out;
      });
      expect(bad).toEqual([]);
    });
  }

  test('section heads inside the box (Omni) and the top bar instead of the sidebar, content centred', async ({ page }, info) => {
    test.skip(narrow(info), 'desktop only');
    await open(page, 'brand=omni&route=home&theme=light');
    const r = await page.evaluate(() => {
      const html = document.documentElement;
      const bar = document.querySelector('.ds-sidebar')!.getBoundingClientRect();
      const content = document.querySelector('.ds-content')!.getBoundingClientRect();
      const head = [...document.querySelectorAll('.ds-section')].find((h) => h.nextElementSibling?.classList.contains('ds-group'))!;
      const group = head.nextElementSibling!;
      const cur = document.querySelector('.ds-sidebar__item[aria-current]')!;
      const [cr, cg, cb] = getComputedStyle(cur).backgroundColor.match(/\d+/g)!.map(Number);
      return {
        nav: html.dataset.dsNav, headAttr: html.dataset.dsHead,
        bar: { top: bar.top, h: bar.height, w: bar.width },
        left: content.left, right: innerWidth - content.right, cw: content.width,
        headBg: getComputedStyle(head).backgroundColor, groupBg: getComputedStyle(group).backgroundColor,
        joined: Math.abs(head.getBoundingClientRect().bottom - group.getBoundingClientRect().top),
        dark: cr + cg + cb < 200,
      };
    });
    expect(r.nav).toBe('top');
    expect(r.headAttr).toBe('inside');
    expect(r.bar.top).toBeLessThan(40);
    expect(Math.abs(r.bar.h - 64)).toBeLessThanOrEqual(1);
    expect(Math.abs(r.left - r.right), 'content centred under the bar').toBeLessThanOrEqual(1);
    if (width(info) < 2400) expect(r.cw).toBeLessThanOrEqual(width(info) >= 1920 ? 1777 : 1377);
    expect(Math.abs(r.bar.w - r.cw), 'the bar as wide as the content').toBeLessThanOrEqual(1);
    expect(r.headBg).toBe(r.groupBg);
    expect(r.joined).toBeLessThanOrEqual(1);
    expect(r.dark, 'chosen tab an ink pill').toBe(true);
  });

  test('list and detail side by side from 1024 (narrow: list 440; wide: about 1 : 1.12), the list alone below', async ({ page }, info) => {
    await open(page, 'brand=paper&route=list&theme=light');
    const wide = width(info) >= 1024;
    expect(await page.locator('.ds-split__detail').isVisible()).toBe(wide);
    if (!wide) return;
    const [list, detail] = await Promise.all([page.locator('.ds-split__list').boundingBox(), page.locator('.ds-split__detail').boundingBox()]);
    // A 440 list (Abnahme Fund 7: titles and chips whole at 1440); where that would leave the detail
    // less than half (an iPad beside the sidebar) the list gives way
    if (detail!.width > 480) expect(Math.abs(list!.width - 440), 'narrow split: a 440 list').toBeLessThanOrEqual(1);
    else expect(Math.abs(detail!.width - list!.width), 'the detail keeps at least half').toBeLessThanOrEqual(21);
    expect(await page.locator('main#main-content').evaluate((m) => m.scrollWidth <= m.clientWidth + 1), 'no side scroll').toBe(true);
    expect(await page.locator('.ds-split__list .ds-row[aria-current]').count(), 'the shown entry is marked').toBe(1);
    await open(page, 'brand=omni&route=list&theme=light');
    const [l, d] = await Promise.all([page.locator('.ds-split__list').boundingBox(), page.locator('.ds-split__detail').boundingBox()]);
    expect(d!.width / l!.width).toBeGreaterThan(1.05);
    expect(d!.width / l!.width).toBeLessThan(1.2);
  });

  test('form: 760 from the content edge on a desktop, save in the form\'s own action row (buttons by content)', async ({ page }, info) => {
    await open(page, 'brand=finance&route=form&theme=light');
    const col = await page.locator('.ds-form-col').boundingBox();
    if (narrow(info)) {
      expect(await page.locator('.ds-actionbar').isVisible()).toBe(true);
      return;
    }
    expect(col!.width).toBeLessThanOrEqual(761);
    await expect(page.locator('.ds-form-col .ds-buttonrow').getByRole('button', { name: 'Speichern' })).toBeVisible();
    expect(await page.locator('.ds-largetitle__actions .ds-btn').count(), 'one save per page').toBe(0);
  });

  test('a footer the page renders itself (PageFooter): the action bar lands in the shell foot on a phone and saves; nothing in the foot beside the sidebar', async ({ page }, info) => {
    await open(page, 'brand=finance&route=form&theme=light');
    const bar = page.locator('.app-shell-footer > .ds-actionbar');
    if (!narrow(info)) {
      expect(await bar.isVisible()).toBe(false);
      expect(await page.locator('.ds-content .ds-actionbar').count(), 'not left in the content').toBe(0);
      return;
    }
    await expect(bar).toBeVisible();
    expect(await page.locator('.ds-content .ds-actionbar').count(), 'portalled out of the content').toBe(0);
    await page.getByLabel('Name', { exact: true }).fill('Muster');
    await bar.getByRole('button', { name: 'Speichern' }).click();
    await expect(page.locator('.ds-toast').filter({ hasText: 'Gespeichert' })).toBeVisible();
    // Leaving the page takes the footer with it
    await open(page, 'brand=finance&route=home&theme=light');
    expect(await page.locator('.app-shell-footer').count()).toBe(0);
  });

  test('tabs with hrefs are routes: a nav of links, the current one aria-current="page", no tablist', async ({ page }) => {
    await open(page, 'brand=paper&route=states&theme=light');
    const nav = page.getByRole('navigation', { name: 'Ansicht' });
    await expect(nav).toBeVisible();
    expect(await nav.locator('[role="tablist"], [role="tab"]').count()).toBe(0);
    await expect(nav.locator('a.ds-tabs__tab')).toHaveCount(3);
    await expect(nav.locator('a[aria-current="page"]')).toHaveText(/Offen/);
    const under = (sel: string) => nav.locator(sel).evaluate((a) => getComputedStyle(a.querySelector('.ds-tabs__label')!, '::after').content);
    expect(await under('a[aria-current="page"]')).not.toBe('none');
    await nav.getByRole('link', { name: 'Erledigt' }).click();
    await expect(nav.locator('a[aria-current="page"]')).toHaveText('Erledigt');
    expect(await nav.locator('a').first().evaluate((a) => getComputedStyle(a).textDecorationLine)).toBe('none');
  });

  test('a table beside the sidebar, rows on a phone', async ({ page }, info) => {
    await open(page, 'brand=finance&route=list&theme=light');
    const tables = await page.locator('.ds-table').count();
    if (narrow(info)) expect(tables).toBe(0);
    else expect(tables).toBeGreaterThan(0);
  });

  test('detail actions: in the foot on a phone, at the title block beside the sidebar', async ({ page }, info) => {
    await open(page, 'brand=paper&route=detail&theme=light');
    expect(await page.locator('.ds-actionbar').isVisible()).toBe(narrow(info));
    expect(await page.locator('.ds-content .ds-hero__actions').isVisible()).toBe(!narrow(info));
  });

  test('upright tablet: a centred column, the sheet as a dialog', async ({ page }, info) => {
    test.skip(width(info) < 744 || width(info) >= 900, 'tablet upright only');
    await open(page, 'brand=paper&route=home&theme=light');
    const c = await page.$eval('.ds-content', (e) => { const r = e.getBoundingClientRect(); return { w: r.width, l: r.left, r: innerWidth - r.right }; });
    expect(c.w).toBeLessThanOrEqual(721);
    expect(Math.abs(c.l - c.r)).toBeLessThanOrEqual(1);
    await page.getByRole('button', { name: /Mehr/ }).first().click();
    await expect(page.locator('dialog[open]')).toBeVisible();
    await page.waitForTimeout(600); // the open animation slides it in
    const d = await page.locator('dialog[open]').boundingBox();
    expect(d!.y + d!.height).toBeLessThan(page.viewportSize()!.height - 16);
  });

  test('segment options sized by their words keep a finger\'s width (44 on touch, 36 with a mouse)', async ({ page }, info) => {
    for (const route of ['home', 'kit'] as const) {
      await open(page, `brand=finance&route=${route}&theme=light`);
      const r = await page.evaluate((wide) => {
        const target = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ds-target')) || 0;
        const sel = wide ? '.ds-segment__option' : ':is(.ds-segment--inline, .ds-segment--sm) .ds-segment__option';
        const w = [...document.querySelectorAll<HTMLElement>(sel)].filter((o) => o.checkVisibility()).map((o) => o.getBoundingClientRect().width);
        return { target, w };
      }, width(info) >= 744);
      expect(r.target, 'the target token').toBeGreaterThanOrEqual(36);
      for (const w of r.w) expect(w, `${route}: option width`).toBeGreaterThanOrEqual(r.target - 0.5);
      if (route === 'home') expect(r.w.length, 'the period switch at the figure').toBeGreaterThan(0);
    }
  });

  test('a full-width segment with short labels (1×, 2×, 3×, 5×) keeps a finger\'s width from 744 on', async ({ page }, info) => {
    test.skip(width(info) < 744, 'from the tablet on; a phone shares the row');
    await open(page, 'brand=finance&route=kit&theme=light');
    const r = await page.evaluate(() => {
      const target = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ds-target')) || 0;
      const seg = document.createElement('div');
      seg.className = 'ds-segment';
      seg.setAttribute('role', 'radiogroup');
      seg.setAttribute('aria-label', 'Tempo');
      seg.innerHTML = ['1×', '2×', '3×', '5×'].map((t, i) => `<button type="button" role="radio" aria-checked="${i === 0}" class="ds-segment__option"><span class="ds-segment__label">${t}</span></button>`).join('');
      document.querySelector('.app-shell-main')!.prepend(seg);
      const w = [...seg.querySelectorAll('.ds-segment__option')].map((o) => o.getBoundingClientRect().width);
      // A long label beside them still keeps its words (min-content stays the floor)
      const label = seg.querySelector<HTMLElement>('.ds-segment__label')!;
      label.textContent = 'Gut zu wissen';
      const cut = label.scrollWidth - label.clientWidth;
      seg.remove();
      return { target, w, cut };
    });
    expect(r.target, 'the target token').toBeGreaterThanOrEqual(36);
    expect(r.w).toHaveLength(4);
    for (const w of r.w) expect(w, 'option width').toBeGreaterThanOrEqual(r.target - 0.5);
    expect(r.cut, 'a long label is not cut').toBeLessThanOrEqual(0);
  });

  test('320: figures stay on one line, nothing sideways', async ({ page }, info) => {
    test.skip(width(info) > 360, 'narrow phone');
    for (const brand of BRANDS) {
      await open(page, `brand=${brand}&route=home&theme=light&text=large`);
      const r = await page.evaluate(() => ({
        over: document.documentElement.scrollWidth - innerWidth,
        values: [...document.querySelectorAll('.ds-stat__value')].map((v) => Math.round(v.getBoundingClientRect().height / parseFloat(getComputedStyle(v).lineHeight))),
      }));
      expect(r.over).toBeLessThanOrEqual(0);
      for (const v of r.values) expect(v).toBeLessThanOrEqual(1);
    }
  });
});

test.describe('figures, tables and heads', () => {
  test('an own table in .ds-table-wrap drops its data-drop columns like Table (1 below 740, 2 below 620)', async ({ page }) => {
    await open(page, 'brand=finance&route=home&theme=light');
    const shown = await page.evaluate(async () => {
      const out: Record<string, boolean[]> = {};
      for (const w of [800, 700, 600]) {
        const wrap = document.createElement('div');
        wrap.className = 'ds-table-wrap';
        wrap.style.width = `${w}px`;
        wrap.innerHTML = '<table><thead><tr><th>Titel</th><th data-drop="1">Konto</th><th data-drop="2">Kategorie</th></tr></thead><tbody><tr><td>A</td><td data-drop="1">B</td><td data-drop="2">C</td></tr></tbody></table>';
        document.querySelector('.ds-content')!.append(wrap);
        await new Promise(requestAnimationFrame);
        out[w] = [...wrap.querySelectorAll('td')].map((td) => getComputedStyle(td).display !== 'none');
        wrap.remove();
      }
      return out;
    });
    expect(shown).toEqual({ 800: [true, true, true], 700: [true, false, true], 600: [true, false, false] });
  });
  test('finance month beside the sidebar: one presentation (tables only), the same unit everywhere; hover an inset rounded surface like a row', async ({ page }, info) => {
    test.skip(narrow(info), 'tables beside the sidebar');
    await open(page, 'brand=finance&route=list&theme=light');
    const r = await page.evaluate(() => ({
      tables: document.querySelectorAll('.ds-content .ds-table').length,
      // the month itself (a side column beside it may hold groups: categories, accounts)
      groups: document.querySelectorAll('.ds-content .ds-group:not(.ds-layout__aside .ds-group)').length,
      noUnit: [...document.querySelectorAll('.ds-content .ds-table td[data-num] .ds-amount, .ds-monthhead__side .ds-amount')].filter((a) => !a.querySelector('.ds-amount__unit')).length,
    }));
    expect(r.tables).toBeGreaterThan(1);
    expect(r.groups).toBe(0);
    expect(r.noUnit, 'every amount with its unit').toBe(0);
    if (touch(info)) return; // hover is for a mouse
    const row = page.locator('.ds-table tbody tr[data-clickable]').first();
    await row.hover();
    const h = await row.evaluate((tr) => {
      const wrap = tr.closest('.ds-table-wrap')!.getBoundingClientRect();
      const cell = (td: Element) => { const cs = getComputedStyle(td, '::after'); const b = td.getBoundingClientRect(); return { l: b.left + parseFloat(cs.left), r: b.right - parseFloat(cs.right), t: b.top + parseFloat(cs.top), rowTop: b.top, bg: cs.backgroundColor, radius: cs.borderTopLeftRadius, radiusR: cs.borderTopRightRadius }; };
      return { wrap: { l: wrap.left, r: wrap.right }, first: cell(tr.firstElementChild!), last: cell(tr.lastElementChild!) };
    });
    expect(h.first.bg).not.toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
    expect(h.first.l - h.wrap.l, 'inset from the box side').toBeGreaterThanOrEqual(3);
    expect(h.wrap.r - h.last.r, 'inset from the box side').toBeGreaterThanOrEqual(3);
    expect(h.first.t - h.first.rowTop, 'inset from the row line').toBeGreaterThanOrEqual(1);
    expect(parseFloat(h.first.radius)).toBeGreaterThan(0);
    expect(parseFloat(h.last.radiusR)).toBeGreaterThan(0);
  });

  test('finance overview: the period ends on the amount edge with the section heads; the spark keeps its end dot inside', async ({ page }, info) => {
    await open(page, 'brand=finance&route=home&theme=light');
    const r = await page.evaluate(() => {
      const seg = document.querySelector('.ds-figure__head .ds-segment--inline')!.getBoundingClientRect().right;
      // the rightmost head (account groups stand in columns on a wide screen)
      const head = Math.max(...[...document.querySelectorAll('.ds-layout__main .ds-section__end')].map((e) => e.getBoundingClientRect().right));
      return { seg, head };
    });
    if (width(info) >= 400) expect(Math.abs(r.seg - r.head), 'one right edge').toBeLessThanOrEqual(1.5); // a small phone stacks the period under the figure
    await open(page, 'brand=finance&route=kit&theme=light');
    const sparks = await page.evaluate(() => [...document.querySelectorAll('.ds-spark')].flatMap((el) => {
      const dot = el.querySelector('.ds-spark__dot');
      if (!dot || !el.checkVisibility()) return [];
      const ring = parseFloat(getComputedStyle(dot).boxShadow.match(/0px 0px 0px ([\d.]+)px/)?.[1] ?? '0');
      return [{ spark: el.getBoundingClientRect().right, dot: dot.getBoundingClientRect().right + ring }];
    }));
    expect(sparks.length).toBeGreaterThan(0);
    for (const s of sparks) expect(s.dot, 'end dot and ring inside the spark').toBeLessThanOrEqual(s.spark + 0.5);
  });

  test('finance detail: the fold chevron after the title (title on the box edge), the side column from the title, the hero amount in ink', async ({ page }, info) => {
    await open(page, 'brand=finance&route=detail&theme=light');
    const r = await page.evaluate(() => {
      const fold = document.querySelector('.ds-section__fold')!;
      const range = document.createRange();
      range.selectNodeContents(fold.querySelector('span')!);
      const probe = document.createElement('div');
      probe.style.cssText = 'color:var(--ds-color-text)';
      document.body.append(probe);
      const ink = getComputedStyle(probe).color;
      probe.remove();
      return {
        title: range.getBoundingClientRect().left, chev: fold.querySelector('svg')!.getBoundingClientRect().left,
        group: document.querySelector('#lab-fin-rows .ds-group')!.getBoundingClientRect().left,
        hero: document.querySelector('.ds-hero')!.getBoundingClientRect().top,
        aside: document.querySelector('.ds-layout__aside')!.getBoundingClientRect(),
        main: document.querySelector('.ds-layout__main')!.getBoundingClientRect(),
        amount: getComputedStyle(document.querySelector('.ds-hero__value .ds-amount')!).color, ink,
      };
    });
    expect(Math.abs(r.title - r.group), 'section title on the box edge').toBeLessThanOrEqual(1);
    expect(r.chev).toBeGreaterThan(r.title);
    expect(r.amount).toBe(r.ink);
    if (r.aside.left > r.main.right) expect(Math.abs(r.aside.top - r.hero), 'side column starts with the title block').toBeLessThanOrEqual(1);
  });

  test('stat labels never hyphenate; sub-lines keep their first part whole', async ({ page }) => {
    await open(page, 'brand=paper&route=home&theme=light');
    const r = await page.evaluate(() => ({
      hyphens: [...document.querySelectorAll('.ds-stat__label')].map((l) => getComputedStyle(l).hyphens),
      // a leading date is short and must stay whole; a long sender may be cut on a phone
      cut: [...document.querySelectorAll<HTMLElement>('.ds-row__subtitle > span:first-child')].filter((s) => /^\d/.test(s.textContent ?? '') && s.checkVisibility() && s.scrollWidth > s.clientWidth + 1).map((s) => s.textContent),
    }));
    for (const h of r.hyphens) expect(h).toBe('manual');
    expect(r.cut).toEqual([]);
  });

  test('320: a row title wraps (three lines) before it is cut', async ({ page }, info) => {
    test.skip(width(info) >= 360, 'narrow phone');
    await open(page, 'brand=paper&route=home&theme=light');
    const cut = await page.$$eval('.ds-cols .ds-row__title > span:last-child', (ts) => ts.filter((t) => t.scrollHeight > t.clientHeight + 1).map((t) => t.textContent));
    expect(cut).toEqual([]);
  });
});

test.describe('behaviour', () => {
  // Playwright's WebKit on Linux paints no live ::view-transition-new() of a named element (only the
  // old images), so it shows neither the page's nor the shell's new state and cannot judge this.
  test('text actions side by side: 16 text to text, their surfaces 8 apart, the first on the text edge (320 wraps too); audit ds-action-gap', async ({ page }, info) => {
    for (const width of [info.project.use.viewport!.width, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await open(page, 'brand=paper&route=home&theme=light');
      const acts = page.locator('.ds-row-actions').first();
      await acts.scrollIntoViewIfNeeded();
      const g = await acts.evaluate((el) => {
        const [a, b] = [...el.querySelectorAll<HTMLElement>('.ds-textaction')];
        const text = (x: Element) => { const r = document.createRange(); r.selectNodeContents(x.querySelector('span')!); return r.getBoundingClientRect(); };
        const ra = a!.getBoundingClientRect(), rb = b!.getBoundingClientRect();
        const title = el.closest('li')!.querySelector('.ds-row__title span')!.getBoundingClientRect();
        const sameLine = Math.abs(ra.top - rb.top) < 2;
        return { sameLine, textGap: text(b!).left - text(a!).right, boxGap: rb.left - ra.right, firstText: text(a!).left, title: title.left, vGap: rb.top - ra.bottom };
      });
      expect(Math.abs(g.firstText - g.title), 'the first action starts on the title edge').toBeLessThanOrEqual(1);
      if (g.sameLine) {
        expect(g.textGap).toBeGreaterThanOrEqual(16);
        expect(g.boxGap).toBeGreaterThanOrEqual(8);
      } else expect(g.vGap, 'wrapped: the targets do not overlap').toBeGreaterThanOrEqual(0);
      expect((await auditPage(page, designAudit({ axe: false, skip: ['layout-shift', 'tap-target'] }))).filter((f) => f.check === 'ds-action-gap')).toEqual([]);
    }
    await page.setViewportSize(info.project.use.viewport!);
    await open(page, 'brand=paper&route=home&theme=light');
    await page.addStyleTag({ content: '.ds-row-actions { column-gap: 2px !important; } .ds-row-actions > .ds-textaction { margin-inline: 0 !important; padding-inline: 4px !important; }' });
    const found = (await auditPage(page, designAudit({ axe: false, skip: ['layout-shift', 'tap-target'] }))).filter((f) => f.check === 'ds-action-gap');
    expect(found.length, 'actions glued together are found').toBeGreaterThan(0);
  });

  test('a row lead keeps the same air to the hover surface at the side as above (calendar leaf, page preview, 40 chips); audit ds-lead-air', async ({ page }) => {
    for (const brand of ['paper', 'omni']) {
      await open(page, `brand=${brand}&route=home&theme=light`);
      const row = page.locator('.ds-group > li:has(.ds-datelead, .ds-ichip) > .ds-row').first();
      await row.hover();
      const air = await row.evaluate((el) => {
        const li = el.parentElement!;
        const lead = el.querySelector(':scope > .ds-row__lead > :first-child')!.getBoundingClientRect();
        const box = li.getBoundingClientRect();
        const a = getComputedStyle(li, '::after');
        return { left: lead.left - box.left - parseFloat(a.left), top: lead.top - box.top - parseFloat(a.top), bg: a.backgroundColor, hover: matchMedia('(hover: hover)').matches };
      });
      if (air.hover) expect(air.bg, `${brand}: the hover surface shows`).not.toBe('rgba(0, 0, 0, 0)');
      expect(Math.abs(air.left - air.top), `${brand}: air ${air.left} at the side, ${air.top} above`).toBeLessThanOrEqual(2);
      expect((await auditPage(page, designAudit({ axe: false, skip: ['layout-shift', 'tap-target'] }))).filter((f) => f.check === 'ds-lead-air')).toEqual([]);
    }
    await page.addStyleTag({ content: '.ds-group > li { --ds-hover-inset: 0px !important; }' });
    const found = (await auditPage(page, designAudit({ axe: false, skip: ['layout-shift', 'tap-target'] }))).filter((f) => f.check === 'ds-lead-air');
    expect(found.length, 'a surface pushed to the edge is found').toBeGreaterThan(0);
  });

  test('the shell is styled by attributes, never by :has() on the document or the shell; a sheet marks <html>', async ({ page }, info) => {
    await open(page, 'brand=paper&route=home&theme=light&bar=docked');
    const state = await page.evaluate(() => {
      const shellHas = /(?:^|[\s>+~,(])(?:html|:root|body|\.app-shell[\w-]*)(?:[.#[:][^\s>+~,{]*?)?:has\(/;
      const found: string[] = [];
      const walk = (rules: CSSRuleList) => {
        for (const r of Array.from(rules)) {
          if (r instanceof CSSStyleRule && shellHas.test(` ${r.selectorText}`)) found.push(r.selectorText);
          if ('cssRules' in r && (r as CSSGroupingRule).cssRules) walk((r as CSSGroupingRule).cssRules);
        }
      };
      for (const sheet of Array.from(document.styleSheets)) walk(sheet.cssRules);
      const column = document.querySelector('.app-shell-column')!;
      return { found, dock: column.getAttribute('data-dock'), nav: column.hasAttribute('data-nav'), sidebar: document.querySelector('.app-shell')!.hasAttribute('data-sidebar') };
    });
    expect(state.found, 'no :has() on html, :root, body or .app-shell*').toEqual([]);
    expect(state.nav).toBe(true);
    expect(state.sidebar).toBe(true);
    const wide = (info.project.use.viewport?.width ?? 0) >= 900;
    // The tab bar is rendered on every width (hidden from 900) and names its style on the column
    expect(state.dock, 'TabBar marks the column').toBe('docked');
    if (wide) return;
    await open(page, 'brand=paper&route=sheets&theme=light');
    expect(await page.evaluate(() => document.documentElement.hasAttribute('data-sheet-open'))).toBe(false);
    await page.locator('.ds-row', { hasText: 'Kleines Sheet' }).first().click();
    await expect(page.locator('html')).toHaveAttribute('data-sheet-open', '');
    await page.getByRole('button', { name: 'Schliessen' }).click();
    await expect(page.locator('html')).not.toHaveAttribute('data-sheet-open', '');
  });

  test('a page change in a view transition: the shell stays above the named page, shows the new state at once, no second title', async ({ page }, info) => {
    test.skip(info.project.use.browserName === 'webkit', 'WebKit (Linux build) paints no named new snapshots');
    // Chromium judges both shells: its own width (sidebar) and a phone (dock)
    for (const size of [info.project.use.viewport!, { width: 402, height: 874 }]) {
    await page.setViewportSize(size);
    const phone = size.width < 900;
    await open(page, 'brand=paper&route=home&theme=light&bar=docked&vt=page');
    const ok = await page.evaluate(() => typeof document.startViewTransition === 'function' && CSS.supports('selector(:active-view-transition)'));
    test.skip(!ok, 'no view transitions here');
    const shell = phone ? '.app-shell-nav' : '.app-shell > .ds-sidebar';
    const regions = async () => {
      // The nav (dock or sidebar) and the head (the large title with the band over it)
      const boxes = await page.evaluate((sel) => [sel, '.ds-largetitle'].map((s) => {
        const r = document.querySelector(s)!.getBoundingClientRect();
        return { x: Math.round(r.x) + 1, y: Math.round(r.y) + 1, width: Math.round(r.width) - 2, height: Math.round(r.height) - 2 };
      }), shell);
      return Promise.all(boxes.map((clip) => page.screenshot({ clip, animations: 'allow' })));
    };
    await page.locator(phone ? '.ds-dock .ds-tab' : '.ds-sidebar__item').nth(1).click();
    // Hold the transition in its middle
    await page.waitForFunction(() => document.getAnimations().some((a) => (a.effect as KeyframeEffect | null)?.pseudoElement?.startsWith('::view-transition')));
    const mid = await page.evaluate((sel) => {
      // Hold the view transition; shell motion of its own (the sliding tab mark) runs to its end
      for (const a of document.getAnimations()) {
        if ((a.effect as KeyframeEffect | null)?.pseudoElement?.startsWith('::view-transition')) { a.pause(); a.currentTime = 120; } else a.finish();
      }
      const html = document.documentElement;
      const name = (s: string) => getComputedStyle(document.querySelector(s)!).viewTransitionName;
      return {
        active: html.matches(':active-view-transition'),
        names: [name(sel), name('.app-shell-column > .ds-topbar'), name('.ds-largetitle')],
        oldShown: ['ds-nav', 'ds-sidebar', 'ds-topbar', 'ds-title'].map((n) => getComputedStyle(html, `::view-transition-old(${n})`).display),
        page: name('.app-shell-main > .ds-content'),
      };
    }, shell);
    expect(mid.active).toBe(true);
    expect(mid.names).toEqual([phone ? 'ds-nav' : 'ds-sidebar', 'ds-topbar', 'ds-title']);
    expect(mid.page, 'the page named as an app names it').toBe('lab-page');
    expect(mid.oldShown, 'the old shell is not shown').toEqual(['none', 'none', 'none', 'none']);
    const during = await regions();
    await page.evaluate(() => { for (const a of document.getAnimations()) a.finish(); });
    await page.waitForFunction(() => !document.documentElement.matches(':active-view-transition'));
    await page.waitForTimeout(150);
    const after = await regions();
    // Share of pixels that differ (anti-aliasing aside): 0 when the shell shows its new state alone
    const differ = (a: Shot, b: Shot) => page.evaluate(async ([x, y]) => {
      const load = async (d: string) => { const i = new Image(); i.src = `data:image/png;base64,${d}`; await i.decode(); return i; };
      const [i1, i2] = await Promise.all([load(x), load(y)]);
      const px = (i: HTMLImageElement) => { const c = new OffscreenCanvas(i.width, i.height); const g = c.getContext('2d')!; g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; };
      const [p1, p2] = [px(i1), px(i2)];
      let n = 0;
      for (let k = 0; k < p1.length; k += 4) if (Math.abs(p1[k]! - p2[k]!) + Math.abs(p1[k + 1]! - p2[k + 1]!) + Math.abs(p1[k + 2]! - p2[k + 2]!) > 48) n++;
      return n / (p1.length / 4);
    }, [a.toString('base64'), b.toString('base64')] as const);
    expect(await differ(during[0]!, after[0]!), 'the nav shows its new state, opaque over the page').toBeLessThan(0.002);
    expect(await differ(during[1]!, after[1]!), 'the head shows its new title only').toBeLessThan(0.002);
    }
  });

  test('page changes are short (≤ 200 ms) and a switch inside a page starts none: the chosen label stays visible', async ({ page }, info) => {
    await open(page, 'brand=paper&route=home&theme=light&bar=docked&vt=page');
    const ok = await page.evaluate(() => typeof document.startViewTransition === 'function' && CSS.supports('selector(:active-view-transition)'));
    // A tab cross-fades only with a mouse outside WebKit (motion transitionMode); elsewhere it
    // switches at once (e2e/transitions.spec.ts).
    test.skip(!ok || Boolean(info.project.use.hasTouch) || info.project.use.browserName === 'webkit', 'no cross-fade for a tab here');
    const vtLongest = () => page.evaluate(() => Math.max(0, ...document.getAnimations()
      .filter((a) => (a.effect as KeyframeEffect | null)?.pseudoElement?.startsWith('::view-transition'))
      .map((a) => Number(a.effect!.getComputedTiming().endTime))));
    const nav = page.locator('.ds-dock .ds-tab, .ds-sidebar__item').filter({ visible: true });
    await nav.nth(1).click();
    await page.waitForFunction(() => document.getAnimations().some((a) => (a.effect as KeyframeEffect | null)?.pseudoElement?.startsWith('::view-transition')));
    expect(await vtLongest(), 'the longest part of a tab change (ms)').toBeLessThanOrEqual(200);
    await page.waitForFunction(() => !document.documentElement.matches(':active-view-transition'));
    // Inside a page: route tabs and a segment switch at once
    await open(page, 'brand=paper&route=states&theme=light&vt=page');
    const tabs = page.getByRole('navigation', { name: 'Ansicht' });
    await tabs.getByRole('link', { name: 'Archiv' }).click();
    expect(await page.evaluate(() => document.documentElement.matches(':active-view-transition')), 'no transition inside a page').toBe(false);
    const label = await tabs.locator('a[aria-current="page"]').evaluate((a) => ({ text: a.textContent, opacity: getComputedStyle(a).opacity, color: getComputedStyle(a).color }));
    expect(label.text).toBe('Archiv');
    expect(label.opacity).toBe('1');
    expect(label.color).not.toBe('rgba(0, 0, 0, 0)');
  });

  test('docked tab bar: the mark slides to the new tab (transform only) and ends on its centre', async ({ page }, info) => {
    test.skip(!narrow(info), 'the tab bar');
    await open(page, 'brand=paper&route=home&theme=light&bar=docked&tabaccent=on');
    const mark = page.locator('.ds-tabbar__mark');
    await expect(mark).toHaveCount(1);
    const centre = () => page.evaluate(() => {
      const m = document.querySelector('.ds-tabbar__mark')!.getBoundingClientRect();
      const t = document.querySelector('.ds-dock .ds-tab[aria-current]')!.getBoundingClientRect();
      return { mark: (m.left + m.right) / 2, tab: (t.left + t.right) / 2, top: Math.round(m.top - t.top) };
    });
    const start = await centre();
    expect(Math.abs(start.mark - start.tab)).toBeLessThanOrEqual(1);
    await page.locator('.ds-dock .ds-tab').filter({ hasText: 'Ablage' }).click();
    const props = await page.evaluate(() => document.querySelector('.ds-tabbar__mark')!.getAnimations().map((a) => (a as CSSTransition).transitionProperty));
    if (props.length) expect(props.every((p) => p === 'transform'), 'only transform moves').toBe(true);
    await page.waitForFunction(() => document.querySelector('.ds-tabbar__mark')!.getAnimations().length === 0);
    const end = await centre();
    expect(Math.abs(end.mark - end.tab), 'the mark on the new tab').toBeLessThanOrEqual(1);
    expect(end.top, 'at the top of the tab').toBe(0);
  });

  test('a toast fades out before it goes', async ({ page }) => {
    await open(page, 'brand=finance&route=home&theme=light');
    await page.locator('.ds-textaction', { hasText: 'Alle gelesen' }).first().click();
    await expect(page.locator('.ds-toast')).toHaveCount(1);
    // The leave phase is short: catch it in the page the moment the toast is marked.
    const leaving = await page.evaluate(() => new Promise<{ name: string; running: number; hidden: string | null } | null>((res) => {
      const mo = new MutationObserver(() => {
        const t = document.querySelector('.ds-toast[data-leaving]');
        if (!t) return;
        mo.disconnect();
        res({ name: t.getAnimations().map((a) => (a as CSSTransition).transitionProperty).sort().join(), running: t.getAnimations().length, hidden: t.getAttribute('aria-hidden') });
      });
      mo.observe(document.body, { subtree: true, childList: true, attributes: true });
      setTimeout(() => res(null), 8000);
    }));
    expect(leaving, 'a dismissed toast stays for its exit').not.toBeNull();
    expect(leaving!.name, 'fading').toBe('opacity,transform');
    expect(leaving!.running).toBeGreaterThan(0);
    expect(leaving!.hidden).toBe('true');
    await expect(page.locator('.ds-toast')).toHaveCount(0, { timeout: 3000 });
  });

  test('the large title follows after detail and back (callback ref)', async ({ page }) => {
    await open(page, 'brand=paper&route=list&theme=light');
    await page.evaluate(() => { const u = new URL(location.href); u.searchParams.set('route', 'detail'); history.pushState(null, '', u); dispatchEvent(new PopStateEvent('popstate')); });
    await page.waitForSelector('.ds-hero');
    await page.goBack();
    await page.waitForSelector('.ds-largetitle');
    const main = page.locator('.app-shell-main');
    await main.evaluate((m) => m.scrollTo(0, 600));
    await expect(page.locator('.ds-topbar')).toHaveAttribute('data-collapsed', '');
    await main.evaluate((m) => m.scrollTo(0, 0));
    await expect(page.locator('.ds-topbar')).not.toHaveAttribute('data-collapsed', '');
  });

  test('browser back closes the More sheet', async ({ page }, info) => {
    test.skip(!narrow(info), 'More is a tab on a phone');
    await open(page, 'brand=paper&route=home&theme=light');
    await page.locator('.ds-tab', { hasText: 'Ablage' }).click();
    await page.locator('.ds-tab--more').click();
    await expect(page.locator('dialog[open]')).toBeVisible();
    await page.goBack();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });

  test('a long swipe commits the first action; an open row closes on a tap elsewhere', async ({ page }, info) => {
    test.skip(!touch(info), 'touch only');
    await open(page, 'brand=paper&route=list&theme=light');
    const swipe = (dx: number) => page.evaluate(async (dx) => {
      const li = document.querySelector('.ds-li--swipe') as HTMLElement;
      const r = li.getBoundingClientRect();
      const y = r.top + r.height / 2; const x0 = r.left + r.width * 0.8;
      const ev = (type: string, x: number) => li.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, isPrimary: true }));
      ev('pointerdown', x0);
      for (let i = 1; i <= 10; i++) { ev('pointermove', x0 + (dx * i) / 10); await new Promise((r) => setTimeout(r, 16)); }
      await new Promise((r) => setTimeout(r, 120));
      ev('pointerup', x0 + dx);
    }, dx);
    await swipe(-90);
    await expect(page.locator('.ds-li--swipe').first()).toHaveAttribute('data-open', '');
    await page.locator('.ds-largetitle h1').dispatchEvent('pointerdown', { pointerType: 'touch' });
    await expect(page.locator('.ds-li--swipe').first()).not.toHaveAttribute('data-open', '');
    await swipe(-(width(info) * 0.85));
    await expect(page.locator('.ds-toast')).toBeVisible();
  });
});
