// Round 2 (owner's tablet review): the module's rules over the device matrix, one test per visible
// fix. Box over page (ΔL*, light and dark), at most two surface tones, the chosen entry without a
// ring, head action to box, fields of a row on one top edge, textarea padding, buttons by their
// words from the tablet on, the content share at 2560, tab icon air and label sizes, More active,
// sidebar head and foot in place, the opaque header band, the calendar sheet whole, presets
// (shape, surface, sel, accent2, elevation), the button on a tinted tile, status pill, tables.
import { expect, test, type Page, type TestInfo } from '@playwright/test';

const BRANDS = ['paper', 'finance', 'omni', 'acme'] as const;
const width = (info: TestInfo) => info.project.use.viewport?.width ?? 0;
const touch = (info: TestInfo) => Boolean(info.project.use.hasTouch);
const desk = (info: TestInfo) => width(info) >= 900;

async function open(page: Page, query: string) {
  await page.goto(`./?${query}`);
  await page.waitForSelector('.app-shell-main');
  await page.waitForTimeout(150);
}

/** Sets preset attributes on <html> (what the lab switches do) and waits a frame. */
async function presets(page: Page, attrs: Record<string, string | null>) {
  await page.evaluate((a) => {
    for (const [k, v] of Object.entries(a)) {
      if (v == null) document.documentElement.removeAttribute(k);
      else document.documentElement.setAttribute(k, v);
    }
  }, attrs);
  await page.waitForTimeout(50);
}

/** In the page: any CSS colour to [r, g, b, a] (canvas resolves color-mix, oklab, light-dark results). */
const COLOR_FN = `(c) => {
  const cv = (window.__cv ??= document.createElement('canvas')); cv.width = cv.height = 1;
  const x = cv.getContext('2d', { willReadFrequently: true }); x.clearRect(0, 0, 1, 1); x.fillStyle = '#000'; x.fillStyle = c; x.fillRect(0, 0, 1, 1);
  const d = x.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255];
}`;
/** In the page: the colour a token resolves to under \`parent\` (custom properties keep light-dark()
 *  unresolved; a probe's background resolves it). */
