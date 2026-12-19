// The Markdown form of the site's interactive blocks (`<!-- widget: id arg -->`): an agent reading
// the .md twin gets the same facts as a table. The site renders the same ids as React widgets
// (src/widgets.tsx); both read the generated token, icon and props data.
import { mcpMarkdown } from './mcp-clients.mjs';
import { visualMarkdown } from './visuals-md.mjs';

const esc = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const value = (t, k) => {
  const v = t[k];
  if (v == null) return '';
  return String(v).length > 60 ? `${String(v).slice(0, 57)}…` : String(v);
};
const evalPx = (v) => {
  const m = /^calc\(([\d.]+)px \* ([\d.]+)\)$/.exec(String(v));
  return m ? `${+m[1] * +m[2]}px` : v;
};

function table(head, rows) {
  return [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.map(esc).join(' | ')} |`)].join('\n');
}

export const WIDGETS = {
  tokens(arg, { tokens }) {
    const list = tokens.index.filter((t) => t.name.startsWith(arg ?? '--ds-'));
    return table(['Token', 'Light', 'Dark', 'Description'], list.map((t) => [`\`${t.name}\``, evalPx(value(t, 'light')), evalPx(value(t, 'dark')), t.description]));
  },
  'colour-roles'(arg, { tokens }) {
    const list = tokens.index.filter((t) => t.type === 'color' && t.name.startsWith(arg ?? '--ds-color-'));
    return table(['Token', 'Light', 'Dark', 'Contrast light (page / box)', 'Contrast dark (page / box)'], list.map((t) => {
      const c = (k) => { const x = t.contrast?.[k]; if (!x) return ''; return x.text ? `text ${x.text}:1` : `${x.page}:1 / ${x.surface}:1`; };
      return [`\`${t.name}\``, t.light, t.dark, c('light'), c('dark')];
    }));
  },
  'brand-inputs'(arg, { tokens }) {
    const list = tokens.index.filter((t) => t.level === 0);
    return table(['Brand key', 'Default', 'Description'], list.map((t) => [`\`${t.name}\``, value(t, 'light'), t.description]));
  },
  'brand-palettes'(arg, { tokens }) {
    const keys = ['--ds-color-accent', '--ds-color-text-accent', '--ds-color-accent-soft', '--ds-color-bg-page', '--ds-color-bg-surface', '--ds-color-text'];
    const list = tokens.index.filter((t) => keys.includes(t.name));
    const brands = Object.keys(list[0]?.brands ?? {});
    return table(['Token', ...brands.flatMap((b) => [`${b} light`, `${b} dark`])], list.map((t) => [`\`${t.name}\``, ...brands.flatMap((b) => [t.brands[b].light, t.brands[b].dark])]));
  },
  'type-scale'(arg, { tokens }) {
    const list = tokens.index.filter((t) => /^--ds-type-\d+$/.test(t.name));
    const lead = new Map(tokens.index.filter((t) => /^--ds-leading-\d+$/.test(t.name)).map((t) => [t.name.replace('leading', 'type'), t]));
    return table(['Token', 'Size', 'Line height token', 'Line height'], list.map((t) => [`\`${t.name}\``, evalPx(t.light), lead.get(t.name)?.name ? `\`${lead.get(t.name).name}\`` : '', evalPx(lead.get(t.name)?.light ?? '')]));
  },
  'spacing-scale'(arg, { tokens }) {
    return table(['Token', 'Value'], tokens.index.filter((t) => /^--ds-space-[\d_]+$/.test(t.name)).map((t) => [`\`${t.name}\``, t.light]));
  },
  'radius-levels'(arg, { tokens }) {
    const steps = ['sharp', 'medium', 'soft', 'round', 'rounder'];
    const list = tokens.index.filter((t) => t.name.startsWith('--ds-radius-') && t.presets && Object.keys(t.presets).some((k) => k.startsWith('shape:')));
    return table(['Token', ...steps.map((s) => (s === 'medium' ? 'medium (default)' : s))], list.map((t) => [`\`${t.name}\``, ...steps.map((s) => t.presets[`shape:${s}`] ?? t.light)]));
  },
  'elevation-levels'(arg, { tokens }) {
    const steps = ['flat', 'raised', 'medium', 'deep', 'floating'];
    const list = tokens.index.filter((t) => t.presets && Object.keys(t.presets).some((k) => k.startsWith('elevation:')));
    return table(['Token', ...steps], list.map((t) => [`\`${t.name}\``, ...steps.map((s) => value({ v: t.presets[`elevation:${s}`] ?? t.light }, 'v'))]));
  },
  motion(arg, { tokens }) {
    const list = tokens.index.filter((t) => /^--ds-(duration|ease)-/.test(t.name));
    return table(['Token', 'Value', 'Reduced motion'], list.map((t) => [`\`${t.name}\``, t.light, t.presets?.['media:reduced-motion'] ?? '']));
  },
  breakpoints(arg, { tokens }) {
    return table(['Token', 'Width'], tokens.index.filter((t) => t.name.startsWith('--ds-bp-')).map((t) => [`\`${t.name}\``, t.light]));
  },
  'z-layers'(arg, { tokens }) {
    return table(['Token', 'Value'], tokens.index.filter((t) => t.name.startsWith('--ds-z-')).map((t) => [`\`${t.name}\``, t.light]));
  },
  icons(arg, { icons }) {
    return table(['Name', 'Keywords'], icons.map((i) => [`\`${i.name}\``, i.keywords.join(', ')]));
  },
  'token-overview'(arg, { tokens }) {
    const counts = new Map();
    for (const t of tokens.index) { const k = `${t.path.slice(0, 2).join('.')}`; counts.set(k, (counts.get(k) ?? 0) + 1); }
    return `${table(['Group', 'Tokens'], [...counts].map(([k, n]) => [k, String(n)]))}\n\nEvery token with its resolved values: tokens-index.json; DTCG: tokens.json, modes/*.json, resolver.json.`;
  },
  'contrast-checks'(arg, { tokens }) {
    const pairs = tokens.index.filter((t) => t.type === 'color' && /^--ds-color-(text|positive|negative|warning|link)/.test(t.name));
    return table(['Text token', 'On page (light)', 'On box (light)', 'On page (dark)', 'On box (dark)'], pairs.map((t) => [`\`${t.name}\``, t.contrast?.light?.page ?? '', t.contrast?.light?.surface ?? '', t.contrast?.dark?.page ?? '', t.contrast?.dark?.surface ?? '']));
  },
  'shape-preview'() { return 'Five shape steps: sharp, medium (default), soft, round, rounder; see the radius table.'; },
  'brand-preview'() { return 'The lab brands Finance (default on this site), Paper, Omni and Acme, light and dark.'; },
};

WIDGETS['mcp-setup'] = () => mcpMarkdown();
WIDGETS['brand-builder'] = () => 'An interactive brand builder on the site: type the brand keys as hex, see the contrast checks above (4.5:1 for text and on-core, 3:1 for the indicator, the box 3.5 L* over the page), watch the Overview template take the brand, and export src/brand.css.';

export function widgetMarkdown(id, arg, data) {
  if (id.startsWith('v-')) return visualMarkdown(id, arg, data);
  const w = WIDGETS[id];
  if (!w) throw new Error(`widget ${id} has no Markdown form (scripts/lib/widgets.mjs)`);
  return w(arg, data);
}
