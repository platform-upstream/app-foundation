// Tokens from the CSS source of truth (frontendregistry/sources/design/tokens.css) and the
// lab's brand blocks (examples/design-lab/src/brand.css): every custom property with its level,
// description (the comment on its line), raw expression and resolved values in light and dark,
// per brand and per preset; then DTCG 2025.10 files (tokens.json, one override file per mode
// context, resolver.json).
import postcss from 'postcss';
import { parseColor, mix, contrast, toHex } from './color.mjs';

const LEVEL_HEADERS = [/=+\s*0\. Brand/, /=+\s*1\. Base/, /=+\s*2\. Semantic/, /=+\s*3\. Component/];

function contextOf(decl, file) {
  const parts = [];
  let selector = '';
  for (let n = decl.parent; n && n.type !== 'root'; n = n.parent) {
    if (n.type === 'rule') selector = n.selector;
    else if (n.type === 'atrule' && n.name !== 'layer') parts.unshift(`@${n.name} ${n.params}`);
  }
  const sel = selector.replace(/\s+/g, ' ').trim();
  if (file === 'brand') {
    const m = /\[data-brand='(\w+)'\]/.exec(sel);
    return m ? `brand:${m[1]}` : null;
  }
  const media = parts.join(' ');
  let m;
  if ((m = /^:root\[data-ds-([\w-]+)='([\w-]+)'\]/.exec(sel))) return `${m[1]}:${m[2]}`;
  if ((m = /^:root\[data-text-size='(\w+)'\]/.exec(sel))) return `text:${m[1]}`;
  if (sel !== ':root') return null;
  if (!media) return 'base';
  if (/width < 360px/.test(media)) return 'media:narrow';
  if (/pointer: fine/.test(media)) return 'media:pointer-fine';
  if (/3dppx/.test(media)) return 'media:hires';
  if (/@supports not/.test(media)) return 'media:no-backdrop';
  if (/reduced-transparency/.test(media)) return 'media:reduced-transparency';
  if (/prefers-contrast: more/.test(media)) return 'media:contrast-more';
  if (/reduced-motion/.test(media)) return 'media:reduced-motion';
  return `media:${media}`;
}

