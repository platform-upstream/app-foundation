// The interactive blocks of the foundation pages (`<!-- widget: id arg -->`). Each reads the
// generated token or icon data; swatches and previews paint with the live custom properties, so
// they follow the brand and theme switch. scripts/lib/widgets.mjs writes the same facts as tables
// into the Markdown twins.
import { useDeferredValue, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { Chip, Icon, Search, Segment } from '@ds/Design';
import type { TokenData, TokenEntry } from './data';
import { useRouter } from './router';
import { copyText } from './copy';
import { McpSetup } from './McpSetup';
import { BrandBuilder } from './BrandBuilder';

/** The brand and theme on <html> (finance/light while prerendering). */
function useSituation() {
  const [s, setS] = useState({ brand: 'finance', theme: 'light' as 'light' | 'dark' });
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setS({ brand: root.dataset.brand ?? 'finance', theme: root.dataset.theme === 'dark' ? 'dark' : 'light' });
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ['data-brand', 'data-theme'] });
    return () => mo.disconnect();
  }, []);
  return s;
}

const px = (v: string | null | undefined) => {
  const m = /^calc\(([\d.]+)px \* ([\d.]+)\)$/.exec(String(v ?? ''));
  return m ? `${+m[1]! * +m[2]!}px` : (v ?? '');
};
const short = (v: string | null | undefined, n = 48) => { const s = px(v); return s.length > n ? `${s.slice(0, n - 1)}…` : s; };

function valueIn(t: TokenEntry, brand: string, theme: 'light' | 'dark') {
  return t.brands?.[brand]?.[theme] ?? t[theme] ?? t.light;
}
function contrastIn(t: TokenEntry, brand: string, theme: 'light' | 'dark') {
  return t.contrast?.[`${brand}:${theme}`] ?? t.contrast?.[theme];
}

function TokenName({ name }: { name: string }) {
  return (
    <button type="button" className="docs-token" onClick={() => void copyText(`var(${name})`, name)} title="Copy as var()">
      <code>{name}</code>
    </button>
  );
}

function Ratio({ value, min = 4.5 }: { value: number | undefined; min?: number }) {
  if (value == null) return <span className="docs-muted">–</span>;
  const ok = value >= min;
  const large = !ok && value >= 3;
  return (
    <span className="docs-ratio" data-ok={ok ? '' : undefined} data-large={large ? '' : undefined} title={ok ? `Passes ${min}:1` : large ? 'Large text and non-text only (3:1)' : 'Below 3:1'}>
      {value.toFixed(2)}
      <span className="docs-sr">{ok ? 'passes' : large ? 'large text only' : 'fails'}</span>
    </span>
  );
}

/** The fill an "on" token's glyphs sit on (as onGround in scripts/lib/tokens.mjs; text-on-color: the first data colour). */
function fillOf(name: string): string | null {
  const data = /^--ds-color-data-(\d)-on$/.exec(name);
  if (data) return `--ds-color-data-${data[1]}`;
  const fixed: Record<string, string> = { '--ds-color-text-on-accent': '--ds-color-accent', '--ds-color-text-on-primary': '--ds-color-primary', '--ds-color-text-on-strong': '--ds-color-strong', '--ds-color-text-on-white': '--ds-color-bg-white', '--ds-color-text-on-color': '--ds-color-data-1' };
  return fixed[name] ?? null;
}

