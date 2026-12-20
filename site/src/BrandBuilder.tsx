// Brand builder (widget `brand-builder` on Foundations · Brands): pick the brand keys, see the
// contrast checks the kit runs, watch a whole screen take the brand (a template in a phone frame),
// and export src/brand.css. Colours are typed as hex; "Derive from core" fills the rest.
import { useMemo, useState } from 'react';
import { Button, ButtonRow, Field, Segment, Select, Status } from '@ds/Design';
import { PRESETS } from '@ds/design-core';
import { copyText } from './copy';
import { DeviceFrame } from './DeviceFrame';
import type { TokenData } from './data';
import { CodeLines } from './Inline';

// ---------------------------------------------------------------- colour maths (sRGB, WCAG 2)
const HEX = /^#[0-9a-f]{6}$/i;
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const luminance = (hex: string) => { const [r, g, b] = rgb(hex).map(lin) as [number, number, number]; return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number]; return (x + 0.05) / (y + 0.05); };
/** CIE L* (0 to 100) of a colour. */
const lstar = (hex: string) => { const y = luminance(hex); return y > 216 / 24389 ? 116 * Math.cbrt(y) - 16 : (24389 / 27) * y; };
const toHex = (c: number[]) => `#${c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('')}`;
const mix = (a: string, b: string, t: number) => { const x = rgb(a); const y = rgb(b); return toHex(x.map((v, i) => v + (y[i]! - v) * t)); };
/** The first step from `hex` towards black that keeps `ratio` on every ground. */
function darkenFor(hex: string, grounds: string[], ratio: number) {
  for (let t = 0; t <= 1; t += 0.02) { const c = mix(hex, '#000000', t); if (grounds.every((g) => contrast(c, g) >= ratio)) return c; }
  return '#000000';
}

type Key = 'core' | 'partner' | 'text' | 'soft' | 'onCore' | 'indicator' | 'page' | 'surface' | 'textDark';
const KEYS: { key: Key; css: string; label: string; help: string; optional?: boolean }[] = [
  { key: 'core', css: '--brand-core', label: 'Core', help: 'Logo, primary button, active tab' },
  { key: 'partner', css: '--brand-partner', label: 'Partner', help: 'Logo gradient, AI edge' },
  { key: 'text', css: '--brand-text', label: 'Text', help: 'The core as text and links' },
  { key: 'soft', css: '--brand-soft', label: 'Soft', help: 'The chosen entry, soft containers' },
  { key: 'onCore', css: '--brand-on-core', label: 'On core', help: 'Text and icons on the core', optional: true },
  { key: 'indicator', css: '--brand-indicator', label: 'Indicator', help: 'Marks, focus; the core when empty', optional: true },
  { key: 'page', css: '--brand-page', label: 'Page', help: "The page tone; the module's when empty", optional: true },
  { key: 'surface', css: '--brand-surface', label: 'Box', help: "Boxes on the page; the module's when empty", optional: true },
  { key: 'textDark', css: '--brand-text-dark', label: 'Text in dark', help: 'A lighter text tone for dark mode', optional: true },
];
type Colours = Record<Key, string>;
const START: Colours = { core: '#1f6feb', partner: '#9aa6ff', text: '#1557c9', soft: '#e3edfd', onCore: '', indicator: '', page: '', surface: '', textDark: '#7fb0ff' };
const SHAPES = PRESETS.shape;
const ELEVATIONS = PRESETS.elevation;
const LISTS = PRESETS.list;

function valueOf(data: TokenData, name: string, theme: 'light' | 'dark') {
  const t = data.index.find((x) => x.name === name);
  const v = t?.brands?.finance?.[theme] ?? t?.[theme] ?? t?.light ?? '';
  return HEX.test(v) ? v : '';
}

