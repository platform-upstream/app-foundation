// The Markdown form of the foundation visuals (`<!-- widget: v-… -->`): the numbers each chart
// draws, as tables, for agents reading the .md twins. Same data as src/visuals (visuals.mjs).

import { readFileSync } from 'node:fs';

/** The redline scenes' measures (shared with src/visuals/spacing.tsx). */
const REDLINES = JSON.parse(readFileSync(new URL('../../src/visuals/redlines.json', import.meta.url), 'utf8'));
const pxOf = (v) => { const m = /^calc\(([\d.]+)px \* ([\d.]+)\)$/.exec(String(v ?? '')); return m ? +m[1] * +m[2] : parseFloat(String(v ?? '')) || null; };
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
  'v-money-colours'() {
    return 'A booking list and an in/out chart, once as most people see it and once through a colour-vision filter: income green with a plus, spending in ink with a real minus, red only for a reminder or an error. Without red-green vision the colours merge; the signs, the status word and the legend still say it.';
  },
};

export function visualMarkdown(id, arg, data) {
  const f = V[id];
  if (!f) throw new Error(`visual ${id} has no Markdown form (scripts/lib/visuals-md.mjs)`);
  return f(arg, data);
}
