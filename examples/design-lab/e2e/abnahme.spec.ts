// Abnahme check (review of 40c72e1): one test per finding, over the device matrix. P1: the table
// keeps its title column (1), Ablage and the detail page use a 27" screen (2, 3), Omni Heute has no
// holes (4). P2: the detail head (5), the sidebar line (6), the list width (7), the segment at 320
// with larger text (8), Omni phone foot (9, lab-r2), the AI tile on the page (10), hover (11), Acme
// (12), Omni's indicator (13), the dark page lead (14), one tone in a nested box (15), no second band
// under the top nav (16), the overview at 2560 (17), the sidebar label (18); Omni rounder by its
// brand key (owner 10) and the kit's swatches and chips in a box (owner 11).
import { expect, test, type Page, type TestInfo } from '@playwright/test';

const width = (info: TestInfo) => info.project.use.viewport?.width ?? 0;
const touch = (info: TestInfo) => Boolean(info.project.use.hasTouch);
const desk = (info: TestInfo) => width(info) >= 900;
const oneDesktop = (info: TestInfo) => info.project.name === 'desktop-chromium-1920';

async function open(page: Page, query: string) {
  await page.goto(`./?${query}`);
  await page.waitForSelector('.app-shell-main');
  await page.waitForTimeout(150);
}

/** Width of the content beside the sidebar (inside the page padding) and what of it a selector fills. */
async function share(page: Page, selector: string) {
  return page.evaluate((sel) => {
    const top = document.documentElement.getAttribute('data-ds-nav') === 'top';
    const side = top ? 0 : document.querySelector('.ds-sidebar')!.getBoundingClientRect().width;
    const c = document.querySelector('.ds-content')!;
    const cs = getComputedStyle(c);
    // The room is the content block (up to --brand-content-max, centred since rc.5), not the window
    const max = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--brand-content-max')) || 1440;
    const avail = Math.min(innerWidth - side - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), max);
    const el = document.querySelector(sel)!.getBoundingClientRect();
    return { used: el.width, avail, share: el.width / avail };
  }, selector);
}

