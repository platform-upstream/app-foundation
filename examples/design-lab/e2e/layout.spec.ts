// Layout rules of the design language over the device matrix (one test per visible rule): one right
// edge per page, lead and text edges, separators, the inset hover, control heights, section heads,
// one button kind per level, box over page, layers against a preflight, the kit's dark preview in
// the build, the docked tab bar, the desktop column, split view, table, the upright tablet, 320.
import { expect, test, type Page, type TestInfo } from '@playwright/test';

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

  test('views: a segment on a phone, text tabs beside the sidebar; the period inline at the figure', async ({ page }, info) => {
    await open(page, 'brand=finance&route=home&theme=light');
    const switcher = await page.evaluate(() => (document.querySelector('.ds-content > .ds-segment') ? 'segment' : document.querySelector('.ds-content > .ds-tabs-wrap') ? 'tabs' : 'none'));
    expect(switcher).toBe(narrow(info) ? 'segment' : 'tabs');
    const inline = await page.locator('.ds-figure__head .ds-segment--inline').boundingBox();
    const head = await page.locator('.ds-figure__head').boundingBox();
    expect(inline!.width).toBeLessThan(head!.width);
  });
});

test.describe('colour', () => {
  for (const brand of BRANDS) for (const theme of ['light', 'dark'] as const) {
    test(`${brand} ${theme}: the box is lighter than the page (ΔL* ≥ ${theme === 'light' ? 2.5 : 5})`, async ({ page }) => {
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
      expect(gap).toBeGreaterThanOrEqual(theme === 'light' ? 2.5 : 5);
    });
  }

  test('the kit shows a dark preview inside a light page (light-dark kept in the build)', async ({ page }) => {
    await open(page, 'brand=paper&route=kit&theme=light');
    const bg = await page.$eval('.ds-kit-mode[data-theme="dark"]', (e) => getComputedStyle(e).backgroundColor);
    const [r, g, b] = bg.match(/\d+/g)!.map(Number);
    expect(r + g + b).toBeLessThan(120);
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
            const ring = parseFloat(getComputedStyle(b).boxShadow.match(/0px 0px 0px ([\d.]+)px/)?.[1] ?? '0');
            return { left: b.getBoundingClientRect().left - ring, stroke: icon.left + (icon.width * 22) / 24 };
          });
          return { style: dock.getAttribute('data-style'), bg, labels, firstLeft: tabs[0].getBoundingClientRect().left, lastRight: last.right, vw: innerWidth, icon: first, counts };
        });
        expect(r.style).toBe('docked');
        expect(r.bg).toMatch(/^rgb\(/); // opaque, not rgba
        for (const l of r.labels) { expect(l.s, 'label not cut').toBeLessThanOrEqual(l.c + 1); expect(l.size).toBeGreaterThanOrEqual(11); }
        expect(r.firstLeft).toBeGreaterThanOrEqual(8);
        expect(r.vw - r.lastRight).toBeGreaterThanOrEqual(8);
        for (const c of r.counts) expect(c.left, 'count beside the icon, not on a stroke').toBeGreaterThanOrEqual(c.stroke - 0.5);
      }
    });
  }
});

