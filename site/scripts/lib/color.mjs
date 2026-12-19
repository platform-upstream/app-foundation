// Colour maths for the token generator: parse CSS colours (hex, rgb(), named basics), mix them
// as CSS color-mix() does (srgb and oklab, premultiplied alpha), WCAG contrast. Same formulas as
// design-core.ts (contrastRatio, lightness) so the site shows what the kit measures.

export function parseColor(input) {
  const s = String(input).trim().toLowerCase();
  if (s === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  if (s === 'white') return { r: 255, g: 255, b: 255, a: 1 };
  if (s === 'black') return { r: 0, g: 0, b: 0, a: 1 };
  let m = /^#([0-9a-f]{3,8})$/.exec(s);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('');
    if (h.length !== 6 && h.length !== 8) return null;
    const n = (i) => parseInt(h.slice(i, i + 2), 16);
    return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? n(6) / 255 : 1 };
  }
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[/,]\s*([\d.]+%?))?\s*\)$/.exec(s);
  if (m) {
    const a = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    return { r: +m[1], g: +m[2], b: +m[3], a };
  }
  return null;
}

const toLinear = (c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const fromLinear = (v) => { const c = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055; return Math.max(0, Math.min(255, c * 255)); };

export function toOklab({ r, g, b }) {
  const lr = toLinear(r), lg = toLinear(g), lb = toLinear(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function fromOklab([L, A, B]) {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return {
    r: fromLinear(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    g: fromLinear(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    b: fromLinear(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  };
}

/** color-mix(in <space>, c1 p1, c2 p2) with CSS's percentage normalisation. */
export function mix(space, c1, p1, c2, p2) {
  if (p1 == null && p2 == null) { p1 = 50; p2 = 50; } else if (p1 == null) p1 = 100 - p2; else if (p2 == null) p2 = 100 - p1;
  const sum = p1 + p2;
  if (sum <= 0) return null;
  const alphaMult = sum < 100 ? sum / 100 : 1;
  const w1 = p1 / sum, w2 = p2 / sum;
  const a = c1.a * w1 + c2.a * w2;
  let out;
  if (space === 'oklab') {
    const o1 = toOklab(c1).map((v) => v * c1.a), o2 = toOklab(c2).map((v) => v * c2.a);
    const o = o1.map((v, i) => (a ? (v * w1 + o2[i] * w2) / a : 0));
    out = fromOklab(o);
  } else {
    const ch = (k) => (a ? (c1[k] * c1.a * w1 + c2[k] * c2.a * w2) / a : 0);
    out = { r: ch('r'), g: ch('g'), b: ch('b') };
  }
  return { r: out.r, g: out.g, b: out.b, a: a * alphaMult };
}

export function composite(top, bottom) {
  const a = top.a + bottom.a * (1 - top.a);
  if (a === 0) return { r: 0, g: 0, b: 0, a: 0 };
  const ch = (k) => (top[k] * top.a + bottom[k] * bottom.a * (1 - top.a)) / a;
  return { r: ch('r'), g: ch('g'), b: ch('b'), a };
}

export function luminance({ r, g, b }) {
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/** WCAG contrast of fg over bg (fg composited over bg first, bg over white). */
export function contrast(fg, bg) {
  const ground = bg.a < 1 ? composite(bg, { r: 255, g: 255, b: 255, a: 1 }) : bg;
  const front = fg.a < 1 ? composite(fg, ground) : fg;
  const l1 = luminance(front), l2 = luminance(ground);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export function toHex({ r, g, b, a }) {
  const h = (v) => Math.round(v).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}${a < 1 ? h(a * 255) : ''}`;
}

/** OKLCH of a colour (L 0–1, C, H in degrees; H is 0 for a grey). */
export function oklch(c) {
  const [L, A, B] = toOklab(c);
  const C = Math.hypot(A, B);
  const H = C < 0.002 ? 0 : (Math.atan2(B, A) * 180 / Math.PI + 360) % 360;
  return { l: L, c: C, h: H };
}

/** Distance of two colours in OKLab, × 100 (about 2 is the smallest step an eye sees side by side). */
export function deltaE(c1, c2) {
  const a = toOklab(c1), b = toOklab(c2);
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 100;
}

// Colour vision deficiency (Machado, Oliveira and Fernandes 2009, severity 1), on linear RGB; the
// achromatic view keeps only the luminance. The same matrices drive the site's SVG filters.
export const CVD = {
  protan: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deutan: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritan: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
  achroma: [0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722],
};
export function simulate(c, kind) {
  const m = CVD[kind];
  const lin = [toLinear(c.r), toLinear(c.g), toLinear(c.b)];
  const out = [0, 1, 2].map((i) => Math.max(0, Math.min(1, m[i * 3] * lin[0] + m[i * 3 + 1] * lin[1] + m[i * 3 + 2] * lin[2])));
  return { r: fromLinear(out[0]), g: fromLinear(out[1]), b: fromLinear(out[2]), a: c.a };
}
