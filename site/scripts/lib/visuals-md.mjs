// The Markdown form of the foundation visuals (`<!-- widget: v-… -->`): the numbers each chart
// draws, as tables, for agents reading the .md twins. Same data as src/visuals (visuals.mjs).

import { readFileSync } from 'node:fs';

/** The redline scenes' measures (shared with src/visuals/spacing.tsx). */
const REDLINES = JSON.parse(readFileSync(new URL('../../src/visuals/redlines.json', import.meta.url), 'utf8'));
const pxOf = (v) => { const m = /^calc\(([\d.]+)px \* ([\d.]+)\)$/.exec(String(v ?? '')); return m ? +m[1] * +m[2] : parseFloat(String(v ?? '')) || null; };
let SCREENS = null;
const screens = () => (SCREENS ??= JSON.parse(readFileSync(new URL('../../src/visuals/screens.json', import.meta.url), 'utf8')));
const SPACE_STEPS = [0, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48];

const esc = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.map(esc).join(' | ')} |`)].join('\n');
const pct = (l) => Math.round(l * 100);
const grade = (r, need) => (r >= need ? (r >= 7 && need >= 4.5 ? 'AAA' : need >= 4.5 ? 'AA' : '3:1') : 'not here');
const MODES = ['light', 'dark'];

const V = {
  'v-colour-ladder'(arg, { visuals: v }) {
    return MODES.map((m) => {
      const k = `finance:${m}`;
      const lim = v.limits[k];
      return `${m === 'light' ? 'Light' : 'Dark'} (Finance): a grey reaches 3:1 on the page at L ${pct(lim['3'])}, 4.5:1 at L ${pct(lim['4.5'])}, 7:1 at L ${pct(lim['7'])} (OKLCH).\n\n${table(['#', 'Role', 'Token', 'Hex', 'OKLCH L', 'To page', 'To box', 'To the step before'], v.ladder[k].map((s, i) => [String(i + 1), s.role, `\`${s.token}\``, s.hex, String(pct(s.l)), `${s.page}:1`, `${s.box}:1`, s.prev ? `${s.prev}:1` : '']))}`;
    }).join('\n\n');
  },
  'v-contrast-scale'(arg, { visuals: v }) {
    const l = v.matrix['finance:light'], d = v.matrix['finance:dark'];
    return `Text and mark colours on the box (Finance); words need 4.5:1, icons and marks 3:1.\n\n${table(['Token', 'Needs', 'Light', 'Dark'], l.rows.map((r, i) => [`\`${r.token}\``, `${r.need}:1`, `${r.cells[1]}:1`, `${d.rows[i].cells[1]}:1`]))}`;
  },
  'v-contrast-matrix'(arg, { visuals: v }) {
    return MODES.map((m) => {
      const x = v.matrix[`finance:${m}`];
      return `${m === 'light' ? 'Light' : 'Dark'} (Finance):\n\n${table(['Text colour', 'Needs', ...x.bg.map((g) => `${g.label} (\`${g.token}\`)`)], x.rows.map((r) => [`\`${r.token}\``, `${r.need}:1`, ...r.cells.map((c) => `${c} ${grade(c, r.need)}`)]))}`;
    }).join('\n\n');
  },
  'v-brand-derivation'(arg, { visuals: v, tokens }) {
    const brands = Object.keys(v.keys);
    const keys = table(['Brand key', ...brands], v.keys[brands[0]].map((k, i) => [`\`${k.key}\``, ...brands.map((b) => (v.keys[b][i].set ? v.keys[b][i].raw : `default (${v.keys[b][i].raw})`))]));
    const derived = brands.map((b) => `${b}:\n\n${table(['Token', 'How', 'Light', 'Dark', 'Check light', 'Check dark'], v.derive[`${b}:light`].map((s, i) => {
      const d = v.derive[`${b}:dark`][i];
      return [`\`${s.token}\``, s.how, `${s.hex} (L ${pct(s.l)} C ${s.c} H ${s.h})`, `${d.hex} (L ${pct(d.l)} C ${d.c} H ${d.h})`, s.ratio ? `${s.check} ${s.ratio}:1` : '', d.ratio ? `${d.check} ${d.ratio}:1` : ''];
    }))}`).join('\n\n');
    void tokens;
    return `${keys}\n\nDerived tones per brand (OKLCH L × 100, chroma, hue):\n\n${derived}`;
  },
  'v-brand-plane'(arg, { visuals: v }) {
    return table(['Brand', 'Hue', 'core L/C', 'text L/C', 'mark L/C', 'soft L/C'], Object.keys(v.keys).map((b) => {
      const d = v.derive[`${b}:light`];
      const f = (t) => { const s = d.find((x) => x.token === t); return `${pct(s.l)} / ${s.c}`; };
      return [b, `${d[0].h}°`, f('--ds-color-accent'), f('--ds-color-text-accent'), f('--ds-color-indicator'), f('--ds-color-accent-soft')];
    }));
  },
  'v-brand-sheets'(arg, { visuals: v }) {
    const keys = ['--ds-color-bg-page', '--ds-color-bg-surface', '--ds-color-text', '--ds-color-accent', '--ds-color-text-accent', '--ds-color-accent-soft'];
    return table(['Token', ...Object.keys(v.keys).flatMap((b) => [`${b} light`, `${b} dark`])], keys.map((t) => [`\`${t}\``, ...Object.keys(v.keys).flatMap((b) => [v.palettes[`${b}:light`][t], v.palettes[`${b}:dark`][t]])]));
  },
  'v-colour-vision'(arg, { visuals: v }) {
    const d = v.cvd['finance:light'];
    return `Data colours (Finance, light) under simulated colour vision (Machado 2009, severity 1); distances OKLab × 100, under ${v.deMin} two fills read as one.\n\n${table(['View', 'Nearest meaning pair', 'Nearest series pair', 'In / out'], v.cvdKinds.map((k) => {
      const x = d.views[k.id];
      return [k.label, `${x.meaning.a} / ${x.meaning.b}: ${x.meaning.de}`, `${x.series.a} / ${x.series.b}: ${x.series.de}`, String(x.inOut)];
    }))}`;
  },
  'v-space-scale'(arg, { tokens }) {
    return `The space steps, the ratio to the step before, and the tokens that read each step.\n\n${table(['Step', 'Ratio', 'Read by'], SPACE_STEPS.map((n, i) => {
      const users = tokens.index.filter((t) => t.level >= 2 && !t.name.startsWith('--ds-space-') && new RegExp(`var\\(--ds-space-${n}\\)(?![\\d_])`).test(t.raw)).map((t) => `\`${t.name}\``);
      return [`${n} (\`--ds-space-${n}\`)`, i > 1 ? `×${(n / SPACE_STEPS[i - 1]).toFixed(2)}` : '', users.join(', ')];
    }))}`;
  },
  'v-redline'(arg, { tokens }) {
    const sc = REDLINES[arg ?? 'row'];
    if (!sc) throw new Error(`redline scene ${arg} missing in redlines.json`);
    const byName = new Map(tokens.index.map((t) => [t.name, t]));
    return `${sc.label}, measured on the real components (touch; a mouse tightens controls):\n\n${table(['What', 'Token', 'Touch', 'Mouse'], sc.specs.map((x) => {
      const t = byName.get(x.token);
      if (!t) throw new Error(`redline ${arg}: no token ${x.token}`);
      const fine = t.presets?.['media:pointer-fine'];
      return [x.what, `\`${x.token}\``, `${pxOf(t.light)} px`, fine != null ? `${pxOf(fine)} px` : 'same'];
    }))}\n\n*Takeaway:* ${sc.take}`;
  },
  'v-type-plot'(arg, { tokens }) {
    const lead = new Map(tokens.index.filter((t) => /^--ds-leading-\d+$/.test(t.name)).map((t) => [t.name.replace('leading', 'type'), pxOf(t.light)]));
    const steps = tokens.index.filter((t) => /^--ds-type-\d+$/.test(t.name) && lead.has(t.name)).map((t) => [pxOf(t.light), lead.get(t.name), t.name]).sort((a, b) => b[0] - a[0]);
    return `${table(['Size', 'Line height', 'Ratio', 'Token'], steps.map(([sz, l, n]) => [`${sz} px`, `${l} px`, `×${(l / sz).toFixed(2)}`, `\`${n}\``]))}\n\n*Takeaway:* line height falls from 1.43 times the size at 14 to 1.21 at 34; every line height is a whole pixel.`;
  },
  'v-type-floor'() {
    return '| Size | Use |\n|---|---|\n| 12 | tab labels and badges only |\n| 13 | not on the scale |\n| 14 | the floor: second lines, labels, help |\n| 16 | reading text |\n\n*Takeaway:* 14 px is the smallest size for words a person has to read.';
  },
  'v-numerals'() {
    return 'A column of amounts in proportional and in tabular figures, with a mark at each decimal point: tabular figures (the kit) keep the points on one line, proportional ones drift. Money is always `tabular-nums`.';
  },
  'v-shape-presets'(arg, { tokens }) {
    const steps = ['sharp', 'medium', 'soft', 'round', 'rounder'];
    const list = tokens.index.filter((t) => t.name.startsWith('--ds-radius-') && t.presets && steps.some((s) => t.presets[`shape:${s}`] != null));
    return `The same small screen (a box of rows, a button, a chip) in each shape step:\n\n${table(['Token', ...steps], list.map((t) => [`\`${t.name}\``, ...steps.map((s) => t.presets[`shape:${s}`] ?? '')]))}\n\n*Takeaway:* only the radii move, together; medium is the default.`;
  },
  'v-elevation'() {
    return 'A box at each elevation step (flat, raised, medium, deep, floating), in light and dark mode. Light lifts the box with a shadow; dark keeps the line at every step. Flat is the default.';
  },
  'v-motion-curves'(arg, { tokens }) {
    return `Each easing as a graph with a moving dot and ball (slowed down to read):\n\n${table(['Token', 'Curve'], tokens.index.filter((t) => /^--ds-ease-/.test(t.name)).map((t) => [`\`${t.name}\``, t.light]))}\n\n*Takeaway:* entrances decelerate, exits accelerate, the lens springs past its end and settles; reduced motion stops them.`;
  },
  'v-money-colours'() {
    return 'A booking list and an in/out chart, once as most people see it and once through a colour-vision filter: income green with a plus, spending in ink with a real minus, red only for a reminder or an error. Without red-green vision the colours merge; the signs, the status word and the legend still say it.';
  },
  'v-icon-gallery'(arg, { tokens, icons }) {
    const tok = (n) => pxOf(tokens.index.find((t) => t.name === n)?.light);
    const slots = [['--ds-icon-sm', '--ds-stroke-firm', 'chips, field ends, inline'], ['--ds-icon-md', '--ds-stroke-medium', 'buttons, search, banners'], ['--ds-icon', '--ds-icon-stroke', 'the default: sidebar, a bare row lead'], ['--ds-icon-lg', '--ds-icon-stroke', 'head and close buttons, row end icons, swipe actions, the accent tab'], ['--ds-icon-xl', '--ds-icon-stroke', 'tile glyphs']];
    const cats = [...new Set(icons.map((i) => i.category))];
    return [
      `Every icon by category (${icons.length} in ${cats.length} categories); on the page with search and a detail view of each glyph on its 24 grid.`,
      table(['Slot', 'Size', 'Stroke', 'Line on screen', 'Where'], slots.map(([s, k, w]) => [`\`${s}\``, `${tok(s)} px`, `\`${k}\` ${tok(k)}`, `${((tok(k) * tok(s)) / 24).toFixed(2)} px`, w])),
      ...cats.map((c) => `**${c}**\n\n${table(['Name', 'Keywords'], icons.filter((i) => i.category === c).map((i) => [`\`${i.name}\``, i.keywords.join(', ')]))}`),
      '*Takeaway:* small slots take a firmer stroke, so the line on screen stays near 1.5 px from 16 to 22 px.',
    ].join('\n\n');
  },
  'v-icon-grid'() {
    return `${table(['Icon', 'Keyline'], [['`clock`', 'circle Ø 20'], ['`calendar`', 'square 18'], ['`file`', 'upright 16 × 20'], ['`card`', 'wide 20 × 16']])}\n\nEach drawn on the 24 grid with 2 px padding.\n\n*Takeaway:* every glyph takes the keyline of its shape, so round, square, upright and wide icons look the same size side by side.`;
  },
  'v-icon-text'(arg, { tokens }) {
    const tok = (n) => pxOf(tokens.index.find((t) => t.name === n)?.light);
    return `A button ("Rechnung erfassen" with plus) and two rows (a bell lead, a receipt tile with an amount), measured:\n\n${table(['Measure', 'Token', 'px'], [['button icon', '`--ds-icon-md`', tok('--ds-icon-md')], ['icon to the words', '`--ds-space-8`', tok('--ds-space-8')], ['row lead icon', '`--ds-icon`', tok('--ds-icon')], ['icon tile', '`--ds-ichip-size`', tok('--ds-ichip-size')]])}\n\n*Takeaway:* the icon grows with the words beside it, about 1.1 to 1.3 times the text size; icon and words share one centre line.`;
  },
  'v-icon-tiles'() {
    return `${table(['Tile', 'Size'], [['`IconChip size="sm"`', '22 px'], ['`IconChip` (default)', '28 px'], ['`IconChip size="md"`', '40 px'], ['`IconChip size="lg"`', '56 px']])}\n\nEight data colours, round with initials for people, outline for planned, neutral for settings.\n\n*Takeaway:* a tile carries a category: one data colour per meaning, a white glyph at 56 % of the tile.`;
  },
  'v-app-icons'(arg, { visuals: v, tokens }) {
    const ratio = tokens.index.find((t) => t.name === '--ds-ratio-logo-glyph')?.light;
    return `${table(['App', 'Field', 'Glyph colour', 'Contrast', 'Nearest app (ΔE)'], v.logos.map((l) => [l.brand, l.field, l.ink, `${l.ratio.toFixed(1)}:1`, `${l.nearest.brand} (${l.nearest.de.toFixed(0)})`]))}\n\nShown as tiles, on a phone home screen, at 16, 32, 64 and 120 px, and maskable with the safe circle. Glyph at ${Math.round(ratio * 100)} % of the tile, corner radius 22.5 %.\n\n*Takeaway:* one flat field per app in its brand core, a glyph from the same icon set; the fields stay far apart so the apps are told apart on a home screen.`;
  },
  'v-screens'() {
    const s = screens();
    return `Screenshots of the screen templates (demo data) on a phone and a desktop, light and dark:\n\n${table(['Screen', 'Phone', 'Desktop'], s.templates.map((t) => [t.title, ...['phone', 'desktop'].map((d) => { const x = s.shots.find((y) => y.template === t.id && y.device === d && y.theme === 'light'); return `${x.cssWidth} × ${x.cssHeight}, \`screens/${t.id}-${d}-light.webp\``; })]))}\n\n*Takeaway:* one screen, two shapes: a tab bar and boxes 20 from the side on the phone, the same content beside a sidebar from 900.`;
  },
  'v-margins'() {
    return `${table(['Width', 'Sidebar', 'Margin left / right', 'Content'], screens().margins.map((m) => [m.width, m.sidebar || 'tab bar', `${m.left} / ${m.right}`, m.block]))}\n\n*Takeaway:* the page margin grows in steps with the screen and the sidebar takes a fixed width; the content block gets the rest.`;
  },
};

export function visualMarkdown(id, arg, data) {
  const f = V[id];
  if (!f) throw new Error(`visual ${id} has no Markdown form (scripts/lib/visuals-md.mjs)`);
  return f(arg, data);
}
