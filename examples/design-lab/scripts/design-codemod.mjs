#!/usr/bin/env node
// Codemod of the design language (app-foundation registry module `design`). Registry-owned: do
// not edit in an application. It moves raw look values in an app's own CSS onto the module's
// tokens, the step nearest to each value, so design-check has less to report and the look stays
// what it was (a value between two steps moves at most to the nearer one):
//
//   node scripts/design-codemod.mjs [--tokens src/foundation/design-tokens.css] [--write] <css files…>
//
// Without --write it prints each change (file:line  property: old → new) and writes nothing.
// Scales come from the token file, so the codemod follows the module's version. It handles CSS
// declarations only (not TSX inline styles, not @media widths): lengths (spacing → --ds-space-*,
// font-size → --ds-type-*, radius → the radius roles, hairlines → --ds-border-*, anything else →
// --ds-size-*; a width far from every step stays, as does spacing under 4 px off the grid and a
// radius more than 2 px from every role: those are listed as kept), font weights, z-index, line heights, letter
// spacing, durations and cubic-bezier easings. Colours, shadows and gradients stay for a person: their meaning (accent, line, fill)
// is not in the number. A line with `design-allow` is left alone, and so is a zero inside min(),
// max() or clamp() (a bare 0 there would make the declaration invalid). Read the result, then run
// design-check.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** The scales of a token file: the first definition of each token (the module's defaults). */
export function readScales(css) {
  const first = new Map();
  for (const m of css.matchAll(/(--ds-[\w-]+)\s*:\s*([^;]+);/g)) if (!first.has(m[1])) first.set(m[1], m[2].trim());
  const px = new Map(); // --ds-size-N -> number
  for (const [name, value] of first) {
    const m = /^--ds-size-(\d+(?:_\d+)?)$/.exec(name);
    const v = /^(-?\d*\.?\d+)px$/.exec(value);
    if (m && v) px.set(name, Number(v[1]));
  }
  const sizeOf = (value) => { const m = /^var\((--ds-size-[\w]+)\)$/.exec(value ?? ''); return m ? px.get(m[1]) : undefined; };
  const named = (prefix, read) => {
    const out = [];
    for (const [name, value] of first) {
      if (!name.startsWith(prefix)) continue;
      const n = read(name.slice(prefix.length), value);
      if (n !== undefined && Number.isFinite(n)) out.push({ name, n });
    }
    return out;
  };
  const ms = new Map();
  for (const [name, value] of first) { const m = /^--ds-ms-\d+$/.test(name) && /^(\d+)ms$/.exec(value); if (m) ms.set(name, Number(m[1])); }
  return {
    size: [...px].map(([name, n]) => ({ name, n })).filter((s) => s.n <= 1760),
    space: named('--ds-space-', (k, v) => (/^\d+$/.test(k) ? sizeOf(v) : undefined)),
    type: named('--ds-type-', (k) => (/^\d+$/.test(k) ? Number(k) : undefined)),
    border: named('--ds-border-', (k, v) => (['1', 'mark', '2'].includes(k) ? sizeOf(v) : undefined)),
    radius: named('--ds-radius-', (k, v) => (['tag', 'control', 'surface'].includes(k) ? sizeOf(v) : undefined)),
    duration: named('--ds-duration-', (k, v) => { const m = /^var\((--ds-ms-\d+)\)$/.exec(v); return m ? ms.get(m[1]) : undefined; }),
    weight: named('--ds-weight-', (k, v) => Number(v)),
    z: named('--ds-z-', (k, v) => Number(v)),
    ratio: named('--ds-leading-', (k, v) => (/^\d*\.?\d+$/.test(v) ? Number(v) : undefined)),
    leading: named('--ds-leading-', (k) => (/^\d+$/.test(k) ? Number(k) : undefined)),
    leadingPx: named('--ds-leading-', (k, v) => { const m = /^calc\(var\((--ds-size-\d+)\) \* var\(--ds-text-scale\)\)$/.exec(v); return m && /^\d+$/.test(k) ? px.get(m[1]) : undefined; }),
    tracking: named('--ds-tracking-', (k, v) => { const m = /^(-?\d*\.?\d+)em$/.exec(v); return m ? Number(m[1]) : undefined; }),
  };
}

const nearest = (list, v) => list.reduce((a, b) => (Math.abs(b.n - v) < Math.abs(a.n - v) ? b : a));
const v = (name) => `var(${name})`;
const neg = (s, minus) => (minus ? `calc(-1 * ${s})` : s);
const SPACING = /^(?:margin|padding|gap|row-gap|column-gap|inset|top|right|bottom|left|scroll-margin|scroll-padding)/;

/** The token for a length `px` (absolute value) under `prop`; a value with no step near enough
 *  is noted in `kept` and stays. */
function lengthToken(scales, prop, px, kept) {
  if (prop === 'font-size' && scales.type.length) return v(`--ds-type-${nearest(scales.type, px).n}`);
  if (SPACING.test(prop) && scales.space.length) {
    const s = nearest(scales.space, px);
    // Under 4 px a step one off is no near step (1 px would become 0, 3 px 2 or 4): it stays
    if (px < 4 ? s.n === px : Math.abs(s.n - px) <= 1) return v(s.name);
    if (px < 4) { kept.push({ raw: `${px}px`, reason: 'no spacing step near it' }); return null; }
  }
  if (/^(?:border|outline)(?!-radius)|-width$/.test(prop) && px <= 2 && scales.border.length) return v(nearest(scales.border, px).name);
  // A layout width far from every step (340 between 320 and 360) stays raw for a person to decide
  const step = nearest(scales.size, px);
  return Math.abs(step.n - px) <= Math.max(2, px * 0.03) ? v(step.name) : null;
}

