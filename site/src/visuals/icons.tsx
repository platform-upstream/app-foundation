// Foundations › Icons: the set by category with search, an icon's sizes and strokes, the 24 grid
// with its keylines, icons beside text and in tiles, and the app tiles of the lab brands.
import { useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Button, Icon, IconChip, Row, Group, Search, Amount } from '@ds/Design';
import type { IconEntry, TokenData } from '../data';
import { useRouter } from '../router';
import { copyText } from '../copy';
import { Redline, type Spec } from './spacing';
import { BRAND_GLYPHS, BRAND_NAMES, Fig, pxOf, tokenOf, type Visuals } from './shared';

/** A glyph from the set drawn large on its 24 grid (the set's own markup, from design-icons.ts). */
function Glyph({ icon, size, stroke, className }: { icon: IconEntry; size: number; stroke: number; className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: icon.svg }} />;
}

/** The icon slots: size token, stroke token, where. */
const SLOTS = [
  { size: '--ds-icon-sm', stroke: '--ds-stroke-firm', where: 'chips, field ends, inline' },
  { size: '--ds-icon-md', stroke: '--ds-stroke-medium', where: 'buttons, search, banners' },
  { size: '--ds-icon', stroke: '--ds-icon-stroke', where: 'the default: sidebar, a bare row lead' },
  { size: '--ds-icon-lg', stroke: '--ds-icon-stroke', where: 'head and close buttons, row end icons, swipe actions, the accent tab' },
  { size: '--ds-icon-xl', stroke: '--ds-icon-stroke', where: 'tile glyphs' },
];

function Detail({ icon, data }: { icon: IconEntry; data: TokenData }) {
  const val = (n: string) => pxOf(tokenOf(data, n)?.light);
  return (
    <div className="docs-vicon-detail">
      <div className="docs-vicon-detail__big">
        <Keylines />
        <Glyph icon={icon} size={192} stroke={val('--ds-icon-stroke')} className="docs-vicon-detail__glyph" />
      </div>
      <div className="docs-vicon-detail__side">
        <p className="docs-vicon-detail__name"><code>{icon.name}</code><span className="docs-muted"> · {icon.category}</span></p>
        <ul className="docs-vicon-sizes">
          {SLOTS.map((s) => {
            const size = val(s.size), stroke = val(s.stroke);
            return (
              <li key={s.size}>
                <span className="docs-vicon-sizes__glyph"><Glyph icon={icon} size={size} stroke={stroke} /></span>
                <span><strong>{size}</strong> <span className="docs-muted">stroke {stroke} → {(stroke * size / 24).toFixed(2)} px</span><br /><span className="docs-muted">{s.where}</span></span>
              </li>
            );
          })}
        </ul>
        <p className="docs-muted docs-vicon-detail__kw">{icon.keywords.join(', ')}</p>
        <Button size="compact" icon="copy" onClick={() => void copyText(icon.name, `Icon name "${icon.name}"`)}>Copy name</Button>
      </div>
    </div>
  );
}

/** The 24 grid with its keylines (Lucide's): 2 px padding, circle 20, square 18, upright 16×20, wide 20×16. */
function Keylines({ hi }: { hi?: number }) {
  const k = (i: number) => (hi === i ? 'docs-vkeylines__key docs-vkeylines__key--hi' : 'docs-vkeylines__key');
  return (
    <svg className="docs-vkeylines" viewBox="0 0 24 24" aria-hidden="true">
      {Array.from({ length: 25 }, (_, i) => <path key={`g${i}`} d={`M${i} 0V24M0 ${i}H24`} className="docs-vkeylines__grid" />)}
      <path d="M0 0H24V24H0ZM2 2V22H22V2Z" className="docs-vkeylines__padzone" />
      <rect x="2" y="2" width="20" height="20" className="docs-vkeylines__pad" />
      <circle cx="12" cy="12" r="10" className={k(0)} />
      <rect x="3" y="3" width="18" height="18" rx="2" className={k(1)} />
      <rect x="4" y="2" width="16" height="20" rx="2" className={k(2)} />
      <rect x="2" y="4" width="20" height="16" rx="2" className={k(3)} />
    </svg>
  );
}