export function BrandBuilder({ data }: { data: TokenData }) {
  const [c, setC] = useState<Colours>(START);
  const [shape, setShape] = useState<string>('medium');
  const [elevation, setElevation] = useState<string>('flat');
  const [list, setList] = useState<string>('flat');
  const modulePage = valueOf(data, '--ds-color-bg-page', 'light') || '#f2f3f6';
  const moduleSurface = valueOf(data, '--ds-color-bg-surface', 'light') || '#ffffff';
  const darkPage = valueOf(data, '--ds-color-bg-page', 'dark') || '#0b0b0d';
  const ok = (k: Key) => HEX.test(c[k]);
  const page = ok('page') ? c.page : modulePage;
  const surface = ok('surface') ? c.surface : moduleSurface;
  const onCore = ok('onCore') ? c.onCore : '#ffffff';
  const indicator = ok('indicator') ? c.indicator : c.core;

  const checks = useMemo(() => {
    if (!ok('core') || !ok('text') || !ok('soft')) return [];
    const r = (a: string, b: string) => contrast(a, b);
    const list = [
      { what: 'On core on the core', need: 4.5, got: r(onCore, c.core) },
      { what: 'Text on the page', need: 4.5, got: r(c.text, page) },
      { what: 'Text on a box', need: 4.5, got: r(c.text, surface) },
      { what: 'Text on soft', need: 4.5, got: r(c.text, c.soft) },
      { what: 'Indicator on the page', need: 3, got: r(indicator, page) },
      { what: 'Indicator on a box', need: 3, got: r(indicator, surface) },
      { what: 'Box lighter than the page (L*)', need: 3.5, got: lstar(surface) - lstar(page), unit: 'L*' },
    ];
    if (ok('textDark')) list.push({ what: 'Text in dark on the dark page', need: 4.5, got: r(c.textDark, darkPage) });
    return list;
  }, [c, page, surface, onCore, indicator, darkPage]); // eslint-disable-line react-hooks/exhaustive-deps

  const vars = Object.fromEntries(KEYS.filter((k) => ok(k.key)).map((k) => [k.css, c[k.key]]));
  const presets: Record<string, string> = { '--brand-shape': shape, '--brand-elevation': elevation, '--brand-list': list };
  const css = [
    '/* src/brand.css: generated by the brand builder of the design docs */',
    '@layer design.brand {',
    '  :root {',
    ...Object.entries(vars).map(([k, v]) => `    ${k}: ${v};`),
    ...Object.entries(presets).map(([k, v]) => `    ${k}: ${v};`),
    '  }',
    '}',
    '',
  ].join('\n');

  const derive = () => setC((s) => {
    if (!HEX.test(s.core)) return s;
    const soft = mix(s.core, '#ffffff', 0.86);
    const grounds = [HEX.test(s.page) ? s.page : modulePage, HEX.test(s.surface) ? s.surface : moduleSurface, soft];
    const on = contrast('#ffffff', s.core) >= 4.5 ? '' : '#1e1915';
    const indicatorNeeded = [grounds[0]!, grounds[1]!].some((g) => contrast(s.core, g) < 3);
    return {
      ...s, soft, partner: mix(s.core, '#ffffff', 0.45), text: darkenFor(s.core, grounds, 4.6), onCore: on,
      indicator: indicatorNeeded ? darkenFor(s.core, [grounds[0]!, grounds[1]!], 3.1) : '',
      textDark: mix(s.core, '#ffffff', 0.45),
    };
  });
  const download = () => {
    const url = URL.createObjectURL(new Blob([css], { type: 'text/css' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'brand.css' });
    a.click();
    URL.revokeObjectURL(url);
  };
  const failed = checks.filter((x) => x.got < x.need).length;

  return (
    <div className="docs-brandbuilder">
      <div className="docs-brandbuilder__inputs">
        {KEYS.map((k) => (
          <Field key={k.key} label={<span className="docs-brandbuilder__label"><span className="docs-brandbuilder__chip" style={{ background: ok(k.key) ? c[k.key] : 'transparent' }} aria-hidden="true" />{k.label}{k.optional ? ' (optional)' : ''}</span>} help={k.help} value={c[k.key]} spellCheck={false} autoComplete="off"
            placeholder={k.optional ? 'empty: derived' : '#rrggbb'}
            error={c[k.key] && !ok(k.key) ? 'A colour as #rrggbb.' : undefined}
            onChange={(e) => setC((s) => ({ ...s, [k.key]: e.target.value.trim() }))} />
        ))}
        <div className="docs-playground__seg"><span className="docs-playground__label">Shape</span>
          <Select label="Shape" bare value={shape} onChange={(e) => setShape(e.target.value)}>{SHAPES.map((s) => <option key={s} value={s}>{s}</option>)}</Select></div>
        <div className="docs-playground__seg"><span className="docs-playground__label">Shadow under boxes</span>
          <Select label="Shadow under boxes" bare value={elevation} onChange={(e) => setElevation(e.target.value)}>{ELEVATIONS.map((s) => <option key={s} value={s}>{s}</option>)}</Select></div>
        <div className="docs-playground__seg"><span className="docs-playground__label">Lists</span>
          <Segment small label="Lists" value={list} onChange={setList} options={LISTS.map((l) => ({ value: l, label: l }))} /></div>
        <ButtonRow align="start">
          <Button icon="refresh" onClick={derive}>Derive from core</Button>
          <Button variant="quiet" onClick={() => { setC(START); setShape('medium'); setElevation('flat'); setList('flat'); }}>Reset</Button>
        </ButtonRow>
      </div>
      <div className="docs-brandbuilder__preview">
        <DeviceFrame example="templates/overview" device="phone" title="Overview template in your brand" message={{ type: 'docs-brand', vars: { ...vars, ...presets } }} />
      </div>
      <div className="docs-brandbuilder__checks">
        <h3>Contrast checks {failed ? <Status tone="negative" pill>{failed} failed</Status> : <Status tone="positive" pill>all pass</Status>}</h3>
        <ul>
          {checks.map((x) => (
            <li key={x.what} data-ok={x.got >= x.need ? '' : undefined}>
              <span>{x.what}</span>
              <Status tone={x.got >= x.need ? 'positive' : 'negative'}>{x.got.toFixed(1)}{x.unit ? ` ${x.unit}` : ':1'} (needs {x.need}{x.unit ? '' : ':1'})</Status>
            </li>
          ))}
        </ul>
        <h3>brand.css</h3>
        <pre className="docs-brandbuilder__css" tabIndex={0} aria-label="brand.css"><code><CodeLines code={css} /></code></pre>
        <ButtonRow align="start">
          <Button variant="primary" icon="copy" onClick={() => void copyText(css, 'brand.css')}>Copy brand.css</Button>
          <Button icon="upload" onClick={download}>Download</Button>
        </ButtonRow>
      </div>
    </div>
  );
}
