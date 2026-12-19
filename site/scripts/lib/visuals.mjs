// The measured facts behind the foundation pages' charts (src/visuals/*): every number is computed
// here from the resolved tokens (tokens.mjs) per lab brand and mode, so a chart never drifts from
// tokens.css or a brand file. The site draws them; widgets.mjs writes the same numbers as tables
// into the Markdown twins.
import { parseColor, composite, contrast, toHex, oklch, deltaE, simulate, CVD } from './color.mjs';

const r2 = (n) => Math.round(n * 100) / 100;
const r3 = (n) => Math.round(n * 1000) / 1000;

/** The neutral ladder, darkest last: grounds, lines, then the inks. `over`: drawn on that ground. */
export const LADDER = [
  { token: '--ds-color-bg-page', role: 'Page' },
  { token: '--ds-color-bg-surface', role: 'Box' },
  { token: '--ds-color-bg-fill', role: 'Fill', over: '--ds-color-bg-surface' },
  { token: '--ds-color-line', role: 'Separator', over: '--ds-color-bg-surface' },
  { token: '--ds-color-line-box', role: 'Box edge', over: '--ds-color-bg-page' },
  { token: '--ds-color-line-input', role: 'Field border', over: '--ds-color-bg-surface' },
  { token: '--ds-color-text-subtle', role: 'Icons, chevrons' },
  { token: '--ds-color-text-muted', role: 'Second line' },
  { token: '--ds-color-text', role: 'Text' },
];

/** What each foreground must reach (WCAG 2.2: 1.4.3 text, 1.4.11 non-text). */
export const NEEDS = {
  '--ds-color-text': 4.5, '--ds-color-text-muted': 4.5, '--ds-color-text-subtle': 3, '--ds-color-text-accent': 4.5,
  '--ds-color-text-positive': 4.5, '--ds-color-text-negative': 4.5, '--ds-color-text-warning': 4.5,
  '--ds-color-indicator': 3, '--ds-color-line-input': 3, '--ds-color-data-positive-text': 4.5, '--ds-color-data-negative-text': 4.5,
};

export const MATRIX_FG = ['--ds-color-text', '--ds-color-text-muted', '--ds-color-text-subtle', '--ds-color-text-accent', '--ds-color-text-positive', '--ds-color-text-negative', '--ds-color-text-warning', '--ds-color-indicator'];
export const MATRIX_BG = [
  { token: '--ds-color-bg-page', label: 'Page' },
  { token: '--ds-color-bg-surface', label: 'Box' },
  { token: '--ds-color-bg-fill', label: 'Fill in a box', over: '--ds-color-bg-surface' },
  { token: '--ds-color-bg-selected', label: 'Chosen row' },
  { token: '--ds-color-accent-soft', label: 'Soft accent' },
  { token: '--ds-color-bg-raised', label: 'Menu, toast' },
];

/** The brand keys and what the module makes of them: [token, how, against (for the ratio), need]. */
export const DERIVE = [
  { token: '--ds-color-accent', key: '--brand-core', how: 'the brand core as given', against: '--ds-color-text-on-accent', need: 4.5, check: 'white or ink on it' },
  { token: '--ds-color-text-accent', key: '--brand-text', how: 'core as text; darker in light mode, lighter in dark mode, until it reads on the page', against: '--ds-color-bg-page', need: 4.5, check: 'on the page' },
  { token: '--ds-color-indicator', key: '--brand-indicator', how: 'core as a mark (dot, bar, tab line)', against: '--ds-color-bg-surface', need: 3, check: 'on the box' },
  { token: '--ds-color-accent-soft', key: '--brand-soft', how: 'core 13 % into white (oklab); dark: 30 % into #1c1d21', against: null, need: null, check: '' },
  { token: '--ds-color-bg-selected', key: null, how: 'soft 70 % into the box (oklab)', against: '--ds-color-text', need: 4.5, check: 'text on it' },
  { token: '--ds-color-accent-wash', key: null, how: 'soft 55 % into white (oklab)', against: '--ds-color-text-accent', need: 4.5, check: 'accent text on it' },
  { token: '--ds-color-accent-hover', key: null, how: 'core 92 % with 8 % black (dark: white)', against: '--ds-color-text-on-accent', need: 4.5, check: 'text on it' },
  { token: '--ds-color-accent-strong', key: null, how: 'brand text 55 % into black; dark: the dark text', against: '--ds-color-bg-surface', need: 4.5, check: 'on the box' },
];