const PROBE = `(v, parent) => { const d = document.createElement('div'); d.style.background = 'var(' + v + ')'; (parent ?? document.body).append(d); const c = getComputedStyle(d).backgroundColor; d.remove(); return c; }`;
function lstar([r, g, b]: number[]) {
  const lin = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const y = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return y > 216 / 24389 ? 116 * Math.cbrt(y) - 16 : (24389 / 27) * y;
}
function ratio(a: number[], b: number[]) {
  const lum = ([r, g, bb]: number[]) => { const l = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * l(r) + 0.7152 * l(g) + 0.0722 * l(bb); };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

test.describe('surfaces', () => {
  for (const brand of BRANDS) {
    for (const theme of ['light', 'dark'] as const) {
      test(`${brand} ${theme}: box over page ΔL* (light ≥ 3.5, dark ≥ 6), a box in a box as far off`, async ({ page }) => {
        await open(page, `brand=${brand}&route=list&theme=${theme}`);
        const c = await page.evaluate(([fn, pr]) => {
          const color = eval(fn);
          const probe = eval(pr);
          const g = document.querySelector('.ds-group')!;
          const main = document.querySelector('.app-shell-main')!;
          return { page: color(probe('--ds-color-bg-page', main)), box: color(getComputedStyle(g).backgroundColor), nested: color(probe('--ds-color-bg-nested', main)) };
        }, [COLOR_FN, PROBE]);
        const min = theme === 'light' ? 3.5 : 6;
        expect(lstar(c.box) - lstar(c.page), `box ${c.box} over page ${c.page}`).toBeGreaterThanOrEqual(min);
        expect(lstar(c.box) - lstar(c.nested), 'box in box').toBeGreaterThanOrEqual(min);
      });
    }
  }

  test('at most two surface tones on large areas (> 10 % of the view), v1 and v2', async ({ page }) => {
    for (const surface of [null, 'v2']) {
      for (const route of ['home', 'list', 'kit']) {
        await open(page, `brand=paper&route=${route}&theme=light`);
        await presets(page, { 'data-ds-surface': surface });
        const tones = await page.evaluate((fn) => {
          const color = eval(fn);
          const area = innerWidth * innerHeight;
          const seen = new Set<string>();
          for (const e of document.querySelectorAll('body *')) {
            if (e.closest('.ds-kit-mode')) continue; // the kit's light and dark samples
            const r = e.getBoundingClientRect();
            const w = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0));
            const h = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
            if (w * h < area * 0.1 || !(e as HTMLElement).checkVisibility?.()) continue;
            const [rr, g, b, a] = color(getComputedStyle(e).backgroundColor);
            if (a > 0.5) seen.add(`${rr},${g},${b}`);
          }
          seen.add(color(getComputedStyle(document.documentElement).backgroundColor).slice(0, 3).join(','));
          return [...seen];
        }, COLOR_FN);
        expect(tones.length, `${route} ${surface ?? 'v1'}: ${tones.join(' | ')}`).toBeLessThanOrEqual(2);
      }
    }
  });

  test('v1: the sidebar is the box tone with a clear line; v2: the sidebar on the page tone, the main white', async ({ page }, info) => {
    test.skip(!desk(info), 'sidebar from 900');
    await open(page, 'brand=finance&route=home&theme=light');
    const read = () => page.evaluate((fn) => {
      const color = eval(fn);
      const side = document.querySelector('.ds-sidebar')!;
      const col = document.querySelector('.app-shell-column')!;
      const bg = (e: Element) => { const c = color(getComputedStyle(e).backgroundColor); return c[3] > 0 ? c : color(getComputedStyle(document.documentElement).backgroundColor); };
      return { side: bg(side), main: bg(col), box: color(getComputedStyle(document.querySelector('.ds-group')!).backgroundColor), line: getComputedStyle(side).boxShadow };
    }, COLOR_FN);
    const v1 = await read();
    expect(v1.side.slice(0, 3)).toEqual(v1.box.slice(0, 3));
    expect(lstar(v1.side) - lstar(v1.main)).toBeGreaterThanOrEqual(3.5);
    expect(v1.line).toMatch(/1px/);
    if (await page.locator('[data-ds-nav="top"]').count()) return;
    await presets(page, { 'data-ds-surface': 'v2' });
    const v2 = await read();
    expect(v2.main.slice(0, 3)).toEqual(v2.box.slice(0, 3));
    expect(lstar(v2.main) - lstar(v2.side)).toBeGreaterThanOrEqual(3.5);
  });

  test('the collapsed header band is opaque (nothing shows through)', async ({ page }, info) => {
    test.skip(desk(info), 'the band is the phone and tablet header');
    for (const route of ['kit', 'home']) {
      await open(page, `brand=omni&route=${route}&theme=light`);
      await page.evaluate(() => document.querySelector('.app-shell-main')!.scrollTo(0, 600));
      await page.waitForSelector('.ds-topbar[data-collapsed]', { timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(300);
      const band = await page.evaluate((fn) => {
        const color = eval(fn);
        const t = document.querySelector('.ds-topbar[data-collapsed] .ds-topbar__band');
        if (!t) return null;
        const cs = getComputedStyle(t);
        return { bg: color(cs.backgroundColor), mask: cs.maskImage || cs.webkitMaskImage, filter: cs.backdropFilter };
      }, COLOR_FN);
      expect(band, `${route}: collapsed band`).not.toBeNull();
      expect(band!.bg[3]).toBe(1);
      expect(band!.mask === 'none' || band!.mask === '' || band!.mask == null).toBe(true);
    }
  });

  test('elevation raised: a faint shadow under a box in light, none in dark', async ({ page }) => {
    await open(page, 'brand=paper&route=home&theme=light');
    const flat = await page.locator('.ds-group').first().evaluate((g) => getComputedStyle(g).boxShadow);
    await presets(page, { 'data-ds-elevation': 'raised' });
    const raised = await page.locator('.ds-group').first().evaluate((g) => getComputedStyle(g).boxShadow);
    expect(raised).not.toBe(flat);
    expect(raised).toMatch(/0px 1px 2px/);
    await open(page, 'brand=paper&route=home&theme=dark');
    await presets(page, { 'data-ds-elevation': 'raised' });
    const dark = await page.locator('.ds-group').first().evaluate((g) => getComputedStyle(g).boxShadow);
    // the shadow colours resolve to transparent in dark
    expect(dark.match(/rgba\(0, 0, 0, 0\)/g)?.length ?? 0).toBeGreaterThanOrEqual(2);
  });
});

test.describe('shape and accent', () => {
  test('shape medium is the standard (box 10, control 8, hover 4: concentric 6 inside the box); sharp, soft, round, rounder as presets', async ({ page }) => {
    await open(page, 'brand=finance&route=kit&theme=light');
    const radii = () => page.evaluate(() => ({
      box: parseFloat(getComputedStyle(document.querySelector('.ds-content .ds-group')!).borderTopLeftRadius),
      btn: parseFloat(getComputedStyle(document.querySelector('.ds-content .ds-btn--primary')!).borderTopLeftRadius),
      hover: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ds-radius-hover')),
      lead: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ds-radius-lead')),
    }));
    expect(await radii()).toEqual({ box: 10, btn: 8, hover: 4, lead: 8 });
    await presets(page, { 'data-ds-shape': 'sharp' });
    // F164: five steps, the hover exactly concentric (box minus 6)
    expect(await radii()).toEqual({ box: 6, btn: 4, hover: 0, lead: 4 });
    await presets(page, { 'data-ds-shape': 'soft' });
    expect(await radii()).toEqual({ box: 18, btn: 12, hover: 12, lead: 12 });
    await presets(page, { 'data-ds-shape': 'round' });
    expect(await radii()).toEqual({ box: 24, btn: 14, hover: 18, lead: 14 });
    await presets(page, { 'data-ds-shape': 'rounder' });
    expect(await radii()).toEqual({ box: 28, btn: 16, hover: 22, lead: 16 });
  });

  test('accent2 on: the primary button in the second accent (ink), the app colour stays on links and counts', async ({ page }) => {
    await open(page, 'brand=paper&route=list&theme=light');
    const read = () => page.evaluate(([fn, pr]) => {
      const color = eval(fn);
      const b = document.querySelector('.ds-btn--primary') ?? document.querySelector('.ds-chip[aria-pressed="true"] .ds-chip__pill, .ds-chip[aria-checked="true"] .ds-chip__pill')!;
      const cs = getComputedStyle(b);
      return { bg: color(cs.backgroundColor), fg: color(cs.color), count: color(getComputedStyle(document.querySelector('.ds-count')!).color), ink: color(eval(pr)('--ds-color-text', b)) };
    }, [COLOR_FN, PROBE]);
    const off = await read();
    await presets(page, { 'data-ds-accent2': 'on' });
    await page.waitForTimeout(400); // the button's colour transition
    const on = await read();
    expect(on.bg.slice(0, 3)).not.toEqual(off.bg.slice(0, 3));
    // the ink, within rounding of the colour pipeline
    expect(Math.abs(lstar(on.bg) - lstar(on.ink))).toBeLessThan(2);
    expect(ratio(on.fg, on.bg)).toBeGreaterThanOrEqual(4.5);
    expect(on.count.slice(0, 3)).toEqual(off.count.slice(0, 3));
  });

  test('a tinted tile: the main action filled (≥ 1.3:1 to the tile, text AA), the second clearly a button', async ({ page }) => {
    for (const brand of ['paper', 'finance']) {
      await open(page, `brand=${brand}&route=home&theme=light`);
      const s = await page.evaluate((fn) => {
        const color = eval(fn);
        const tile = document.querySelector('.ds-suggest');
        if (!tile) return null;
        const btns = [...tile.querySelectorAll('.ds-btn, .ds-textaction')];
        const main = btns.find((b) => /ds-btn--(primary|tinted)/.test(b.className));
        const other = btns.find((b) => b !== main);
        return {
          tile: color(getComputedStyle(tile).backgroundColor), edge: getComputedStyle(tile).boxShadow,
          main: main ? { bg: color(getComputedStyle(main).backgroundColor), fg: color(getComputedStyle(main).color) } : null,
          other: other ? { weight: Number(getComputedStyle(other).fontWeight), frame: getComputedStyle(other).boxShadow, deco: getComputedStyle(other).textDecorationLine } : null,
        };
      }, COLOR_FN);
      expect(s, `${brand}: a suggestion on home`).not.toBeNull();
      expect(s!.edge).not.toBe('none');
      expect(s!.main).not.toBeNull();
      expect(ratio(s!.main!.bg, s!.tile)).toBeGreaterThanOrEqual(1.3);
      expect(ratio(s!.main!.fg, s!.main!.bg)).toBeGreaterThanOrEqual(4.5);
      if (s!.other) {
        expect(s!.other.weight).toBeGreaterThanOrEqual(600);
        expect(s!.other.frame !== 'none' || s!.other.deco.includes('underline')).toBe(true);
      }
    }
  });
});

test.describe('selection', () => {
  test('the chosen entry: a soft tone without a ring (sel=bar adds a mark), separators step aside; hover weaker', async ({ page }, info) => {
    test.skip(width(info) < 1024, 'the split from 1024');
    await open(page, 'brand=paper&route=list&theme=light');
    const li = page.locator('.ds-group > li:has(> .ds-row[aria-current])').first();
    await expect(li).toHaveCount(1);
    const fn2 = PROBE;
    const read = () => li.evaluate((e, [fn, fn2]) => {
      const color = eval(fn);
      const a = getComputedStyle(e, '::after');
      const next = e.nextElementSibling ? getComputedStyle(e.nextElementSibling, '::before').borderTopColor : null;
      return { bg: color(a.backgroundColor), shadow: a.boxShadow, own: getComputedStyle(e, '::before').borderTopColor, next, hover: color(eval(fn2)('--ds-color-bg-hover', e)) };
    }, [COLOR_FN, fn2]);
    const tint = await read();
    expect(tint.bg[3]).toBeGreaterThan(0);
    // no visible ring: every inset shadow has a zero spread
    for (const part of tint.shadow.split(/,(?![^(]*\))/)) expect(part.trim()).toMatch(/0px 0px 0px 0px|^none$/);
    if (tint.next) expect(tint.next).toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
    expect(tint.hover[3]).toBeLessThanOrEqual(0.07);
    await presets(page, { 'data-ds-sel': 'bar' });
    const bar = await read();
    expect(bar.shadow).toMatch(/3px 0px 0px 0px/);
  });
});

test.describe('section heads', () => {
  test('a head action is compact, on the title line, at least --ds-section-action-air above its box; an end that does not fit moves under the title, right-aligned (320–402, text +2)', async ({ page }, info) => {
    for (const q of ['brand=paper&route=home', 'brand=paper&route=states', 'brand=omni&route=home', 'brand=paper&route=home&text=large']) {
      await open(page, `${q}&theme=light`);
      const heads = await page.$$eval('.ds-section', (hs) => hs.filter((h) => h.checkVisibility()).map((h) => {
        const act = h.querySelector('.ds-section__end > .ds-btn, .ds-section__end > .ds-headbtn');
        let box = h.nextElementSibling;
        while (box && !box.checkVisibility()) box = box.nextElementSibling;
        const t = h.querySelector('h2')!.getBoundingClientRect();
        const end = h.querySelector('.ds-section__end')?.getBoundingClientRect();
        const air = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ds-section-action-air'));
        const head = h.getBoundingClientRect();
        const endEl = h.querySelector('.ds-section__end');
        return { air, right: head.right - (endEl ? parseFloat(getComputedStyle(endEl).marginRight) : 0),
          act: act ? { top: act.getBoundingClientRect().top, bottom: act.getBoundingClientRect().bottom, h: act.getBoundingClientRect().height, primary: /primary|ink/.test(act.className) ? getComputedStyle(act).backgroundColor : null } : null,
          boxTop: box ? box.getBoundingClientRect().top : null, title: t, end, inside: document.documentElement.getAttribute('data-ds-head') === 'inside',
        };
      }));
      for (const h of heads) {
        if (h.end && h.end.top >= h.title.bottom - 1) expect(Math.abs(h.end.right - h.right), `${q}: an end under the title stays right-aligned`).toBeLessThanOrEqual(1);
        if (!h.act || h.boxTop == null || h.inside) continue;
        expect(h.boxTop - h.act.bottom, `${q}: head button to box`).toBeGreaterThanOrEqual(h.air - 0.5);
        expect(h.act.h).toBeLessThanOrEqual(touch(info) ? 36.5 : 28.5);
      }
    }
  });

  test('title, count and sum of a section head share one baseline (kit "Heute 3 … CHF −128.40")', async ({ page }) => {
    await open(page, 'brand=finance&route=kit&theme=light');
    const d = await page.evaluate(() => {
      const h = document.querySelector('.ds-kit-mode .ds-section')!;
      const base = (e: Element) => { const r = document.createRange(); r.selectNodeContents(e); const rs = r.getClientRects(); return rs[rs.length - 1].bottom; };
      return { title: base(h.querySelector('h2 > span')!), total: base(h.querySelector('.ds-section__total')!) };
    });
    expect(Math.abs(d.title - d.total)).toBeLessThanOrEqual(3);
  });
});

test.describe('forms', () => {
  test('fields of a row share their top edge, a help text moves nothing', async ({ page }, info) => {
    await open(page, 'brand=finance&route=form&theme=light');
    const rows = await page.$$eval('.ds-fieldrow', (rs) => rs.map((r) => [...r.querySelectorAll(':scope > .ds-field')].map((f) => {
      const c = f.querySelector('input, textarea, .ds-field__select, select')!.getBoundingClientRect();
      return { top: Math.round(c.top), left: Math.round(c.left), h: Math.round(c.height) };
    })));
    expect(rows.length, 'the form shows a FieldRow').toBeGreaterThan(0);
    for (const r of rows) {
      const lines = new Map<number, number[]>();
      for (const f of r) {
        const key = [...lines.keys()].find((k) => Math.abs(k - f.top) <= 1) ?? f.top;
        lines.set(key, [...(lines.get(key) ?? []), f.left]);
      }
      // beside each other only where there is room; then on one top edge (grouping above), else stacked
      if (width(info) >= 744) expect(lines.size, 'side by side on a tablet and wider').toBeLessThan(r.length);
    }
  });

  test('textarea: the text starts as far from the top as from the side', async ({ page }) => {
    await open(page, 'brand=paper&route=form&theme=light');
    const p = await page.locator('.ds-field textarea').first().evaluate((t) => ({ top: parseFloat(getComputedStyle(t).paddingTop), left: parseFloat(getComputedStyle(t).paddingLeft) }));
    expect(p.top).toBeGreaterThanOrEqual(12);
    expect(p.top).toBe(p.left);
  });

  test('from the tablet on buttons are as wide as their words (kit, form, action foot)', async ({ page }, info) => {
    test.skip(width(info) < 744, 'a phone may fill');
    for (const route of ['kit', 'form', 'detail']) {
      await open(page, `brand=omni&route=${route}&theme=light`);
      const wide = await page.$$eval('.ds-content .ds-btn, .ds-actionbar .ds-btn', (bs) => bs.filter((b) => b.checkVisibility() && !b.closest('.ds-sheet, .ds-sidebar')).map((b) => {
        const box = (b.closest('.ds-pane, .ds-group, .ds-split__detail, .ds-content, .ds-actionbar') ?? document.body).getBoundingClientRect();
        return { w: b.getBoundingClientRect().width, of: box.width, text: b.textContent };
      }).filter((b) => b.w > b.of * 0.6));
      expect(wide, `${route}: full-width buttons`).toEqual([]);
    }
  });
});

test.describe('wide screens', () => {
  test('2560×1440: the content fills its block (up to --brand-content-max); reading text keeps its measure', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop-chromium-1920', 'one desktop run');
    await page.setViewportSize({ width: 2560, height: 1440 });
    for (const brand of BRANDS) {
      for (const route of ['home', 'list']) {
        await open(page, `brand=${brand}&route=${route}&theme=light`);
        const m = await page.evaluate(() => {
          const side = document.querySelector('.ds-sidebar')!.getBoundingClientRect();
          const top = document.documentElement.getAttribute('data-ds-nav') === 'top';
          const c = document.querySelector('.ds-content')!;
          const cs = getComputedStyle(c);
          const inner = c.getBoundingClientRect().width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
          const max = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--brand-content-max')) || 1440;
          return { avail: Math.min(innerWidth - (top ? 0 : side.width) - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), max), inner };
        });
        expect(m.inner / m.avail, `${brand} ${route}: ${Math.round(m.inner)} of ${m.avail}`).toBeGreaterThanOrEqual(0.85);
      }
    }
    await open(page, 'brand=paper&route=detail&theme=light');
    const prose = await page.$$eval('.ds-prose, .ds-measure', (ps) => ps.map((p) => p.getBoundingClientRect().width));
    for (const w of prose) expect(w).toBeLessThanOrEqual(700);
  });
});