function ColourRoles({ data, prefix }: { data: TokenData; prefix: string }) {
  const { brand, theme } = useSituation();
  const list = data.index.filter((t) => t.type === 'color' && t.name.startsWith(prefix));
  const isOn = (t: TokenEntry) => /-on(-|$)/.test(t.name);
  // -subtle is not for words: like lines and icons it needs 3:1
  const minOf = (t: TokenEntry) => (isText(t) && !t.name.endsWith('-subtle') ? 4.5 : 3);
  const isText = (t: TokenEntry) => /-(text|link|positive|negative|warning)/.test(t.name) && !/-(bg|soft|fill|line)/.test(t.name) && !isOn(t);
  return (
    <ul className="docs-swatches">
      {list.map((t) => {
        const c = contrastIn(t, brand, theme);
        return (
          <li key={t.name} className="docs-swatch">
            <span className="docs-swatch__chip" style={{ background: `var(${fillOf(t.name) ?? t.name})` } as CSSProperties} data-text={isText(t) ? '' : undefined}>
              {(isText(t) || isOn(t)) && <span style={{ color: `var(${t.name})` }}>Aa</span>}
            </span>
            <span className="docs-swatch__body">
              <TokenName name={t.name} />
              <span className="docs-swatch__value">{short(valueIn(t, brand, theme), 30)}</span>
              {t.description && <span className="docs-swatch__desc">{t.description}</span>}
              {c && (c.on != null
                ? <span className="docs-swatch__contrast">on its fill <Ratio value={c.on} /></span>
                : c.text != null
                ? <span className="docs-swatch__contrast">text on it <Ratio value={c.text} /></span>
                : <span className="docs-swatch__contrast">page <Ratio value={c.page} min={minOf(t)} /> box <Ratio value={c.surface} min={minOf(t)} /></span>)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function TokenTable({ list, head, cells }: { list: TokenEntry[]; head: string[]; cells: (t: TokenEntry) => ReactNode[] }) {
  return (
    <div className="docs-table-wrap" data-ds-scroll-x="">
      <table className="docs-table">
        <thead><tr><th scope="col">Token</th>{head.map((h) => <th scope="col" key={h}>{h}</th>)}</tr></thead>
        <tbody>
          {list.map((t) => (
            <tr key={t.name}>
              <th scope="row"><TokenName name={t.name} />{t.description && <span className="docs-cell-desc">{t.description}</span>}</th>
              {cells(t).map((c, i) => <td key={i} data-label={head[i]}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Tokens({ data, prefix }: { data: TokenData; prefix: string }) {
  const { brand, theme } = useSituation();
  const list = data.index.filter((t) => t.name.startsWith(prefix));
  return <TokenTable list={list} head={['Value']} cells={(t) => [<code key="v">{short(valueIn(t, brand, theme))}</code>]} />;
}

function BrandInputs({ data }: { data: TokenData }) {
  const { brand, theme } = useSituation();
  const list = data.index.filter((t) => t.level === 0);
  return (
    <TokenTable list={list} head={['This brand']} cells={(t) => {
      const v = valueIn(t, brand, theme);
      return [<span key="v" className="docs-inline-value">{t.type === 'color' && <span className="docs-dot" style={{ background: `var(${t.name})` }} />}<code>{short(v)}</code></span>];
    }} />
  );
}

function BrandPalettes({ data }: { data: TokenData }) {
  const keys = ['--ds-color-accent', '--ds-color-text-accent', '--ds-color-accent-soft', '--ds-color-bg-page', '--ds-color-bg-surface', '--ds-color-text'];
  const list = data.index.filter((t) => keys.includes(t.name));
  return (
    <div className="docs-palettes">
      {data.brands.map((b) => (
        <div key={b} className="docs-palette">
          <span className="docs-palette__name">{b}</span>
          {(['light', 'dark'] as const).map((th) => (
            <div key={th} className="docs-palette__row" aria-label={`${b} ${th}`}>
              {list.map((t) => <span key={t.name} className="docs-palette__chip" title={`${t.name}: ${valueIn(t, b, th)}`} style={{ background: valueIn(t, b, th) ?? undefined }} />)}
              <span className="docs-palette__theme">{th}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function TypeScale({ data }: { data: TokenData }) {
  const list = data.index.filter((t) => /^--ds-type-\d+$/.test(t.name));
  return (
    <ul className="docs-typescale">
      {list.map((t) => (
        <li key={t.name}>
          <span className="docs-typescale__meta"><TokenName name={t.name} /><span>{px(t.light)} / <code>{t.name.replace('type', 'leading')}</code></span></span>
          <span className="docs-typescale__sample" style={{ fontSize: `var(${t.name})`, lineHeight: `var(${t.name.replace('type', 'leading')})` }}>Kontoauszug Dezember</span>
        </li>
      ))}
    </ul>
  );
}

function SpacingScale({ data }: { data: TokenData }) {
  const list = data.index.filter((t) => /^--ds-space-[\d_]+$/.test(t.name));
  return (
    <ul className="docs-scale">
      {list.map((t) => (
        <li key={t.name}>
          <TokenName name={t.name} />
          <span className="docs-scale__value">{px(t.light)}</span>
          <span className="docs-scale__bar" style={{ inlineSize: `var(${t.name})` }} />
        </li>
      ))}
    </ul>
  );
}

const SHAPES = ['sharp', 'medium', 'soft', 'round', 'rounder'] as const;

function RadiusLevels({ data }: { data: TokenData }) {
  const list = data.index.filter((t) => t.name.startsWith('--ds-radius-') && t.presets && Object.keys(t.presets).some((k) => k.startsWith('shape:')));
  return (
    <TokenTable list={list} head={SHAPES.map((s) => (s === 'medium' ? 'medium (default)' : s))} cells={(t) => SHAPES.map((s) => {
      const v = px(t.presets?.[`shape:${s}`] ?? t.light);
      return <span key={s} className="docs-radius"><span className="docs-radius__box" style={{ borderStartStartRadius: v }} /><code>{v}</code></span>;
    })} />
  );
}

function ShapePreview() {
  const [shape, setShape] = useState<(typeof SHAPES)[number]>('medium');
  return (
    <div className="docs-shape" data-ds-shape={shape === 'medium' ? undefined : shape}>
      <Segment label="Shape" value={shape} onChange={setShape} options={SHAPES.map((s) => ({ value: s, label: s[0]!.toUpperCase() + s.slice(1) }))} />
      <div className="docs-shape__stage">
        <div className="docs-shape__card"><span className="docs-shape__title">Box</span><span className="docs-muted">--ds-radius-box</span></div>
        <button type="button" className="ds-btn ds-btn--primary">Button</button>
        <Chip selected>Chip</Chip>
        <span className="docs-shape__field">Field</span>
      </div>
    </div>
  );
}

const ELEVATIONS = ['flat', 'raised', 'medium', 'deep', 'floating'] as const;

function ElevationLevels({ data }: { data: TokenData }) {
  const list = data.index.filter((t) => t.presets && Object.keys(t.presets).some((k) => k.startsWith('elevation:')));
  return (
    <>
      <ul className="docs-elevations">
        {ELEVATIONS.map((e) => (
          <li key={e} data-ds-elevation={e === 'medium' ? undefined : e}><span className="docs-elevations__box" /><span>{e}{e === 'medium' ? ' (default)' : ''}</span></li>
        ))}
      </ul>
      <TokenTable list={list} head={[...ELEVATIONS]} cells={(t) => ELEVATIONS.map((e) => <code key={e}>{short(t.presets?.[`elevation:${e}`] ?? t.light, 28)}</code>)} />
    </>
  );
}

function Motion({ data }: { data: TokenData }) {
  const list = data.index.filter((t) => /^--ds-(duration|ease)-/.test(t.name));
  const [run, setRun] = useState(0);
  return (
    <>
      <button type="button" className="ds-btn ds-btn--secondary ds-btn--compact docs-motion__play" onClick={() => setRun((r) => r + 1)}><Icon name="refresh" />Play</button>
      <ul className="docs-motion" key={run}>
        {list.filter((t) => t.name.includes('duration')).map((t) => (
          <li key={t.name}><TokenName name={t.name} /><code>{t.light}</code><span className="docs-motion__track"><span className="docs-motion__dot" style={{ animationDuration: `var(${t.name})` }} /></span></li>
        ))}
      </ul>
      <TokenTable list={list} head={['Value', 'Reduced motion']} cells={(t) => [<code key="v">{t.light}</code>, t.presets?.['media:reduced-motion'] ? <code key="r">{t.presets['media:reduced-motion']}</code> : <span key="r" className="docs-muted">–</span>]} />
    </>
  );
}

function Simple({ data, prefix }: { data: TokenData; prefix: string }) {
  return <TokenTable list={data.index.filter((t) => t.name.startsWith(prefix))} head={['Value']} cells={(t) => [<code key="v">{short(t.light)}</code>]} />;
}

/** The ?q= of the address (search results link to a filtered widget). */
function useQueryParam() {
  const { route } = useRouter();
  return new URLSearchParams(route.search).get('q') ?? '';
}

function TokenOverview({ data }: { data: TokenData }) {
  const { brand, theme } = useSituation();
  const initial = useQueryParam();
  // Empty while hydrating (the prerendered page has no query), then the address's ?q=
  const [q, setQ] = useState('');
  useEffect(() => setQ(initial), [initial]);
  const query = useDeferredValue(q.trim().toLowerCase());
  const counts = new Map<string, number>();
  for (const t of data.index) { const k = t.path.slice(0, 2).join('.'); counts.set(k, (counts.get(k) ?? 0) + 1); }
  const hits = query ? data.index.filter((t) => t.name.toLowerCase().includes(query) || t.description.toLowerCase().includes(query)) : [];
  return (
    <>
      <ul className="docs-overview">
        {[...counts].map(([k, n]) => <li key={k}><code>{k}</code><span>{n}</span></li>)}
      </ul>
      <div className="docs-finder">
        <Search value={q} onChange={setQ} placeholder="Find a token by name or meaning" clearLabel="Clear" inputProps={{ 'aria-label': 'Find a token' }} />
        {query && <p className="docs-muted" aria-live="polite">{hits.length} of {data.index.length} tokens{hits.length > 80 ? ', the first 80 shown' : ''}</p>}
        {hits.length > 0 && (
          <TokenTable list={hits.slice(0, 80)} head={['Value here', 'Type']} cells={(t) => [
            <span key="v" className="docs-inline-value">{t.type === 'color' && <span className="docs-dot" style={{ background: `var(${t.name})` }} />}<code>{short(valueIn(t, brand, theme))}</code></span>,
            <span key="t" className="docs-muted">{t.type ?? '–'}</span>,
          ]} />
        )}
      </div>
    </>
  );
}

function ContrastChecks({ data }: { data: TokenData }) {
  const { brand } = useSituation();
  const list = data.index.filter((t) => t.type === 'color' && /^--ds-color-(text|positive|negative|warning|link)/.test(t.name));
  return (
    <TokenTable list={list} head={['Page (light)', 'Box (light)', 'Page (dark)', 'Box (dark)']} cells={(t) => {
      const l = contrastIn(t, brand, 'light');
      const d = contrastIn(t, brand, 'dark');
      // A glyph colour on its own fill: one ratio per mode (page and box do not apply)
      if (l?.on != null || d?.on != null) return [<Ratio key="a" value={l?.on} />, <span key="b" className="docs-muted">on its fill</span>, <Ratio key="c" value={d?.on} />, <span key="d" className="docs-muted">on its fill</span>];
      const min = t.name.endsWith('-subtle') ? 3 : 4.5;
      return [<Ratio key="a" value={l?.page} min={min} />, <Ratio key="b" value={l?.surface} min={min} />, <Ratio key="c" value={d?.page} min={min} />, <Ratio key="d" value={d?.surface} min={min} />];
    }} />
  );
}

function BrandPreview() {
  const { brand, theme } = useSituation();
  return <p className="docs-muted">Showing <strong>{brand}</strong>, {theme}. Switch the brand and theme in the header; every example on the site follows.</p>;
}

function Icons() {
  const { loaded } = useRouter();
  const initial = useQueryParam();
  // Empty while hydrating (the prerendered page has no query), then the address's ?q=
  const [q, setQ] = useState('');
  useEffect(() => setQ(initial), [initial]);
  const query = useDeferredValue(q.trim().toLowerCase());
  const icons = loaded.icons ?? [];
  const list = useMemo(() => !query ? icons : icons.filter((i) => i.name.toLowerCase().includes(query) || i.keywords.some((k) => k.toLowerCase().includes(query))), [icons, query]);
  return (
    <div className="docs-icons">
      <Search value={q} onChange={setQ} placeholder="Search icons in English or German" clearLabel="Clear" inputProps={{ 'aria-label': 'Search icons' }} />
      <p className="docs-muted" aria-live="polite">{list.length} of {icons.length} icons · click to copy the name</p>
      <ul className="docs-icons__grid">
        {list.map((i) => (
          <li key={i.name}>
            <button type="button" onClick={() => void copyText(i.name, `Icon name "${i.name}"`)} title={i.keywords.join(', ')}>
              <Icon name={i.name} />
              <span>{i.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Widget({ id, arg }: { id: string; arg: string | null }) {
  const { loaded } = useRouter();
  const data = loaded.tokens;
  if (id === 'icons') return <Icons />;
  if (id === 'mcp-setup') return <McpSetup />;
  if (id === 'shape-preview') return <ShapePreview />;
  if (id === 'brand-preview') return <BrandPreview />;
  if (!data) return null;
  const body = (() => {
    switch (id) {
      case 'tokens': return <Tokens data={data} prefix={arg ?? '--ds-'} />;
      case 'colour-roles': return <ColourRoles data={data} prefix={arg ?? '--ds-color-'} />;
      case 'brand-inputs': return <BrandInputs data={data} />;
      case 'brand-palettes': return <BrandPalettes data={data} />;
      case 'type-scale': return <TypeScale data={data} />;
      case 'spacing-scale': return <SpacingScale data={data} />;
      case 'radius-levels': return <RadiusLevels data={data} />;
      case 'elevation-levels': return <ElevationLevels data={data} />;
      case 'motion': return <Motion data={data} />;
      case 'breakpoints': return <Simple data={data} prefix="--ds-bp-" />;
      case 'z-layers': return <Simple data={data} prefix="--ds-z-" />;
      case 'token-overview': return <TokenOverview data={data} />;
      case 'contrast-checks': return <ContrastChecks data={data} />;
      case 'brand-builder': return <BrandBuilder data={data} />;
      default: return <p className="docs-muted">Unknown widget {id}.</p>;
    }
  })();
  return <div className="docs-widget" data-widget={id}>{body}</div>;
}