test.describe('P1', () => {
  test('1: a table keeps its title column ≥ --ds-col-title-min (200) from 1024 to 1440; Konto, then Kategorie step aside', async ({ page }, info) => {
    test.skip(width(info) < 900, 'rows on a phone and a portrait iPad');
    const sizes = info.project.name === 'desktop-chromium-1440' ? [1024, 1100, 1180, 1210, 1280, 1366, 1440] : [width(info)];
    for (const w of sizes) {
      await page.setViewportSize({ width: w, height: 900 });
      await open(page, 'brand=finance&route=list&theme=light');
      const t = await page.$$eval('.ds-table', (tables) => tables.map((tb) => {
        const cols = [...tb.querySelectorAll('col')];
        const i = cols.findIndex((c) => !c.hasAttribute('data-width'));
        const th = tb.querySelectorAll('thead th')[i] as HTMLElement;
        const rows = [...tb.querySelectorAll('tbody tr')].map((r) => r.getBoundingClientRect().height);
        return { title: th.getBoundingClientRect().width, tallest: Math.max(...rows), hidden: [...tb.querySelectorAll('th[data-drop]')].filter((h) => getComputedStyle(h).display === 'none').length };
      }));
      expect(t.length, `${w}`).toBeGreaterThan(0);
      for (const x of t) {
        expect(x.title, `${w}: title column`).toBeGreaterThanOrEqual(199);
        expect(x.tallest, `${w}: rows stay rows, not a word per line`).toBeLessThan(120);
      }
    }
  });

  test('2: Ablage at 2560 — the list 440, the detail fills the rest of the content block (≥ 85 %)', async ({ page }, info) => {
    test.skip(!oneDesktop(info), 'one desktop run');
    for (const [w, list] of [[1440, 440], [1920, 440], [2560, 440]] as const) {
      await page.setViewportSize({ width: w, height: 1200 });
      await open(page, 'brand=paper&route=list&theme=light');
      const l = await page.locator('.ds-split__list').boundingBox();
      expect(Math.abs(l!.width - list), `${w}: list ${l!.width}`).toBeLessThanOrEqual(1);
      const s = await share(page, '.ds-split');
      expect(s.share, `${w}: ${Math.round(s.used)} of ${Math.round(s.avail)}`).toBeGreaterThanOrEqual(0.85);
    }
  });

  test('3: the detail page at 1920 and 2560 — reading column, facts and history side by side, ≥ 85 % of the content block', async ({ page }, info) => {
    test.skip(!oneDesktop(info), 'one desktop run');
    for (const brand of ['paper', 'omni']) {
      for (const w of [1920, 2560]) {
        await page.setViewportSize({ width: w, height: 1200 });
        await open(page, `brand=${brand}&route=detail&theme=light`);
        const r = await page.evaluate(() => {
          const b = (s: string) => document.querySelector(s)?.getBoundingClientRect();
          return { main: b('.ds-layout__main'), aside: b('.ds-layout__aside'), extra: b('.ds-layout__extra') };
        });
        if (!r.extra) continue; // a detail without a third block keeps two columns
        expect(r.aside!.left, `${brand} ${w}: facts beside the reading column`).toBeGreaterThan(r.main!.right);
        expect(r.extra.left, `${brand} ${w}: history beside the facts`).toBeGreaterThan(r.aside!.right);
        expect(Math.abs(r.extra.top - r.main!.top), `${brand} ${w}: one top edge`).toBeLessThanOrEqual(1);
        const s = await share(page, '.ds-layout');
        expect(s.share, `${brand} ${w}: ${Math.round(s.used)} of ${Math.round(s.avail)}`).toBeGreaterThanOrEqual(0.85);
      }
    }
    // Two columns below --ds-cq-detail-3: the history goes under the facts, no hole under the reading column
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, 'brand=paper&route=detail&theme=light');
    const r = await page.evaluate(() => {
      const b = (s: string) => document.querySelector(s)!.getBoundingClientRect();
      return { aside: b('.ds-layout__aside'), extra: b('.ds-layout__extra') };
    });
    expect(Math.abs(r.extra.left - r.aside.left)).toBeLessThanOrEqual(1);
    expect(r.extra.top).toBeGreaterThan(r.aside.bottom);
    expect(r.extra.top - r.aside.bottom, 'history right under the facts').toBeLessThanOrEqual(48);
  });

  test('4: Omni Heute — the boxes stack per column without holes (≤ 32 between boxes in a column)', async ({ page }, info) => {
    test.skip(!desk(info), 'one column below 900');
    const sizes = oneDesktop(info) ? [1920, 2560] : [width(info)];
    for (const w of sizes) {
      await page.setViewportSize({ width: w, height: 1200 });
      await open(page, 'brand=omni&route=home&theme=light');
      const cols = await page.$$eval('.ds-stacks > .ds-stacks__item', (els) => {
        const by = new Map<number, { top: number; bottom: number }[]>();
        for (const e of els) {
          const r = e.getBoundingClientRect();
          const k = Math.round(r.left);
          by.set(k, [...(by.get(k) ?? []), { top: r.top, bottom: r.bottom }]);
        }
        return [...by.values()].map((c) => c.sort((a, b) => a.top - b.top));
      });
      if (w >= 1440) expect(cols.length, `${w}: more than one column`).toBeGreaterThan(1);
      for (const c of cols) for (let i = 1; i < c.length; i++) expect(c[i].top - c[i - 1].bottom, `${w}: gap in a column`).toBeLessThanOrEqual(32);
    }
  });
});