test.describe('layout', () => {
  test('desktop: content on the sidebar edge (A = sidebar + page pad), at most 1360 wide, the title on A', async ({ page }, info) => {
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
    expect(Math.abs(r.cl - r.side)).toBeLessThanOrEqual(1);
    expect(Math.abs(r.first - (r.side + r.pad)), 'content edge A').toBeLessThanOrEqual(1);
    expect(Math.abs(r.first - r.h1), 'the title on A').toBeLessThanOrEqual(1);
    expect(r.pad).toBe(width(info) < 1240 ? 24 : width(info) >= 1600 ? 40 : 32);
    expect(r.inner).toBeLessThanOrEqual(1361);
  });

  test('desktop sidebar: every destination an entry, no More button, a profile row; the chosen entry white with a hairline, counts sized to the number', async ({ page }, info) => {
    test.skip(narrow(info), 'desktop only');
    await open(page, 'brand=paper&route=home&theme=light');
    const r = await page.evaluate(() => {
      const side = document.querySelector('.ds-sidebar')!;
      const cur = side.querySelector('.ds-sidebar__item[aria-current]')!;
      const probe = document.createElement('div');
      probe.style.cssText = 'background:var(--ds-color-bg-surface)';
      document.body.append(probe);
      const surface = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return {
        more: [...side.querySelectorAll('button')].some((b) => /Mehr/.test(b.textContent ?? '')),
        items: side.querySelectorAll('.ds-sidebar__item').length,
        profile: !!side.querySelector('.ds-sidebar__profile'),
        bg: getComputedStyle(cur).backgroundColor, surface, ring: getComputedStyle(cur).boxShadow,
        counts: [...side.querySelectorAll('.ds-sidebar__count')].map((c) => c.getBoundingClientRect().width),
      };
    });
    expect(r.more, 'no More button').toBe(false);
    expect(r.items).toBeGreaterThanOrEqual(10);
    expect(r.profile).toBe(true);
    expect(r.bg).toBe(r.surface);
    expect(r.ring).toMatch(/0px 0px 0px/);
    for (const w of r.counts) expect(w, 'count is a small pill, not stretched').toBeLessThan(40);
  });

  test('overview: a 360 side column beside the main once the main keeps a 420 column (content >= 800), else below', async ({ page }, info) => {
    for (const brand of ['paper', 'finance'] as const) {
      await open(page, `brand=${brand}&route=home&theme=light`);
      const r = await page.evaluate(() => {
        const main = document.querySelector('.ds-layout__main')!.getBoundingClientRect();
        const aside = document.querySelector('.ds-layout__aside')!.getBoundingClientRect();
        const c = document.querySelector('.ds-content') as HTMLElement;
        const cs = getComputedStyle(c);
        const inner = c.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const v = (n: string) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(n));
        return { inner, sum: v('--ds-cols-min') + v('--ds-gutter') + v('--ds-aside-w'), main: { l: main.left, r: main.right, t: main.top, b: main.bottom }, aside: { l: aside.left, w: aside.width, t: aside.top } };
      });
      // The container query's 800 is the token sum (gutter 20 below 1600; at 1600+ the content is far wider)
      if (r.inner < 1000) expect(r.sum, 'cols-min + gutter + aside = 800').toBe(800);
      if (width(info) >= 1024 && r.inner >= 800) {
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
    test(`overview ${brand}: every section head keeps --ds-section-to-group to its box, with or without an action`, async ({ page }) => {
      await open(page, `brand=${brand}&route=home&theme=light`);
      const r = await page.evaluate(() => {
        const want = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ds-section-to-group'));
        const gaps: [string, number][] = [];
        for (const h of document.querySelectorAll<HTMLElement>('.ds-section')) {
          const next = h.nextElementSibling as HTMLElement | null;
          if (!h.checkVisibility() || !next?.matches('.ds-group, .ds-kv')) continue;
          // A head inside the box (Omni desktop) joins it: gap 0
          const inside = getComputedStyle(h).backgroundColor !== 'rgba(0, 0, 0, 0)';
          gaps.push([h.textContent ?? '', next.getBoundingClientRect().top - h.getBoundingClientRect().bottom - (inside ? 0 : want)]);
        }
        return gaps.filter(([, d]) => Math.abs(d) > 1);
      });
      expect(r).toEqual([]);
    });
  }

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
    expect(r.cw).toBeLessThanOrEqual(1377);
    expect(Math.abs(r.bar.w - r.cw), 'the bar as wide as the content').toBeLessThanOrEqual(1);
    expect(r.headBg).toBe(r.groupBg);
    expect(r.joined).toBeLessThanOrEqual(1);
    expect(r.dark, 'chosen tab an ink pill').toBe(true);
  });

  test('list and detail side by side from 1024 (narrow: list 380; wide: about 1 : 1.12), the list alone below', async ({ page }, info) => {
    await open(page, 'brand=paper&route=list&theme=light');
    const wide = width(info) >= 1024;
    expect(await page.locator('.ds-split__detail').isVisible()).toBe(wide);
    if (!wide) return;
    const [list, detail] = await Promise.all([page.locator('.ds-split__list').boundingBox(), page.locator('.ds-split__detail').boundingBox()]);
    // A 380 list; where that would leave the detail less than half (a 1024 iPad beside the sidebar) the list gives way
    if (detail!.width > 480) expect(Math.abs(list!.width - 380), 'narrow split: a 380 list').toBeLessThanOrEqual(1);
    else expect(Math.abs(detail!.width - list!.width), 'the detail keeps at least half').toBeLessThanOrEqual(21);
    expect(await page.locator('main#main-content').evaluate((m) => m.scrollWidth <= m.clientWidth + 1), 'no side scroll').toBe(true);
    expect(await page.locator('.ds-split__list .ds-row[aria-current]').count(), 'the shown entry is marked').toBe(1);
    await open(page, 'brand=omni&route=list&theme=light');
    const [l, d] = await Promise.all([page.locator('.ds-split__list').boundingBox(), page.locator('.ds-split__detail').boundingBox()]);
    expect(d!.width / l!.width).toBeGreaterThan(1.05);
    expect(d!.width / l!.width).toBeLessThan(1.2);
  });

  test('form: 760 from the content edge on a desktop, save in the page head', async ({ page }, info) => {
    await open(page, 'brand=finance&route=form&theme=light');
    const col = await page.locator('.ds-form-col').boundingBox();
    if (narrow(info)) {
      expect(await page.locator('.ds-actionbar').isVisible()).toBe(true);
      return;
    }
    expect(col!.width).toBeLessThanOrEqual(761);
    await expect(page.locator('.ds-largetitle__actions').getByRole('button', { name: 'Speichern' })).toBeVisible();
  });

  test('a table beside the sidebar, rows on a phone', async ({ page }, info) => {
    await open(page, 'brand=finance&route=list&theme=light');
    expect(await page.locator('.ds-table').count()).toBe(narrow(info) ? 0 : 1);
  });

  test('detail actions: in the foot on a phone, in the head beside the sidebar', async ({ page }, info) => {
    await open(page, 'brand=paper&route=detail&theme=light');
    expect(await page.locator('.ds-actionbar').isVisible()).toBe(narrow(info));
    expect(await page.locator('.ds-topbar__tools').isVisible()).toBe(!narrow(info));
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

test.describe('behaviour', () => {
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