test.describe('navigation', () => {
  test('docked tab bar: icon 8 under the hairline, labels 12/500 and the chosen one 700 (13 with four tabs or fewer), never cut', async ({ page }, info) => {
    test.skip(desk(info), 'the tab bar below 900');
    for (const q of ['brand=paper&route=home', 'brand=paper&route=home&text=large']) {
      await open(page, `${q}&theme=light`);
      const t = await page.evaluate(() => {
        const bar = document.querySelector('.ds-dock[data-style="docked"]')!;
        const n = bar.querySelectorAll('.ds-tab').length;
        const top = bar.getBoundingClientRect().top;
        return {
          n, gaps: [...bar.querySelectorAll('.ds-tab .ds-i')].map((i) => i.getBoundingClientRect().top - top),
          labels: [...bar.querySelectorAll('.ds-tab__label')].map((l) => ({ size: parseFloat(getComputedStyle(l).fontSize), weight: Number(getComputedStyle(l).fontWeight), on: !!l.closest('[aria-current], [data-active]'), cut: l.scrollWidth > l.clientWidth + 0.5 })),
        };
      });
      for (const g of t.gaps) expect(g).toBeGreaterThanOrEqual(7);
      for (const l of t.labels) {
        expect(l.size).toBe(t.n <= 4 ? 13 : 12);
        expect(l.weight).toBe(l.on ? 700 : 500);
        expect(l.cut).toBe(false);
      }
    }
  });

  test('a page from the More sheet marks More as the active tab', async ({ page }, info) => {
    test.skip(desk(info), 'the tab bar below 900');
    await open(page, 'brand=paper&route=states&theme=light');
    await expect(page.locator('.ds-tab--more[aria-current="page"]')).toHaveCount(1);
    await expect(page.locator('.ds-tab[aria-current="page"]')).toHaveCount(1);
  });

  test('sidebar: logo on top and profile at the bottom stay while the sections scroll; text 16', async ({ page }, info) => {
    test.skip(!desk(info), 'sidebar from 900');
    await open(page, 'brand=finance&route=home&theme=light');
    if (await page.locator('[data-ds-nav="top"]').count()) return;
    await page.setViewportSize({ width: width(info), height: 460 });
    await page.waitForTimeout(100);
    const s = await page.evaluate(() => {
      const sc = document.querySelector('.ds-sidebar__scroll')!;
      sc.scrollTop = 9999;
      const brand = document.querySelector('.ds-sidebar__brand')!.getBoundingClientRect();
      const foot = document.querySelector('.ds-sidebar__foot')!.getBoundingClientRect();
      return { scrolls: sc.scrollHeight > sc.clientHeight, scrolled: sc.scrollTop, brandTop: brand.top, footBottom: foot.bottom, vh: innerHeight, text: parseFloat(getComputedStyle(document.querySelector('.ds-sidebar__item')!).fontSize) };
    });
    expect(s.scrolls).toBe(true);
    expect(s.scrolled).toBeGreaterThan(0);
    expect(s.brandTop).toBeGreaterThanOrEqual(0);
    expect(s.footBottom).toBeLessThanOrEqual(s.vh + 0.5);
    expect(s.text).toBe(16);
  });
});