function radiusToken(scales, px, kept) {
  if (px >= 99) return 'var(--ds-radius-full)';
  if (px === 0) return 'var(--ds-radius-0)';
  const r = nearest(scales.radius, px);
  // A radius more than 2 px from every role (1 to 3 px, 14 px) is the app's own: it stays
  if (Math.abs(r.n - px) > 2) { kept.push({ raw: `${px}px`, reason: 'no radius role near it' }); return null; }
  return v(r.name);
}

/** The value with its raw numbers on tokens (unchanged when nothing applies). Values left alone
 *  because no step is near them (1 px of spacing, a 2 px radius) are pushed to `kept`. */
export function convertValue(scales, prop, value, kept = []) {
  const p = prop.toLowerCase();
  const t = value.trim();
  if (p === 'font-weight') {
    const m = /^(\d{3})$/.exec(t);
    if (m) return v(nearest(scales.weight, Number(m[1])).name);
    return t === 'bold' ? 'var(--ds-weight-bold)' : value;
  }
  if (p === 'z-index') return /^-?\d+$/.test(t) ? v(nearest(scales.z, Number(t)).name) : value;
  if (p === 'line-height') {
    if (/^\d*\.?\d+$/.test(t) && scales.ratio.length) { const r = nearest(scales.ratio, Number(t)); return Math.abs(r.n - Number(t)) <= 0.06 ? v(r.name) : value; }
    const m = /^(\d*\.?\d+)px$/.exec(t);
    if (m && scales.leadingPx.length) return v(nearest(scales.leadingPx, Number(m[1])).name);
    return value;
  }
  if (p === 'letter-spacing') {
    return value.replace(/-?\d*\.?\d+(px|em)\b/g, (raw, unit) => {
      const em = unit === 'px' ? parseFloat(raw) / 16 : parseFloat(raw);
      return em > 0.005 ? raw : v(nearest(scales.tracking, em).name);
    });
  }
  let out = value;
  if (/^(?:transition|animation)/.test(p)) {
    out = out.replace(/(?<![\w.-])(\d*\.?\d+)(ms|s)\b/g, (raw, n, unit) => v(nearest(scales.duration, unit === 's' ? Number(n) * 1000 : Number(n)).name));
    out = out.replace(/cubic-bezier\([^)]*\)/g, 'var(--ds-ease-standard)');
    return out;
  }
  if (/radius/.test(p)) {
    return out.replace(/(?<![\w.-])(\d*\.?\d+)(px|rem)\b/g, (raw, n, unit) => radiusToken(scales, Number(n) * (unit === 'rem' ? 16 : 1), kept) ?? raw);
  }
  if (/shadow|gradient|color|background|fill|stroke(?!-width)/.test(p) || /gradient\(/.test(out)) return value;
  // Lengths; a zero inside min(), max() or clamp() keeps a unit (var(--ds-space-0))
  return out.replace(/(?<![\w.#-])(-?)(\d*\.?\d+)(px|rem)\b/g, (raw, sign, n, unit, offset, whole) => {
    const px = Number(n) * (unit === 'rem' ? 16 : 1);
    if (px === 0) return /(?:min|max|clamp)\([^()]*$/.test(whole.slice(0, offset)) ? 'var(--ds-space-0)' : '0';
    const token = lengthToken(scales, p, px, kept);
    return token ? neg(token, sign === '-') : raw;
  });
}

/** The CSS with its declarations converted, the list of changes, and the values kept because no
 *  step is near them (for a person to decide). */
export function convertCss(scales, css) {
  const changes = [];
  const kept = [];
  const lines = css.split('\n');
  const out = lines.map((line, i) => {
    if (/design-allow/.test(line) || /design-allow/.test(lines[i - 1] ?? '')) return line;
    return line.replace(/(^|[{;\s])([a-zA-Z-]+)(\s*:\s*)([^;{}]+?)(\s*(?:;|$|(?=})))/g, (all, pre, prop, colon, value, end) => {
      if (prop.startsWith('-') && !prop.startsWith('--')) return all; // vendor prefixes stay as they are
      if (/var\(--ds-/.test(value) && !/\d(?:px|rem|ms|s)\b/.test(value)) return all;
      const notes = [];
      const next = convertValue(scales, prop, value, notes);
      for (const n of notes) kept.push({ line: i + 1, prop, value: n.raw, reason: n.reason });
      if (next === value) return all;
      changes.push({ line: i + 1, prop, from: value.trim(), to: next.trim() });
      return pre + prop + colon + next + end;
    });
  });
  return { css: out.join('\n'), changes, kept };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const write = args.includes('--write');
  const at = args.indexOf('--tokens');
  const tokensPath = at >= 0 ? args[at + 1] : 'src/foundation/design-tokens.css';
  const files = args.filter((a, i) => !a.startsWith('--') && (at < 0 || i !== at + 1));
  if (!files.length) {
    console.error('usage: node scripts/design-codemod.mjs [--tokens src/foundation/design-tokens.css] [--write] <css files…>');
    process.exit(2);
  }
  const scales = readScales(readFileSync(tokensPath, 'utf8'));
  let total = 0;
  for (const file of files) {
    const { css, changes, kept } = convertCss(scales, readFileSync(file, 'utf8'));
    total += changes.length;
    for (const c of changes) console.log(`${file}:${c.line}  ${c.prop}: ${c.from} → ${c.to}`);
    for (const k of kept) console.log(`${file}:${k.line}  ${k.prop}: ${k.value} kept (${k.reason}; a token of your own or design-allow)`);
    if (write && changes.length) writeFileSync(file, css);
  }
  console.log(`design-codemod: ${total} change${total === 1 ? '' : 's'}${write ? ' written' : ' (dry run; --write applies them)'}`);
}