export function IconGallery({ data }: { data: TokenData }) {
  const { loaded } = useRouter();
  const icons = loaded.icons ?? [];
  const cats = useMemo(() => [...new Set(icons.map((i) => i.category ?? 'Other'))], [icons]);
  const [cat, setCat] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState('calendar');
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const name = p.get('icon') ?? p.get('q');
    if (p.get('q')) setQ(p.get('q')!);
    if (name && icons.some((i) => i.name === name)) setSel(name);
  }, [icons]);
  const val = (n: string) => pxOf(tokenOf(data, n)?.light);
  const line = (s: (typeof SLOTS)[number]) => (val(s.stroke) * val(s.size)) / 24;
  const lines = SLOTS.map(line);
  const query = useDeferredValue(q.trim().toLowerCase());
  const list = icons.filter((i) => (!cat || i.category === cat) && (!query || i.name.toLowerCase().includes(query) || i.keywords.some((k) => k.toLowerCase().includes(query))));
  const chosen = icons.find((i) => i.name === sel) ?? icons[0];
  const detail = useRef<HTMLDivElement>(null);
  const pick = (name: string) => {
    setSel(name);
    const box = detail.current?.getBoundingClientRect();
    if (box && box.top < 0) detail.current!.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  return (
    <Fig take={<>One outline set, drawn on a 24 grid. Pick an icon to see it on its grid and in every slot. A glyph drawn smaller would draw thinner lines, so small slots take a firmer stroke: {val(SLOTS[0]!.stroke)} at {val(SLOTS[0]!.size)} px, {val(SLOTS[2]!.stroke)} at {val(SLOTS[2]!.size)} px. The line on screen stays between {Math.min(...lines).toFixed(2)} and {Math.max(...lines.slice(0, 4)).toFixed(2)} px up to {val(SLOTS[3]!.size)} px.</>}>
      <div className="docs-vgallery">
        <Search value={q} onChange={setQ} placeholder="Search icons in English or German" clearLabel="Clear" inputProps={{ 'aria-label': 'Search icons' }} />
        <div className="docs-vgallery__cats" role="group" aria-label="Category">
          {[null, ...cats].map((c) => (
            <button key={c ?? 'all'} type="button" className="docs-vgallery__cat" aria-pressed={cat === c} onClick={() => setCat(c)}>
              {c ?? 'All'}<span className="docs-muted">{c ? icons.filter((i) => i.category === c).length : icons.length}</span>
            </button>
          ))}
        </div>
        {chosen && <div ref={detail} className="docs-vgallery__detail"><Detail icon={chosen} data={data} /></div>}
        <p className="docs-muted" aria-live="polite">{list.length} of {icons.length} icons</p>
        {(cat || query ? [cat ?? ''] : cats).map((c) => {
          const part = cat || query ? list : list.filter((i) => i.category === c);
          return (
            <div key={c || 'hits'} className="docs-vgallery__part">
              {!cat && !query && <p className="docs-vgallery__head">{c}</p>}
              <ul className="docs-vgallery__grid">
                {part.map((i) => (
                  <li key={i.name}>
                    <button type="button" aria-pressed={chosen?.name === i.name} onClick={() => pick(i.name)} title={i.keywords.join(', ')}>
                      <Icon name={i.name} />
                      <span>{i.name.split(/(?=[A-Z])/).map((w, k) => <span key={k}>{k > 0 && <wbr />}{w}</span>)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </Fig>
  );
}

const KEY_EXAMPLES = [
  { name: 'clock', key: 'circle Ø 20' },
  { name: 'calendar', key: 'square 18' },
  { name: 'file', key: 'upright 16 × 20' },
  { name: 'card', key: 'wide 20 × 16' },
];

export function IconGrid({ data }: { data: TokenData }) {
  const { loaded } = useRouter();
  const icons = loaded.icons ?? [];
  const stroke = pxOf(tokenOf(data, '--ds-icon-stroke')?.light);
  return (
    <Fig take="Every glyph stays inside 2 px of padding and takes the keyline of its shape, so a round, a square, an upright and a wide icon look the same size beside each other although their boxes differ.">
      <ul className="docs-vkeys-grid">
        {KEY_EXAMPLES.map((k, ki) => {
          const icon = icons.find((i) => i.name === k.name);
          return icon ? (
            <li key={k.name}>
              <span className="docs-vkeys-grid__big"><Keylines hi={ki} /><Glyph icon={icon} size={120} stroke={stroke} className="docs-vicon-detail__glyph" /></span>
              <span><code>{k.name}</code><br /><span className="docs-muted">{k.key}</span></span>
            </li>
          ) : null;
        })}
      </ul>
    </Fig>
  );
}

const IN_TEXT: Spec[] = [
  { kind: 'size', el: '.ds-btn@0 .ds-i', axis: 'x', token: '--ds-icon-md', what: 'button icon' },
  { kind: 'dist', a: '.ds-btn@0 .ds-i', ae: 'right', b: '.docs-vintext__words@0', be: 'left', token: '--ds-space-8', what: 'icon to the words', dy: 24 },
  { kind: 'size', el: '.ds-row__lead@0 .ds-i', axis: 'x', token: '--ds-icon', what: 'row lead icon' },
  { kind: 'size', el: '.ds-ichip@0', axis: 'x', token: '--ds-ichip-size', what: 'icon tile' },
];

export function IconInText({ data }: { data: TokenData }) {
  return (
    <Fig take="The icon grows with the words beside it, about 1.1 to 1.3 times the text size: 18 in a button beside 16 px words, 8 apart, the 20 default in a row lead, a 28 tile for a category. Icon and words share one centre line.">
      <Redline data={data} specs={IN_TEXT} label="Icons beside words">
        <div className="docs-vintext">
          <div className="docs-vintext__row">
            <Button icon="plus"><span className="docs-vintext__words">Rechnung erfassen</span></Button>
          </div>
          <Group label="Beispiel">
            <Row lead={<Icon name="bell" />} title="Erinnerungen" subtitle="Zwei Tage vor Fälligkeit" />
            <Row lead={<IconChip icon="receipt" color={3} />} title="Strom" value={<Amount value={-142.3} />} />
          </Group>
        </div>
      </Redline>
    </Fig>
  );
}

export function IconTiles() {
  const colours = [1, 2, 3, 4, 5, 6, 7, 8] as const;
  const icons = ['house', 'piggy', 'zap', 'heart', 'landmark', 'leaf', 'briefcase', 'tag'];
  return (
    <Fig take="A tile carries a category: one data colour per meaning, a white glyph at 56 % of the tile. Sizes 22, 28, 40 and 56 px; round with initials for people, an outline for something planned, grey for settings.">
      <div className="docs-vtiles">
        <div className="docs-vtiles__line">{colours.map((c, i) => <IconChip key={c} icon={icons[i]!} color={c} size="md" />)}</div>
        <div className="docs-vtiles__line docs-vtiles__sizes">
          <span><IconChip icon="wallet" color="accent" size="sm" /><span className="docs-muted">22</span></span>
          <span><IconChip icon="wallet" color="accent" /><span className="docs-muted">28</span></span>
          <span><IconChip icon="wallet" color="accent" size="md" /><span className="docs-muted">40</span></span>
          <span><IconChip icon="wallet" color="accent" size="lg" /><span className="docs-muted">56</span></span>
          <span><IconChip text="AM" color={5} round size="md" /><span className="docs-muted">round</span></span>
          <span><IconChip icon="calendar" color={1} outline size="md" /><span className="docs-muted">planned</span></span>
          <span><IconChip icon="settings" color="neutral" size="md" /><span className="docs-muted">neutral</span></span>
        </div>
      </div>
    </Fig>
  );
}

// ------------------------------------------------------------------ app tiles

function Tile({ field, ink, glyph, size, mask }: { field: string; ink: string; glyph: string; size: number; mask?: boolean }) {
  const style = { '--docs-tile': `${size}px`, background: field, color: ink } as CSSProperties;
  return (
    <span className="docs-vapp" data-mask={mask ? '' : undefined} style={style} aria-hidden="true">
      <Icon name={glyph} />
      {mask && <span className="docs-vapp__safe" />}
    </span>
  );
}

export function AppIcons({ v, data }: { v: Visuals; data: TokenData }) {
  const ratio = tokenOf(data, '--ds-ratio-logo-glyph')?.light ?? '0.61';
  return (
    <Fig take={<>Each app is one flat field in its brand core with a white (or, on a light core, ink) glyph from the same icon set at {Math.round(+ratio * 100)} % of the tile. No gradient, no shine; the fields stay far apart (nearest pair ΔE {Math.min(...v.logos.map((l) => l.nearest.de)).toFixed(0)}) so the apps are told apart on a home screen.</>}>
      <div className="docs-vapps">
        <ul className="docs-vapps__list">
          {v.logos.map((l) => (
            <li key={l.brand}>
              <Tile field={l.field} ink={l.ink} glyph={BRAND_GLYPHS[l.brand] ?? 'grid'} size={64} />
              <span className="docs-vapps__name">{BRAND_NAMES[l.brand]}</span>
              <span className="docs-muted docs-vapps__meta">{l.field} · glyph {l.ratio.toFixed(1)}:1</span>
              <span className="docs-muted docs-vapps__meta">nearest {BRAND_NAMES[l.nearest.brand]} ΔE {l.nearest.de.toFixed(0)}</span>
            </li>
          ))}
        </ul>
        <div className="docs-vapps__home" role="img" aria-label="The four app tiles on a phone home screen">
          <span className="docs-vapps__status">9:41</span>
          <div className="docs-vapps__icons">
            {v.logos.map((l) => <span key={l.brand} className="docs-vapps__app"><Tile field={l.field} ink={l.ink} glyph={BRAND_GLYPHS[l.brand] ?? 'grid'} size={58} /><span>{BRAND_NAMES[l.brand]}</span></span>)}
          </div>
        </div>
        <div className="docs-vapps__sizes">
          {[16, 32, 64, 120].map((s) => <span key={s}><Tile field={v.logos[0]!.field} ink={v.logos[0]!.ink} glyph={BRAND_GLYPHS[v.logos[0]!.brand] ?? 'grid'} size={s} /><span className="docs-muted">{s}</span></span>)}
          <span><Tile field={v.logos[0]!.field} ink={v.logos[0]!.ink} glyph={BRAND_GLYPHS[v.logos[0]!.brand] ?? 'grid'} size={120} mask /><span className="docs-muted">maskable, safe circle</span></span>
        </div>
      </div>
    </Fig>
  );
}