/** Splits `a, b, c` at top-level commas. */
function splitArgs(s) {
  const out = [];
  let depth = 0, cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** Replaces each `fn(` … `)` call (balanced) with replace(argsText). */
function replaceCalls(s, fn, replace) {
  let out = '';
  let i = 0;
  const re = new RegExp(`(?<![\\w-])${fn}\\(`, 'g');
  let m;
  while ((m = re.exec(s))) {
    let depth = 1, j = m.index + m[0].length;
    for (; j < s.length && depth; j++) { if (s[j] === '(') depth++; else if (s[j] === ')') depth--; }
    out += s.slice(i, m.index) + replace(s.slice(m.index + m[0].length, j - 1));
    i = j;
    re.lastIndex = j;
  }
  return out + s.slice(i);
}

export function readTokens(tokensCss, brandCss) {
  const tokens = new Map(); // name -> { name, level, description, values: { ctx: raw }, order }
  const levelAt = [];
  const root = postcss.parse(tokensCss);
  root.walkComments((c) => {
    LEVEL_HEADERS.forEach((re, level) => { if (re.test(c.text)) levelAt.push({ line: c.source.start.line, level }); });
  });
  const levelOf = (line) => { let l = 3; for (const h of levelAt) if (line >= h.line) l = h.level; return l; };
  let order = 0;
  const take = (tree, file) => {
    tree.walkDecls((d) => {
      if (!d.prop.startsWith('--')) return;
      const ctx = contextOf(d, file);
      if (!ctx) return;
      const t = tokens.get(d.prop) ?? { name: d.prop, level: null, description: '', values: {}, order: order++ };
      t.values[ctx] = d.value.replace(/\s+/g, ' ').trim();
      if (ctx === 'base') {
        t.level = levelOf(d.source.start.line);
        const next = d.next();
        if (next?.type === 'comment' && next.source.start.line === d.source.end.line) t.description = next.text.replace(/\s+/g, ' ').trim();
      }
      tokens.set(d.prop, t);
    });
  };
  take(root, 'tokens');
  take(postcss.parse(brandCss), 'brand');
  // Tokens only a preset or a brand sets (none expected) keep level 3
  for (const t of tokens.values()) if (t.level === null) t.level = t.name.startsWith('--brand-') ? 0 : 3;
  return [...tokens.values()];
}

const PRESET_CTX = /^(shape|list|density|surface|sel|accent2|elevation|sheet|text|chip|head|nav|align):/;

/** A resolver over the token table for one situation: { mode: 'light'|'dark', brand, presets: [ctx] }. */
export function makeResolver(tokens) {
  const byName = new Map(tokens.map((t) => [t.name, t]));
  return function resolver({ mode = 'light', brand = null, presets = [], media = [] } = {}) {
    const memo = new Map();
    const rawOf = (name) => {
      const t = byName.get(name);
      if (!t) return null;
      if (brand && t.values[`brand:${brand}`] !== undefined) return t.values[`brand:${brand}`];
      for (const p of [...media].reverse()) if (t.values[p] !== undefined) return t.values[p];
      for (const p of [...presets].reverse()) if (t.values[p] !== undefined) return t.values[p];
      return t.values.base ?? null;
    };
    const expand = (expr, depth = 0) => {
      if (depth > 40) return expr;
      let s = replaceCalls(expr, 'var', (args) => {
        const [name, ...fb] = splitArgs(args);
        const v = value(name, depth + 1);
        if (v !== null) return v;
        return fb.length ? expand(fb.join(', '), depth + 1) : `var(${args})`;
      });
      s = replaceCalls(s, 'light-dark', (args) => {
        const [l, d] = splitArgs(args);
        return expand(mode === 'dark' ? d : l, depth + 1);
      });
      return s;
    };
    const value = (name, depth = 0) => {
      if (memo.has(name)) return memo.get(name);
      const raw = rawOf(name);
      if (raw === null) return null;
      memo.set(name, raw); // cycle guard
      const v = expand(raw, depth);
      memo.set(name, v);
      return v;
    };
    return { value, expand };
  };
}

/** A CSS colour expression (after var/light-dark expansion) as RGBA, or null. */
export function evalColor(expr) {
  const s = expr.trim();
  const m = /^color-mix\((.*)\)$/s.exec(s);
  if (m) {
    const [space, a, b] = splitArgs(m[1]);
    const sp = /in (oklab|srgb)/.exec(space)?.[1];
    if (!sp || !a || !b) return null;
    const part = (p) => {
      const pm = /^(.*?)\s+([\d.]+)%$/s.exec(p) ?? /^([\d.]+)%\s+(.*)$/s.exec(p);
      if (!pm) return { c: evalColor(p), pct: null };
      return /^[\d.]+$/.test(pm[1]) ? { c: evalColor(pm[2]), pct: +pm[1] } : { c: evalColor(pm[1]), pct: +pm[2] };
    };
    const A = part(a), B = part(b);
    if (!A.c || !B.c) return null;
    return mix(sp, A.c, A.pct, B.c, B.pct);
  }
  return parseColor(s);
}

/** A length/time/number expression as { value, unit }, or null. */
export function evalNumber(expr) {
  let s = expr.trim();
  let m = /^(-?[\d.]+)(px|ms|s|%)?$/.exec(s);
  if (m) return { value: +m[1], unit: m[2] ?? '' };
  if (!/^calc\(/.test(s)) return null;
  s = s.replace(/calc\(/g, '(');
  const units = new Set([...s.matchAll(/[\d.](px|ms|%)/g)].map((x) => x[1]));
  if (units.size > 1 || /[a-df-z]/i.test(s.replace(/px|ms/g, ''))) return null;
  const js = s.replace(/px|ms|%/g, '');
  if (!/^[\d.\s+\-*/()]+$/.test(js)) return null;
  try {
    const value = Function(`"use strict"; return (${js});`)();
    return Number.isFinite(value) ? { value: Math.round(value * 1000) / 1000, unit: [...units][0] ?? '' } : null;
  } catch { return null; }
}

function typeOf(name, resolved) {
  if (/^--ds-(weight|[\w-]*-weight)/.test(name) && /^\d+$/.test(resolved)) return 'fontWeight';
  if (/^--(?:brand|ds)-font(?!-adjust)/.test(name)) return 'fontFamily';
  if (/cubic-bezier\(/.test(resolved) && /^cubic-bezier\([^)]*\)$/.test(resolved.trim())) return 'cubicBezier';
  if (evalColor(resolved)) return 'color';
  const n = evalNumber(resolved);
  if (n) return n.unit === 'px' ? 'dimension' : n.unit === 'ms' || n.unit === 's' ? 'duration' : 'number';
  if (/shadow/.test(name)) return 'shadow';
  return null;
}

/** DTCG path of a token name: --ds-color-text-muted → ['ds', 'color', 'text-muted']. */
export function pathOf(name) {
  const m = /^--(ds|brand)-([a-z0-9]+)(?:-(.+))?$/.exec(name);
  if (!m) return ['other', name.slice(2)];
  if (m[1] === 'brand') return ['brand', m[3] ? `${m[2]}-${m[3]}` : m[2]];
  return m[3] ? ['ds', m[2], m[3]] : ['ds', m[2]];
}

function dtcgValue(type, resolved) {
  if (type === 'color') {
    const c = evalColor(resolved);
    return { colorSpace: 'srgb', components: [c.r / 255, c.g / 255, c.b / 255].map((v) => Math.round(v * 10000) / 10000), alpha: Math.round(c.a * 1000) / 1000, hex: toHex({ ...c, a: 1 }) };
  }
  if (type === 'dimension') { const n = evalNumber(resolved); return { value: n.value, unit: 'px' }; }
  if (type === 'duration') { const n = evalNumber(resolved); return { value: n.unit === 's' ? n.value * 1000 : n.value, unit: 'ms' }; }
  if (type === 'number') { const n = evalNumber(resolved); return n.unit === '%' ? n.value / 100 : n.value; }
  if (type === 'fontWeight') return +resolved;
  if (type === 'cubicBezier') return /cubic-bezier\(([^)]*)\)/.exec(resolved)[1].split(',').map((v) => +v.trim());
  if (type === 'fontFamily') return splitArgs(resolved).map((f) => f.replace(/^['"]|['"]$/g, ''));
  return resolved;
}

export const BRANDS = ['finance', 'paper', 'omni', 'acme'];

/** The fill an "on" token's glyphs sit on (null: an ordinary colour, measured on page and box). */
export function onGround(name) {
  const data = /^--ds-color-data-(\d)-on$/.exec(name);
  if (data) return [`--ds-color-data-${data[1]}`];
  const fixed = { '--ds-color-text-on-accent': ['--ds-color-accent'], '--ds-color-text-on-primary': ['--ds-color-primary'], '--ds-color-text-on-strong': ['--ds-color-strong'], '--ds-color-text-on-white': ['--ds-color-bg-white'] };
  if (fixed[name]) return fixed[name];
  if (name === '--ds-color-text-on-color') return [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `--ds-color-data-${n}`);
  return null;
}

/**
 * The flat index (site, MCP): one entry per token with resolved values per situation and
 * contrast against the page and the box for colours.
 */
export function buildIndex(tokens) {
  const resolver = makeResolver(tokens);
  const situations = { light: resolver({ mode: 'light' }), dark: resolver({ mode: 'dark' }) };
  for (const b of BRANDS) {
    situations[`${b}:light`] = resolver({ mode: 'light', brand: b });
    situations[`${b}:dark`] = resolver({ mode: 'dark', brand: b });
  }
  const presetCtx = [...new Set(tokens.flatMap((t) => Object.keys(t.values)).filter((c) => PRESET_CTX.test(c)))].sort();
  const mediaCtx = [...new Set(tokens.flatMap((t) => Object.keys(t.values)).filter((c) => c.startsWith('media:')))].sort();
  const grounds = {};
  for (const [k, r] of Object.entries(situations)) {
    grounds[k] = { page: evalColor(r.value('--ds-color-bg-page') ?? ''), surface: evalColor(r.value('--ds-color-bg-surface') ?? ''), text: evalColor(r.value('--ds-color-text') ?? '') };
  }
  const index = [];
  for (const t of tokens) {
    if (t.values.base === undefined) continue;
    const values = {};
    for (const [k, r] of Object.entries(situations)) values[k] = r.value(t.name);
    const type = typeOf(t.name, values.light ?? '');
    const entry = {
      name: t.name, path: pathOf(t.name), level: t.level, type, description: t.description, raw: t.values.base,
      light: values.light, dark: values.dark,
    };
    if (type === 'color') {
      entry.light = toHexOr(values.light);
      entry.dark = toHexOr(values.dark);
      entry.brands = Object.fromEntries(BRANDS.map((b) => [b, { light: toHexOr(values[`${b}:light`]), dark: toHexOr(values[`${b}:dark`]) }]));
      // Contrast: text-like tokens against the page and the box; grounds against the text
      const ground = /(?:bg|surface|page|fill|soft|wash|raised|sheet|track)/.test(t.name) && !/text|ink|on-/.test(t.name);
      entry.contrast = {};
      for (const k of ['light', 'dark', ...BRANDS.flatMap((b) => [`${b}:light`, `${b}:dark`])]) {
        const c = evalColor(values[k] ?? '');
        const g = grounds[k];
        if (!c || !g.page || !g.surface) continue;
        const own = onGround(t.name);
        const resolverOf = (key) => situations[key];
        if (own) {
          // A glyph colour on its own fill ("on" tokens): measured against that fill, the lowest of several
          const fills = own.map((n) => evalColor(resolverOf(k).value(n) ?? '')).filter(Boolean);
          if (fills.length) entry.contrast[k] = { on: round2(Math.min(...fills.map((f) => contrast(c, composite0(f, g.page))))) };
          continue;
        }
        entry.contrast[k] = ground
          ? { text: round2(contrast(g.text, composite0(c, g.page))) }
          : { page: round2(contrast(c, g.page)), surface: round2(contrast(c, g.surface)) };
      }
    } else if (Object.values(values).some((v) => v !== values.light)) {
      entry.brands = Object.fromEntries(BRANDS.map((b) => [b, { light: values[`${b}:light`], dark: values[`${b}:dark`] }]).filter(([, v]) => v.light !== values.light || v.dark !== values.dark));
    }
    const presets = {};
    for (const p of [...presetCtx, ...mediaCtx]) {
      if (t.values[p] === undefined) continue;
      const r = resolver(p.startsWith('media:') ? { media: [p] } : { presets: [p] });
      const v = r.value(t.name);
      presets[p] = type === 'color' ? toHexOr(v) : v;
    }
    if (Object.keys(presets).length) entry.presets = presets;
    index.push(entry);
  }
  return { index, situations: Object.keys(situations), presets: presetCtx, media: mediaCtx };
}

function composite0(c, ground) {
  if (c.a >= 1) return c;
  const a = c.a + ground.a * (1 - c.a);
  const ch = (k) => (c[k] * c.a + ground[k] * ground.a * (1 - c.a)) / a;
  return { r: ch('r'), g: ch('g'), b: ch('b'), a };
}
const round2 = (n) => Math.round(n * 100) / 100;
function toHexOr(v) { const c = v == null ? null : evalColor(v); return c ? toHex(c) : v; }

/** DTCG 2025.10: the base file (light, default brand, default presets) with aliases where the
 *  CSS is a plain var(), one override file per context, and a resolver document. */
export function buildDtcg(tokens, index) {
  const byName = new Map(index.map((e) => [e.name, e]));
  const raw = new Map(tokens.map((t) => [t.name, t]));
  const tree = {};
  const insert = (target, path, token) => {
    let node = target;
    for (let i = 0; i < path.length - 1; i++) {
      const k = path[i];
      if (node[k] && '$value' in node[k]) node[k] = { $root: node[k] };
      node = node[k] ??= {};
    }
    const last = path[path.length - 1];
    if (node[last] && !('$value' in node[last])) node[last].$root = token; else node[last] = token;
  };
  const refOf = (name) => {
    const e = byName.get(name);
    if (!e) return null;
    return `{${e.path.join('.')}}`;
  };
  for (const e of index) {
    const t = raw.get(e.name);
    const plainVar = /^var\((--[\w-]+)\)$/.exec(t.values.base);
    let token;
    if (plainVar && byName.has(plainVar[1]) && byName.get(plainVar[1]).type === e.type) token = { $value: refOf(plainVar[1]) };
    else if (e.type && e.type !== 'shadow') {
      try { token = { $value: dtcgValue(e.type, typeof e.light === 'string' && e.type !== 'color' ? e.light : (e.type === 'color' ? e.light : e.light)) }; } catch { token = { $value: e.light }; }
    } else token = { $value: e.light };
    if (e.type && e.type !== 'shadow') token.$type = e.type;
    else token.$type = 'string';
    if (e.description) token.$description = e.description;
    token.$extensions = { 'org.app-foundation.design': { css: e.name, level: e.level, expression: t.values.base } };
    insert(tree, e.path, token);
  }
  // Override sets per mode context: the tokens whose resolved value differs from light/default
  const contexts = { dark: (e) => e.dark };
  for (const b of BRANDS) {
    contexts[`${b}-light`] = (e) => (e.type === 'color' ? e.brands?.[b]?.light : e.brands?.[b]?.light) ?? e.light;
    contexts[`${b}-dark`] = (e) => (e.type === 'color' ? e.brands?.[b]?.dark : e.brands?.[b]?.dark) ?? e.dark;
  }
  const sets = {};
  for (const [ctx, pick] of Object.entries(contexts)) {
    const set = {};
    for (const e of index) {
      const v = pick(e);
      if (v === undefined || v === null || v === e.light) continue;
      let value;
      try { value = e.type && e.type !== 'shadow' ? dtcgValue(e.type, v) : v; } catch { value = v; }
      insert(set, e.path, { $value: value, $type: e.type && e.type !== 'shadow' ? e.type : 'string' });
    }
    sets[ctx] = set;
  }
  const resolver = {
    name: 'design', version: '2025.10',
    description: 'Light and dark, per lab brand. Sources: tokens.json (light, module defaults) plus one override set per context.',
    sets: { base: { sources: [{ $ref: 'tokens.json' }] } },
    modifiers: {
      mode: {
        description: 'Theme, alone (module defaults) or with a lab brand',
        contexts: Object.fromEntries([['light', []], ...Object.keys(sets).map((c) => [c, [{ $ref: `modes/${c}.json` }]])]),
        default: 'light',
      },
    },
    resolutionOrder: [{ $ref: '#/sets/base' }, { $ref: '#/modifiers/mode' }],
  };
  return { tree, sets, resolver };
}