test.describe('details and leads', () => {
  test('the calendar sheet sits whole inside its box and its hover surface (first entry too)', async ({ page }) => {
    await open(page, 'brand=paper&route=home&theme=light');
    const r = await page.$$eval('.ds-group > li', (lis) => lis.filter((li) => li.querySelector('.ds-datelead')).map((li) => {
      const d = li.querySelector('.ds-datelead')!.getBoundingClientRect();
      const g = li.closest('.ds-group')!.getBoundingClientRect();
      const a = getComputedStyle(li, '::after');
      const b = li.getBoundingClientRect();
      return { d, g, hoverTop: b.top + parseFloat(a.top), hoverBottom: b.bottom - parseFloat(a.bottom) };
    }));
    expect(r.length).toBeGreaterThan(0);
    for (const x of r) {
      expect(x.d.top).toBeGreaterThanOrEqual(x.g.top + 4);
      expect(x.d.top).toBeGreaterThan(x.hoverTop);
      expect(x.d.bottom).toBeLessThan(x.hoverBottom);
    }
  });

  test('titles are never hyphenated by the browser', async ({ page }, info) => {
    test.skip(info.project.name === 'iphone-320', 'under 360 a row title hyphenates instead of tearing a long word');
    await open(page, 'brand=paper&route=home&theme=light');
    const h = await page.$$eval('.ds-row__title > span:last-child, .ds-section h2, .ds-largetitle h1, .ds-hero__title', (es) => [...new Set(es.map((e) => getComputedStyle(e).hyphens))]);
    expect(h).toEqual(['manual']);
  });

  test('status pill: tinted, no frame; tables lay out fixed', async ({ page }, info) => {
    await open(page, 'brand=paper&route=detail&theme=light');
    const pills = await page.$$eval('.ds-status--pill', (ps) => ps.map((p) => ({ border: getComputedStyle(p).borderTopWidth, bg: getComputedStyle(p).backgroundColor })));
    for (const p of pills) { expect(p.border).toBe('0px'); expect(p.bg).not.toMatch(/rgba\(0, 0, 0, 0\)/); }
    test.skip(width(info) < 1240, 'tables from the wide breakpoint');
    await open(page, 'brand=finance&route=list&theme=light');
    const layouts = await page.$$eval('.ds-table', (ts) => ts.map((t) => getComputedStyle(t).tableLayout));
    for (const l of layouts) expect(l).toBe('fixed');
  });

  test('kit: light and dark side by side beside the sidebar', async ({ page }, info) => {
    test.skip(width(info) < 1180, 'side by side when each keeps a column');
    await open(page, 'brand=finance&route=kit&theme=light');
    const tops = await page.$$eval('.ds-kit-mode', (ms) => ms.map((m) => Math.round(m.getBoundingClientRect().top)));
    expect(tops.length).toBe(2);
    expect(tops[0]).toBe(tops[1]);
  });
});