/** The data colours a chart or a category takes; the meaning slots first. */
export const DATA = ['--ds-color-data-positive', '--ds-color-data-negative', '--ds-color-data-neutral', '--ds-color-data-muted', ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `--ds-color-data-${n}`)];
export const CVD_KINDS = [
  { id: 'normal', label: 'Typical vision', share: '' },
  { id: 'deutan', label: 'Deuteranopia (green-blind)', share: 'about 6 % of men, most in a milder form' },
  { id: 'protan', label: 'Protanopia (red-blind)', share: 'about 2 % of men' },
  { id: 'tritan', label: 'Tritanopia (blue-blind)', share: 'rare, under 0.01 %' },
  { id: 'achroma', label: 'No colour (greyscale)', share: 'also a printout or a dimmed screen' },
];
/** Two fills nearer than this (OKLab × 100) read as one colour side by side in a chart. */
export const DE_MIN = 8;

const lchOf = (c) => { const o = oklch(c); return { l: r3(o.l), c: r3(o.c), h: Math.round(o.h) }; };

export function buildVisuals(index, rows, brands) {
  const byName = new Map(index.map((t) => [t.name, t]));
  const rowBy = new Map(rows.map((r) => [r.name, r]));
  const hexIn = (name, brand, mode) => { const t = byName.get(name); return t?.brands?.[brand]?.[mode] ?? t?.[mode] ?? null; };
  const colIn = (name, brand, mode) => parseColor(hexIn(name, brand, mode) ?? '');
  /** A colour as it shows: composited on its ground (and the ground on the page or white). */
  const shown = (name, brand, mode, over) => {
    let c = colIn(name, brand, mode);
    if (!c) return null;
    if (c.a < 1) {
      const groundName = over ?? '--ds-color-bg-page';
      let g = colIn(groundName, brand, mode) ?? { r: 255, g: 255, b: 255, a: 1 };
      if (g.a < 1) g = composite(g, colIn('--ds-color-bg-surface', brand, mode));
      c = composite(c, g);
    }
    return c;
  };
  const out = { ladder: {}, matrix: {}, derive: {}, cvd: {}, palettes: {}, keys: {} };
  for (const b of brands) {
    out.keys[b] = ['--brand-core', '--brand-text', '--brand-indicator', '--brand-on-core', '--brand-soft', '--brand-page', '--brand-text-dark', '--brand-indicator-dark', '--brand-soft-dark', '--brand-core-dark']
      .map((k) => ({ key: k, set: rowBy.get(k)?.values?.[`brand:${b}`] !== undefined, raw: rowBy.get(k)?.values?.[`brand:${b}`] ?? rowBy.get(k)?.values?.base ?? '' }));
    for (const mode of ['light', 'dark']) {
      const k = `${b}:${mode}`;
      const page = shown('--ds-color-bg-page', b, mode);
      const box = shown('--ds-color-bg-surface', b, mode);
      // The ladder: each step with its lightness and contrast to the page, the box and the step before
      let prev = null;
      out.ladder[k] = LADDER.map((s) => {
        const c = shown(s.token, b, mode, s.over);
        const row = { token: s.token, role: s.role, hex: toHex({ ...c, a: 1 }), ...lchOf(c), page: r2(contrast(c, page)), box: r2(contrast(c, box)), prev: prev ? r2(contrast(c, prev)) : null, need: NEEDS[s.token] ?? null };
        prev = c;
        return row;
      });
      // Where 3, 4.5 and 7 to 1 against the page fall on the lightness axis (a grey of that contrast)
      out.limits ??= {};
      out.limits[k] = Object.fromEntries([3, 4.5, 7].map((target) => {
        let lo = 0, hi = 255;
        for (let i = 0; i < 30; i++) {
          const mid = (lo + hi) / 2;
          const ratio = contrast({ r: mid, g: mid, b: mid, a: 1 }, page);
          // light: darker greys pass (search downwards); dark: lighter greys pass
          if (mode === 'light' ? ratio > target : ratio < target) lo = mid; else hi = mid;
        }
        const v = (lo + hi) / 2;
        return [String(target), r3(oklch({ r: v, g: v, b: v, a: 1 }).l)];
      }));
      // The matrix: every text colour on every ground
      const bgs = MATRIX_BG.map((g) => ({ ...g, c: shown(g.token, b, mode, g.over) }));
      out.matrix[k] = {
        bg: bgs.map((g) => ({ token: g.token, label: g.label, hex: toHex({ ...g.c, a: 1 }) })),
        rows: MATRIX_FG.map((fg) => {
          const c = colIn(fg, b, mode);
          return { token: fg, hex: toHex({ ...c, a: 1 }), need: NEEDS[fg] ?? 4.5, cells: bgs.map((g) => r2(contrast(c, g.c))) };
        }),
      };
      // The brand keys, derived
      out.derive[k] = DERIVE.map((d) => {
        const c = shown(d.token, b, mode);
        const against = d.against ? shown(d.against, b, mode) : null;
        return { token: d.token, key: d.key, how: d.how, hex: toHex({ ...c, a: 1 }), ...lchOf(c), check: d.check, need: d.need, ratio: against ? r2(contrast(against, c)) : null, against: d.against };
      });
      // Data colours under four kinds of colour vision: each fill simulated, the nearest pair per view
      const data = DATA.map((t) => ({ token: t, c: shown(t, b, mode) }));
      const meaning = data.slice(0, 4), series = data.slice(4);
      const views = {};
      for (const kind of CVD_KINDS) {
        const sim = (c) => (kind.id === 'normal' ? c : simulate(c, kind.id));
        const nearest = (list) => {
          let best = null;
          for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
            const de = deltaE(sim(list[i].c), sim(list[j].c));
            if (!best || de < best.de) best = { a: list[i].token, b: list[j].token, de: r2(de) };
          }
          return best;
        };
        // In-and-out is the pair that matters most for money: its own distance
        const io = deltaE(sim(meaning[0].c), sim(meaning[1].c));
        views[kind.id] = { hex: data.map((d) => toHex({ ...sim(d.c), a: 1 })), meaning: nearest(meaning), series: nearest(series), inOut: r2(io), box: toHex({ ...sim(box), a: 1 }) };
      }
      out.cvd[k] = { tokens: DATA, views };
      // The small brand sheet: grounds, inks and accents as they show
      out.palettes[k] = Object.fromEntries(['--ds-color-bg-page', '--ds-color-bg-surface', '--ds-color-text', '--ds-color-text-muted', '--ds-color-text-subtle', '--ds-color-line', '--ds-color-accent', '--ds-color-text-on-accent', '--ds-color-text-accent', '--ds-color-indicator', '--ds-color-accent-soft', '--ds-color-bg-selected', '--ds-color-text-positive', '--ds-color-text-negative', '--ds-color-bg-fill', '--ds-logo-field', '--ds-logo-ink']
        .map((t) => { const c = shown(t, b, mode, t === '--ds-color-bg-fill' ? '--ds-color-bg-surface' : undefined); return [t, c ? toHex({ ...c, a: 1 }) : null]; }));
    }
  }
  // The app tiles: field, glyph, their contrast, and how far each field stands from the nearest other
  out.logos = brands.map((b) => {
    const field = shown('--ds-logo-field', b, 'light'), ink = shown('--ds-logo-ink', b, 'light');
    return { brand: b, field: toHex({ ...field, a: 1 }), ink: toHex({ ...ink, a: 1 }), ratio: r2(contrast(ink, field)), ...lchOf(field), c0: field };
  });
  for (const l of out.logos) {
    const others = out.logos.filter((o) => o !== l);
    const near = others.map((o) => ({ brand: o.brand, de: r2(deltaE(l.c0, o.c0)) })).sort((a, b) => a.de - b.de)[0];
    l.nearest = near;
  }
  for (const l of out.logos) delete l.c0;
  out.cvdMatrices = CVD;
  out.cvdKinds = CVD_KINDS;
  out.deMin = DE_MIN;
  return out;
}