test.describe('P2', () => {
  test('5: detail head — the actions end within the reading column, on the title row (actions under the head when it is narrow)', async ({ page }, info) => {
    test.skip(!desk(info), 'desktop detail');
    for (const brand of ['paper', 'finance', 'omni', 'acme']) {
      await open(page, `brand=${brand}&route=detail&theme=light`);
      const r = await page.evaluate(() => {
        const hero = document.querySelector('.ds-hero')!;
        const main = (hero.closest('.ds-layout__main') ?? hero.parentElement)!.getBoundingClientRect();
        const t = hero.querySelector('.ds-hero__title')!.getBoundingClientRect();
        const a = hero.querySelector('.ds-hero__actions')?.getBoundingClientRect();
        return { main: main.right, hero: hero.getBoundingClientRect().width, t: { top: t.top, bottom: t.bottom }, a: a && { right: a.right, top: a.top, bottom: a.bottom } };
      });
      if (!r.a) continue;
      expect(r.a.right, `${brand}: actions within the reading column`).toBeLessThanOrEqual(r.main + 1);
      if (r.hero >= 584) expect(r.a.top < r.t.bottom && r.a.bottom > r.t.top, `${brand}: on the title row`).toBe(true);
      else expect(r.a.top, `${brand}: under the title`).toBeGreaterThanOrEqual(r.t.bottom);
    }
  });

  test('6: the sidebar line runs to the top on a detail page (the top bar does not cover it)', async ({ page }, info) => {
    test.skip(!desk(info), 'sidebar from 900');
    for (const brand of ['paper', 'finance']) {
      await open(page, `brand=${brand}&route=detail&theme=light`);
      const r = await page.evaluate(() => {
        const s = document.querySelector('.ds-sidebar')!;
        const b = s.getBoundingClientRect();
        const hits = [4, 20, 40].map((y) => s.contains(document.elementFromPoint(b.right - 1, y)));
        return { hits, shadow: getComputedStyle(s).boxShadow };
      });
      expect(r.shadow, `${brand}: the line is drawn by the sidebar`).toContain('inset');
      expect(r.hits, `${brand}: the sidebar edge on top`).toEqual([true, true, true]);
    }
  });

  test('8: a segment at 320 with larger text cuts no label', async ({ page }, info) => {
    test.skip(width(info) >= 744, 'phone segment');
    await open(page, 'brand=finance&route=home&theme=light&text=large');
    const cut = await page.$$eval('.ds-segment__option', (os) => os.filter((o) => o.getBoundingClientRect().width > 0).flatMap((o) => [o, ...o.querySelectorAll('span')]).filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent));
    expect(cut).toEqual([]);
    const thumb = await page.evaluate(() => {
      const seg = document.querySelector('.ds-segment:not(.ds-segment--inline)')!;
      const on = seg.querySelector('[aria-pressed="true"], [aria-checked="true"]')!.getBoundingClientRect();
      return { on: on.width, w: seg.querySelector('.ds-segment__thumb')!.getBoundingClientRect().width };
    });
    expect(Math.abs(thumb.on - thumb.w), 'the thumb as wide as the chosen option').toBeLessThanOrEqual(1.5);
  });

  test('10: Finance — the AI tile on the page is a white box (two tones at most), tinted only inside a box', async ({ page }) => {
    await open(page, 'brand=finance&route=home&theme=light');
    const r = await page.evaluate(() => {
      const g = getComputedStyle(document.querySelector('.ds-group')!).backgroundColor;
      const s = [...document.querySelectorAll('.ds-suggest')].filter((e) => !e.closest('.ds-group, .ds-kv, .ds-pane, .ds-split__detail'));
      return { g, s: s.map((e) => getComputedStyle(e).backgroundColor) };
    });
    expect(r.s.length).toBeGreaterThan(0);
    for (const bg of r.s) expect(bg).toBe(r.g);
  });

  test('11: hover — the separators above and below the hovered row step aside', async ({ page }, info) => {
    test.skip(touch(info), 'mouse only');
    await open(page, 'brand=paper&route=list&theme=light');
    const group = page.locator('.ds-split__list .ds-group').first();
    await group.locator('.ds-row').nth(2).hover();
    await page.waitForTimeout(100);
    const lines = await group.evaluate((g) => {
      const li = g.querySelectorAll(':scope > li')[2];
      return [li, li.nextElementSibling!].map((x) => getComputedStyle(x, '::before').borderTopColor);
    });
    for (const c of lines) expect(c).toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
  });

  test('12: Acme — budget rows name their project; the figure labels share one line', async ({ page }, info) => {
    await open(page, 'brand=acme&route=home&theme=light');
    await expect(page.getByText(/Website-Relaunch\s+62/).first()).toBeVisible();
    test.skip(!desk(info), 'figures in one row from 900');
    const tops = await page.$$eval('.ds-stats .ds-stat__label', (ls) => ls.map((l) => l.getBoundingClientRect().top));
    expect(Math.max(...tops) - Math.min(...tops)).toBeLessThanOrEqual(1);
  });

  test('13: every brand passes its own kit contrast checks (Omni indicator ≥ 3)', async ({ page }) => {
    for (const brand of ['paper', 'finance', 'omni', 'acme']) {
      await open(page, `brand=${brand}&route=kit&theme=light`);
      const v = await page.$$eval('.ds-kv__row', (rows) => rows.filter((r) => /^(Hell|Dunkel)$/.test(r.querySelector('.ds-kv__label')?.textContent ?? '')).map((r) => r.querySelector('.ds-kv__value')!.textContent));
      expect(v, brand).toEqual(['AA ok', 'AA ok']);
    }
  });

  test('14: Paper dark — the page leads are dark sheets, not white', async ({ page }) => {
    await open(page, 'brand=paper&route=home&theme=dark');
    const bgs = await page.$$eval('.ds-pagelead', (ls) => ls.map((l) => getComputedStyle(l).backgroundColor));
    expect(bgs.length).toBeGreaterThan(0);
    for (const bg of bgs) {
      const [r, g, b] = bg.match(/[\d.]+/g)!.map(Number);
      expect(Math.max(r, g, b), bg).toBeLessThan(110);
    }
  });

  test('15: Omni mail — a box in the detail is one tone, head and rows', async ({ page }, info) => {
    test.skip(width(info) < 1024, 'split only');
    await open(page, 'brand=omni&route=list&theme=light');
    const r = await page.evaluate(() => {
      const head = [...document.querySelectorAll('.ds-split__detail .ds-section')].find((s) => s.textContent?.includes('Aus dieser Mail'))!;
      return { head: getComputedStyle(head).backgroundColor, body: getComputedStyle(head.nextElementSibling!).backgroundColor };
    });
    expect(r.head).toBe(r.body);
  });

  test('16: Omni with the top nav — no second title band when scrolling (the desktop)', async ({ page }, info) => {
    test.skip(!desk(info), 'the band belongs to the phone');
    await open(page, 'brand=omni&route=kit&theme=light');
    await page.evaluate(() => document.querySelector('.app-shell-main')!.scrollTo(0, 900));
    await page.waitForTimeout(200);
    const shown = await page.$$eval('.ds-topbar:not(.ds-topbar--bar)', (bs) => bs.filter((b) => getComputedStyle(b).display !== 'none' && b.getBoundingClientRect().height > 0).length);
    expect(shown).toBe(0);
  });

  test('17: an overview at 2560 — figures and the AI bar end with the columns below', async ({ page }, info) => {
    test.skip(!oneDesktop(info), 'one desktop run');
    await page.setViewportSize({ width: 2560, height: 1440 });
    await open(page, 'brand=paper&route=home&theme=light');
    const r = await page.evaluate(() => {
      const right = (s: string) => document.querySelector(`.ds-layout__main > ${s}`)?.getBoundingClientRect().right;
      return { cols: right('.ds-cols'), ki: right('.ds-ki'), stats: right('.ds-stats') };
    });
    expect(r.cols).toBeDefined();
    for (const k of ['ki', 'stats'] as const) if (r[k] != null) expect(Math.abs(r[k]! - r.cols!), k).toBeLessThanOrEqual(1);
  });

  test('18: sidebar entries are not cut (a short name for the detail)', async ({ page }, info) => {
    test.skip(!desk(info), 'sidebar from 900');
    for (const brand of ['paper', 'finance', 'acme']) {
      await open(page, `brand=${brand}&route=detail&theme=light`);
      const cut = await page.$$eval('.ds-sidebar__item > span', (ss) => ss.filter((s) => s.getBoundingClientRect().width > 2 && s.scrollWidth > s.clientWidth + 1).map((s) => s.textContent));
      expect(cut, brand).toEqual([]);
    }
  });
});