test.describe('round 2, module follow-ups', () => {
  test('box foot: its buttons side by side by their words, inside the box (320 too)', async ({ page }) => {
    await open(page, 'brand=omni&route=home&theme=light');
    const f = await page.evaluate(() => {
      const foot = document.querySelector('.ds-group__foot');
      if (!foot) return null;
      const box = foot.closest('.ds-group')!.getBoundingClientRect();
      const btns = [...foot.querySelectorAll('.ds-btn')].map((b) => b.getBoundingClientRect());
      return { display: getComputedStyle(foot).display, tops: btns.map((b) => Math.round(b.top)), widths: btns.map((b) => b.width), right: Math.max(...btns.map((b) => b.right)), boxW: box.width, boxR: box.right };
    });
    expect(f, 'Omni home has a box foot').not.toBeNull();
    expect(f!.display).toBe('flex');
    if (f!.boxW >= 360) expect(new Set(f!.tops).size, 'one row').toBe(1);
    for (const w of f!.widths) expect(w, "by its words, not the box width").toBeLessThan(f!.boxW - 32);
    expect(f!.boxR - f!.right, 'the last button 8 inside the box').toBeGreaterThanOrEqual(8);
  });

  test('a count never makes a section head taller (regular and large)', async ({ page }) => {
    await open(page, 'brand=paper&route=home&theme=light');
    const pairs = await page.evaluate(() => [...document.querySelectorAll('.ds-section:has(.ds-count)')].map((h) => {
      const twin = h.cloneNode(true) as HTMLElement;
      twin.querySelectorAll('.ds-count').forEach((c) => c.remove());
      h.after(twin);
      const r = [h.getBoundingClientRect().height, twin.getBoundingClientRect().height, h.classList.contains('ds-section--lg')];
      twin.remove();
      return r;
    }));
    expect(pairs.some((p) => p[2]), 'a large head with a count').toBe(true);
    for (const [withCount, without] of pairs) expect(Math.abs((withCount as number) - (without as number))).toBeLessThanOrEqual(0.5);
  });

  test('status pill: text AA (≥ 4.5) on its tint in every brand, light and dark', async ({ page }) => {
    for (const brand of BRANDS) {
      for (const theme of ['light', 'dark']) {
        await open(page, `brand=${brand}&route=detail&theme=${theme}`);
        const pills = await page.evaluate(([fn, pr]) => {
          const color = eval(fn);
          return [...document.querySelectorAll('.ds-status--pill')].map((p) => {
            const cs = getComputedStyle(p);
            return { text: p.textContent, fg: color(cs.color), bg: color(cs.backgroundColor), under: color(eval(pr)('--ds-color-bg-page', p.parentElement)) };
          });
        }, [COLOR_FN, PROBE]);
        if (brand === 'omni' || brand === 'paper') expect(pills.length, `${brand} ${theme}: a status pill on the detail`).toBeGreaterThan(0);
        for (const p of pills) {
          const a = p.bg[3];
          const bg = p.bg.slice(0, 3).map((c: number, i: number) => c * a + p.under[i] * (1 - a));
          expect(ratio(p.fg, bg), `${brand} ${theme} "${p.text}"`).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  test('PageLayout start: on a phone the main comes first, the side column on the left only beside it', async ({ page }, info) => {
    await open(page, 'brand=omni&route=home&theme=light');
    const r = await page.evaluate(() => {
      const main = document.querySelector('.ds-layout--start > .ds-layout__main')?.getBoundingClientRect();
      const aside = document.querySelector('.ds-layout--start > .ds-layout__aside')?.getBoundingClientRect();
      return main && aside ? { mainTop: main.top, asideTop: aside.top, mainLeft: main.left, asideLeft: aside.left } : null;
    });
    expect(r, 'Omni home uses PageLayout start').not.toBeNull();
    if (r!.asideTop === r!.mainTop) expect(r!.asideLeft).toBeLessThan(r!.mainLeft);
    else expect(r!.mainTop).toBeLessThan(r!.asideTop);
    if (width(info) < 744) expect(r!.mainTop).toBeLessThan(r!.asideTop);
  });

  test('1920 and 2560: the content block (head, main, side column) keeps its maximum and stands in the middle of the room beside the sidebar; data-ds-align=start puts it on the sidebar edge', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop-chromium-1920', 'one desktop run');
    for (const width of [1920, 2560]) {
      await page.setViewportSize({ width, height: width === 2560 ? 1440 : 1080 });
      for (const q of [...BRANDS.map((b) => `brand=${b}&route=home`), 'brand=paper&route=list', 'brand=finance&route=detail', 'brand=paper&route=settings']) {
        for (const align of ['center', 'start'] as const) {
          await open(page, `${q}&theme=light${align === 'start' ? '&align=start' : ''}`);
          const r = await page.evaluate(() => {
            const c = document.querySelector<HTMLElement>('.ds-content')!;
            const room = c.parentElement!;
            const box = room.getBoundingClientRect();
            const b = c.getBoundingClientRect();
            const aside = document.querySelector('.ds-layout__aside')?.getBoundingClientRect();
            const pad = parseFloat(getComputedStyle(c).paddingRight);
            return { top: document.documentElement.getAttribute('data-ds-nav') === 'top', left: b.left - box.left, right: box.left + room.clientWidth - b.right, width: b.width - 2 * pad, asideGap: aside ? box.left + room.clientWidth - aside.right : null, max: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--brand-content-max')) || 1440 };
          });
          const what = `${q} ${width} ${align}: ${JSON.stringify(r)}`;
          expect(r.width, what).toBeLessThanOrEqual(r.max + 1);
          if (align === 'center') expect(Math.abs(r.left - r.right), what).toBeLessThanOrEqual(8);
          else if (!r.top) expect(r.left, what).toBeLessThanOrEqual(1);
          if (r.asideGap != null) expect(r.asideGap, `${what}: the side column never sticks to the window edge`).toBeGreaterThanOrEqual(24);
        }
      }
    }
  });

  test('kit: the app slot (the lab switches) comes right after the mode switch', async ({ page }) => {
    await open(page, 'brand=finance&route=kit&theme=light');
    const r = await page.evaluate(() => ({ slot: document.querySelector('.lab-variants')?.getBoundingClientRect().top, modes: document.querySelector('.ds-kit-modes')?.getBoundingClientRect().top }));
    expect(r.slot).toBeDefined();
    expect(r.slot!).toBeLessThan(r.modes!);
  });
});