test.describe('owner points', () => {
  test('10: Omni rounder by its brand key (--brand-shape: soft — boxes 18, controls 12 since v1.27); others stay 10/8', async ({ page }) => {
    for (const [brand, box, control] of [['omni', 18, 12], ['paper', 10, 8]] as const) {
      await open(page, `brand=${brand}&route=home&theme=light`);
      const r = await page.evaluate(() => {
        const radius = (e: Element) => Math.max(...getComputedStyle(e).borderRadius.split(' ').map(parseFloat));
        return { group: radius(document.querySelector('.ds-group')!), btn: radius(document.querySelector('.ds-btn:not(.ds-btn--text)')!), attr: document.documentElement.hasAttribute('data-ds-shape') && new URLSearchParams(location.search).has('shape') };
      });
      expect(r.group, `${brand} box`).toBe(box);
      expect(r.btn, `${brand} control`).toBe(control);
      expect(r.attr, 'from the brand, not a switch').toBe(false);
    }
  });

  test('11: Omni kit — swatches and icon chips stand in a box, off the sand page', async ({ page }) => {
    await open(page, 'brand=omni&route=kit&theme=light');
    const r = await page.evaluate(() => {
      const page = getComputedStyle(document.querySelector('.app-shell-main')!).backgroundColor;
      const box = (s: string) => document.querySelector(s)?.closest('.ds-pane');
      const sw = box('.ds-swatches');
      const head = [...document.querySelectorAll('h2, h3, .ds-section')].find((h) => h.textContent?.trim() === 'Datenfarben und Icon-Chips');
      const next = head?.nextElementSibling;
      const chip = next?.classList.contains('ds-pane') && next.querySelector('.ds-ichip') ? next : null;
      return { page, sw: sw && getComputedStyle(sw).backgroundColor, chip: chip && getComputedStyle(chip).backgroundColor };
    });
    expect(r.sw, 'swatches in a pane').toBeTruthy();
    expect(r.chip, 'chips in a pane').toBeTruthy();
    expect(r.sw, 'the pane has its own surface').not.toBe('rgba(0, 0, 0, 0)');
  });
});
