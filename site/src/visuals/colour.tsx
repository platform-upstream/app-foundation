// Foundations › Colour: how the palette is built and what it measures, drawn from the resolved
// tokens (scripts/lib/visuals.mjs). Every hex, lightness and ratio here is computed from tokens.css
// and the lab brand file at build time.
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Amount, Group, Icon, IconChip, Row, Segment, Status, Trend } from '@ds/Design';
import { BRAND_GLYPHS, BRAND_NAMES, Fig, RatioPill, TokenName, lch, short, useSituation, type DeriveStep, type LadderStep, type Mode, type Visuals } from './shared';

const MODES: Mode[] = ['light', 'dark'];
const MODE_NAME: Record<Mode, string> = { light: 'Light', dark: 'Dark' };
const pct = (l: number) => Math.round(l * 100);
/** Label positions at least `gap` apart, each as near its own line as the others allow. */
function spread<T extends { y: number }>(items: T[], gap: number): (T & { at: number })[] {
  const sorted = [...items].sort((a, b) => a.y - b.y).map((it) => ({ ...it, at: it.y }));
  for (let i = 1; i < sorted.length; i++) if (sorted[i]!.at - sorted[i - 1]!.at < gap) sorted[i]!.at = sorted[i - 1]!.at + gap;
  // Centre the pushed group on the lines it labels
  const shift = (sorted.reduce((a, b) => a + b.y - b.at, 0)) / sorted.length;
  return sorted.map((it) => ({ ...it, at: it.at + shift }));
}

/** Labels (baselines `at`, 14 px text) moved off a rule at `rule`: one the rule would strike goes
 *  just above it or just below, whichever side its own spot is on; the next ones keep `gap`. */
function clearOf<T extends { y: number; at: number }>(items: T[], rule: number, gap: number): T[] {
  // (with room for the label's halo: it never cuts the rule)
  const struck = (at: number) => rule > at - 17 && rule < at + 10;
  const out = items.map((it) => (struck(it.at) ? { ...it, at: it.y - 5 < rule - 3 ? rule - 11 : rule + 20 } : it)).sort((a, b) => a.at - b.at);
  for (let i = 1; i < out.length; i++) {
    let at = Math.max(out[i]!.at, out[i - 1]!.at + gap);
    if (struck(at)) at = rule + 20;
    out[i] = { ...out[i]!, at };
  }
  return out;
}

// ------------------------------------------------------------------ lightness ladder

function LadderChart({ steps, limits, mode }: { steps: LadderStep[]; limits: Record<string, number>; mode: Mode }) {
  const W = 320, H = 210, L = 38, R = 50, T = 10, B = 30;
  const x = (i: number) => L + ((i + 0.5) * (W - L - R)) / steps.length;
  const y = (l: number) => T + (1 - l) * (H - T - B);
  const words = limits['4.5']!;
  return (
    <svg className="docs-vchart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`OKLCH lightness of the nine neutral steps in ${mode} mode`}>
      {/* The zone where words may stand: past the 4.5:1 line, away from the page */}
      <rect x={L} width={W - L - R} y={mode === 'light' ? y(words) : T} height={mode === 'light' ? H - B - y(words) : y(words) - T} className="docs-vchart__zone" />
      {[0, 0.25, 0.5, 0.75, 1].map((g) => (
        <g key={g}>
          <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} className="docs-vchart__grid" />
          <text x={L - 6} y={y(g) + 5} textAnchor="end" className="docs-vchart__tick">{g * 100}</text>
        </g>
      ))}
      {spread((['3', '4.5', '7'] as const).map((k) => ({ k, y: y(limits[k]!) })), 19).map(({ k, y: ly, at: ty }) => (
        <g key={k}>
          <line x1={L} x2={W - R} y1={ly} y2={ly} className="docs-vchart__limit" data-k={k} />
          <text x={W - R + 6} y={ty + 5} className="docs-vchart__limit-label">{k}:1</text>
        </g>
      ))}
      <polyline points={steps.map((s, i) => `${x(i)},${y(s.l)}`).join(' ')} className="docs-vchart__line" />
      {steps.map((s, i) => (
        <g key={s.token}>
          <circle cx={x(i)} cy={y(s.l)} r={8.5} fill={s.hex} className="docs-vchart__dot" />
          <text x={x(i)} y={H - 8} textAnchor="middle" className="docs-vchart__tick">{i + 1}</text>
        </g>
      ))}
    </svg>
  );
}

function LadderPanel({ steps, limits, mode }: { steps: LadderStep[]; limits: Record<string, number>; mode: Mode }) {
  return (
    <div className="docs-vpanel" data-theme={mode} role="group" aria-label={`${MODE_NAME[mode]} mode`}>
      <p className="docs-vpanel__head"><span>{MODE_NAME[mode]}</span><span className="docs-vpanel__note">words {mode === 'light' ? 'below' : 'above'} L {pct(limits['4.5']!)}</span></p>
      <LadderChart steps={steps} limits={limits} mode={mode} />
      <ol className="docs-vladder">
        {steps.map((s, i) => (
          <li key={s.token}>
            <span className="docs-vladder__n">{i + 1}</span>
            <span className="docs-vladder__chip" style={{ background: s.hex }} />
            <span className="docs-vladder__name"><span className="docs-vladder__role">{s.role}</span><TokenName name={s.token} /></span>
            <span className="docs-vladder__nums">
              <span>L {pct(s.l)}</span>
              {s.need ? <RatioPill value={s.page} need={s.need} /> : <span className="docs-muted">{s.page.toFixed(2)} to page</span>}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function ColourLadder({ v }: { v: Visuals }) {
  const { brand } = useSituation();
  const light = v.limits[`${brand}:light`]!;
  return (
    <Fig take={<>The neutrals are one lightness ladder. Grounds sit near the top, lines in the middle, and words only past the 4.5:1 line (L {pct(light['4.5']!)} on the light page). Pills show each step's contrast to the page.</>}>
      <div className="docs-vpair">
        {MODES.map((m) => <LadderPanel key={m} mode={m} steps={v.ladder[`${brand}:${m}`]!} limits={v.limits[`${brand}:${m}`]!} />)}
      </div>
    </Fig>
  );
}

// ------------------------------------------------------------------ contrast scale

const LOG_MAX = Math.log(21);
/** A ratio's place on the logarithmic scale, in % of its width. */
const at = (r: number) => `${(Math.log(r) / LOG_MAX) * 100}%`;
const span = (a: number, b: number) => `${((Math.log(b) - Math.log(a)) / LOG_MAX) * 100}%`;

export function ContrastScale({ v }: { v: Visuals }) {
  const { brand } = useSituation();
  const light = v.matrix[`${brand}:light`]!, dark = v.matrix[`${brand}:dark`]!;
  return (
    <Fig take={<>Every text colour lands past its mark on the box in both modes: 4.5:1 for words (WCAG 1.4.3), 3:1 for icons and marks (1.4.11). The scale is logarithmic, as the eye judges contrast.</>}>
      <div className="docs-vscale">
        <div className="docs-vscale__axis" aria-hidden="true">
          <span className="docs-vscale__band" data-k="low" style={{ insetInlineStart: 0, inlineSize: at(3) }} />
          <span className="docs-vscale__band" data-k="mark" style={{ insetInlineStart: at(3), inlineSize: span(3, 4.5) }} />
          <span className="docs-vscale__band" data-k="aa" style={{ insetInlineStart: at(4.5), inlineSize: span(4.5, 7) }} />
          <span className="docs-vscale__band" data-k="aaa" style={{ insetInlineStart: at(7), inlineSize: span(7, 21) }} />
          {[1, 3, 4.5, 7, 21].map((r) => <span key={r} className="docs-vscale__tick" data-end={r === 21 ? '' : r === 1 ? 'start' : undefined} style={{ insetInlineStart: at(r) }}>{r}:1</span>)}
        </div>
        <ul className="docs-vscale__rows">
          {light.rows.map((row, i) => {
            const d = dark.rows[i]!;
            const lr = row.cells[1]!, dr = d.cells[1]!;
            return (
              <li key={row.token}>
                <span className="docs-vscale__name"><span className="docs-vscale__sw" style={{ background: row.hex }} /><span className="docs-vscale__sw" style={{ background: d.hex }} /><TokenName name={row.token} /></span>
                <span className="docs-vscale__track" aria-hidden="true">
                  <span className="docs-vscale__need" style={{ insetInlineStart: at(row.need) }} />
                  <span className="docs-vscale__span" style={{ insetInlineStart: at(Math.min(lr, dr)), inlineSize: span(Math.min(lr, dr), Math.max(lr, dr)) }} />
                  <span className="docs-vscale__dot" data-k="light" style={{ insetInlineStart: at(lr) }} />
                  <span className="docs-vscale__dot" data-k="dark" style={{ insetInlineStart: at(dr) }} />
                </span>
                <span className="docs-vscale__nums"><span>light <RatioPill value={lr} need={row.need} /></span><span>dark <RatioPill value={dr} need={row.need} /></span></span>
              </li>
            );
          })}
        </ul>
        <p className="docs-vlegend"><span><span className="docs-vlegend__dot" data-k="light" /> light mode</span><span><span className="docs-vlegend__dot" data-k="dark" /> dark mode</span><span><span className="docs-vlegend__tick" /> what the token needs</span></p>
      </div>
    </Fig>
  );
}

// ------------------------------------------------------------------ contrast matrix

function MatrixTable({ v, k, mode }: { v: Visuals; k: string; mode: Mode }) {
  const m = v.matrix[k]!;
  return (
    <div className="docs-table-wrap edge-fade docs-vmatrix-wrap" data-ds-scroll-x="" tabIndex={0} role="group" aria-label={`Contrast matrix, ${mode} mode, scrolls sideways`}>
      <table className="docs-vmatrix" style={{ '--n': m.bg.length } as CSSProperties}>
        <caption className="docs-sr">Contrast of each text colour on each ground, {mode} mode</caption>
        <thead><tr><th scope="col">{MODE_NAME[mode]}</th>{m.bg.map((g) => <th key={g.token} scope="col"><span className="docs-vmatrix__ground" style={{ background: g.hex }} />{g.label}</th>)}</tr></thead>
        <tbody>
          {m.rows.map((row) => (
            <tr key={row.token}>
              <th scope="row"><TokenName name={row.token} /><span className="docs-muted docs-vmatrix__need">needs {row.need}:1</span></th>
              {row.cells.map((c, i) => {
                const ok = c >= row.need;
                return (
                  <td key={i} data-ok={ok ? '' : undefined} data-label={m.bg[i]!.label}>
                    {/* The specimen is generated content: a sample of a failing pair is not text to check */}
                    <span className="docs-vmatrix__cell">
                      <span className="docs-vmatrix__aa" data-aa="Aa" style={{ background: m.bg[i]!.hex, color: row.hex } as CSSProperties} />
                      <span className="docs-vmatrix__ratio">{c.toFixed(1)}</span>
                    </span>
                    <span className="docs-vmatrix__grade">{ok ? (c >= 7 && row.need >= 4.5 ? 'AAA' : row.need >= 4.5 ? 'AA' : '3:1') : 'not here'}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One mode at a time (the site's own, until the reader picks the other): half the length. */
function useShownMode(): [Mode, ReactNode] {
  const { theme } = useSituation();
  const [picked, setPicked] = useState<Mode | null>(null);
  const mode = picked ?? theme;
  const seg = <div className="docs-vmode"><Segment label="Mode" value={mode} onChange={(m) => setPicked(m as Mode)} options={MODES.map((m) => ({ value: m, label: MODE_NAME[m] }))} /></div>;
  return [mode, seg];
}

export function ContrastMatrix({ v }: { v: Visuals }) {
  const { brand } = useSituation();
  const [mode, seg] = useShownMode();
  return (
    <Fig take={<>Read a row as “where may this colour stand”. A cell marked <em>not here</em> is a pair the kit never builds: subtle stays off soft grounds, and the indicator marks only page and box.</>}>
      {seg}
      <MatrixTable v={v} k={`${brand}:${mode}`} mode={mode} />
    </Fig>
  );
}

// ------------------------------------------------------------------ brand derivation

function DeriveRow({ s }: { s: DeriveStep }) {
  return (
    <li>
      <span className="docs-vderive__chip" style={{ background: s.hex }} />
      <span className="docs-vderive__body">
        <TokenName name={s.token} />
        <span className="docs-vderive__how">{s.how}</span>
        <span className="docs-vderive__lch">{s.hex} · {lch(s)}</span>
      </span>
      {s.ratio != null && <span className="docs-vderive__check"><span className="docs-muted">{s.check}</span><RatioPill value={s.ratio} need={s.need} /></span>}
    </li>
  );
}

export function BrandDerivation({ v }: { v: Visuals }) {
  const { brand } = useSituation();
  const [mode, seg] = useShownMode();
  const keys = v.keys[brand] ?? [];
  return (
    <Fig take={<>A brand gives a handful of keys; the module mixes the rest in OKLab, so every tone keeps the brand's hue. A key the brand leaves out takes the default formula; each derived tone is checked against what it must carry.</>}>
      <div className="docs-vkeys">
        <span className="docs-vkeys__title">{BRAND_NAMES[brand] ?? brand}: brand keys</span>
        <ul>
          {keys.map((k) => (
            <li key={k.key} data-set={k.set ? '' : undefined}>
              <code>{k.key.replace('--brand-', '')}</code>
              <span className="docs-muted">{k.set ? 'set' : 'default'}</span>
            </li>
          ))}
        </ul>
      </div>
      {seg}
      <div className="docs-vpanel" data-theme={mode} role="group" aria-label={`${MODE_NAME[mode]} mode`}>
        <ul className="docs-vderive">{v.derive[`${brand}:${mode}`]!.map((s) => <DeriveRow key={s.token} s={s} />)}</ul>
      </div>
    </Fig>
  );
}

// ------------------------------------------------------------------ brand hues on the L–C plane

const PLANE = [
  { token: '--ds-color-accent', label: 'core' },
  { token: '--ds-color-text-accent', label: 'text' },
  { token: '--ds-color-indicator', label: 'mark' },
  { token: '--ds-color-accent-soft', label: 'soft' },
];

function Plane({ v, brand }: { v: Visuals; brand: string }) {
  // The chart is as wide as its card, one unit a CSS pixel, so its words stay 14 px at every width
  const fig = useRef<HTMLElement>(null);
  const [W, setW] = useState(300);
  useLayoutEffect(() => {
    const el = fig.current?.querySelector('svg');
    if (!el) return;
    const ro = new ResizeObserver(() => setW(Math.max(240, Math.round(el.parentElement!.clientWidth - parseFloat(getComputedStyle(el.parentElement!).paddingLeft) - parseFloat(getComputedStyle(el.parentElement!).paddingRight)))));
    ro.observe(el.parentElement!);
    return () => ro.disconnect();
  }, []);
  const H = 220, L = 34, R = 84, T = 12, B = 28;
  const cMax = 0.25;
  const x = (c: number) => L + (c / cMax) * (W - L - R);
  const y = (l: number) => T + (1 - l) * (H - T - B);
  const limit = v.limits[`${brand}:light`]!['4.5']!;
  const pts = MODES.flatMap((m) => PLANE.map((p) => ({ ...p, mode: m, s: v.derive[`${brand}:${m}`]!.find((d) => d.token === p.token)! })));
  const hue = v.derive[`${brand}:light`]![0]!.h;
  // One label per spot: tones that coincide (a brand whose mark is its core) share it
  const labels: { text: string; l: number; c: number }[] = [];
  for (const p of pts.filter((q) => q.mode === 'light')) {
    const same = labels.find((g) => Math.abs(g.l - p.s.l) < 0.005 && Math.abs(g.c - p.s.c) < 0.005);
    if (same) same.text += ` = ${p.label}`; else labels.push({ text: p.label, l: p.s.l, c: p.s.c });
  }
  // A dark ring that would sit on a light dot moves off it, away from the dot (17 px apart, so the
  // two never touch); dark tones that coincide get one ring
  const lights = pts.filter((p) => p.mode === 'light').map((p) => ({ x: x(p.s.c), y: y(p.s.l) }));
  const darks = pts.filter((p) => p.mode === 'dark').filter((p, i, all) => !all.slice(0, i).some((q) => Math.abs(q.s.l - p.s.l) < 0.005 && Math.abs(q.s.c - p.s.c) < 0.005));
  const placed: { x: number; y: number }[] = [...lights];
  const rings = darks.map((p) => {
    let rx = x(p.s.c), ry = y(p.s.l);
    // a few rounds: a push off one mark may land on the next
    for (let round = 0; round < 4; round++) {
      for (const d of placed) {
        const dx = rx - d.x, dy = ry - d.y, dist = Math.hypot(dx, dy);
        if (dist >= 17) continue;
        const [ux, uy] = dist < 0.5 ? [-0.7071, -0.7071] : [dx / dist, dy / dist];
        rx = d.x + ux * 17; ry = d.y + uy * 17;
      }
    }
    placed.push({ x: rx, y: ry });
    return { ...p, rx, ry };
  });
  // The "4.5:1" label goes above the rule at its left end, or where no mark sits: below it, or at the right end
  const lim = y(limit);
  const limitAt = [
    { x: L + 4, y: lim - 7, anchor: 'start' as const }, { x: L + 4, y: lim + 18, anchor: 'start' as const },
    { x: W - R, y: lim - 7, anchor: 'end' as const }, { x: W - R, y: lim + 18, anchor: 'end' as const },
  ].find((c) => {
    const l = c.anchor === 'start' ? c.x : c.x - 40, r = l + 40;
    return !placed.some((m) => m.x + 9 > l && m.x - 9 < r && m.y + 9 > c.y - 13 && m.y - 9 < c.y + 3);
  }) ?? { x: L + 4, y: lim - 7, anchor: 'start' as const };
  // A label that would run past the chart's right edge stands left of its dot
  const wide = (t: string) => t.length * 8 + 4;
  return (
    <figure className="docs-vplane" ref={fig}>
      <svg className="docs-vchart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${BRAND_NAMES[brand]}: lightness against chroma of its accent tones`}>
        {[0, 0.5, 1].map((g) => <g key={g}><line x1={L} x2={W - R} y1={y(g)} y2={y(g)} className="docs-vchart__grid" /><text x={L - 6} y={y(g) + 5} textAnchor="end" className="docs-vchart__tick">{g * 100}</text></g>)}
        <line x1={L} x2={W - R} y1={y(limit)} y2={y(limit)} className="docs-vchart__limit" data-k="4.5" />
        <text x={limitAt.x} y={limitAt.y} textAnchor={limitAt.anchor} className="docs-vchart__limit-label">4.5:1</text>
        <text x={W - R} y={H - 6} textAnchor="end" className="docs-vchart__tick">more chroma →</text>
        {rings.map((p) => <g key={`d${p.token}`}><circle cx={p.rx} cy={p.ry} r={7.5} className="docs-vplane__halo" /><circle cx={p.rx} cy={p.ry} r={5.5} fill="none" stroke={p.s.hex} className="docs-vplane__ring" /></g>)}
        {pts.filter((p) => p.mode === 'light').map((p) => <circle key={`l${p.token}`} cx={x(p.s.c)} cy={y(p.s.l)} r={7} fill={p.s.hex} className="docs-vchart__dot" />)}
        {clearOf(spread(labels.map((g) => ({ ...g, y: y(g.l) + 5 })), 16), y(limit), 16).map((g) => (x(g.c) + 12 + wide(g.text) > W
          ? <text key={g.text} x={x(g.c) - 12} y={g.at} textAnchor="end" className="docs-vchart__label">{g.text}</text>
          : <text key={g.text} x={x(g.c) + 12} y={g.at} className="docs-vchart__label">{g.text}</text>))}
      </svg>
      <figcaption><span className="docs-vplane__logo" style={{ background: v.palettes[`${brand}:light`]!['--ds-logo-field'] ?? undefined, color: v.palettes[`${brand}:light`]!['--ds-logo-ink'] ?? undefined }}><Icon name={BRAND_GLYPHS[brand] ?? 'grid'} /></span>{BRAND_NAMES[brand]} <span className="docs-muted">hue {hue}°</span></figcaption>
    </figure>
  );
}

export function BrandPlane({ v, brands }: { v: Visuals; brands: string[] }) {
  return (
    <Fig take={<>Each brand is one hue at several lightnesses: the text tone drops under the 4.5:1 line, the soft tone rises to the top with little chroma. Filled dots are light mode, rings the dark tones.</>}>
      <div className="docs-vplanes">{brands.map((b) => <Plane key={b} v={v} brand={b} />)}</div>
    </Fig>
  );
}

// ------------------------------------------------------------------ brand sheets: light and dark side by side

function MiniScreen({ p, brand, mode }: { p: Record<string, string | null>; brand: string; mode: Mode }) {
  const c = (t: string) => p[t] ?? undefined;
  return (
    <div className="docs-vmini" style={{ background: c('--ds-color-bg-page'), color: c('--ds-color-text') }} aria-label={`${BRAND_NAMES[brand]}, ${mode}`} role="img">
      <div className="docs-vmini__head">
        <span className="docs-vmini__logo" style={{ background: c('--ds-logo-field'), color: c('--ds-logo-ink') }}><Icon name={BRAND_GLYPHS[brand] ?? 'grid'} /></span>
        <span className="docs-vmini__title">{BRAND_NAMES[brand]}</span>
      </div>
      <div className="docs-vmini__box" style={{ background: c('--ds-color-bg-surface') }}>
        <span className="docs-vmini__row"><span>Lohn</span><span style={{ color: c('--ds-color-text-positive') }}>+6’200</span></span>
        <span className="docs-vmini__sep" style={{ background: c('--ds-color-line') }} />
        <span className="docs-vmini__row" style={{ background: c('--ds-color-bg-selected') }}><span>Miete</span><span>−2’100</span></span>
        <span className="docs-vmini__sep" style={{ background: c('--ds-color-line') }} />
        <span className="docs-vmini__row"><span style={{ color: c('--ds-color-text-muted') }}>Budget</span><span className="docs-vmini__bar" style={{ background: c('--ds-color-bg-fill') }}><span style={{ background: c('--ds-color-indicator') }} /></span></span>
      </div>
      <div className="docs-vmini__actions">
        <span className="docs-vmini__btn" style={{ background: c('--ds-color-accent'), color: c('--ds-color-text-on-accent') }}>Erfassen</span>
        <span className="docs-vmini__chip" style={{ background: c('--ds-color-accent-soft'), color: c('--ds-color-text-accent') }}>Monat</span>
      </div>
    </div>
  );
}

export function BrandSheets({ v, brands }: { v: Visuals; brands: string[] }) {
  return (
    <Fig take={<>Four brands, one system: only the accent, the page tint and (Omni) warm neutrals change. Dark keeps the box above the page by lightness, and the accent gets a lighter text tone.</>}>
      <div className="docs-vsheets">
        {brands.map((b) => (
          <div key={b} className="docs-vsheet">
            {MODES.map((m) => <MiniScreen key={m} p={v.palettes[`${b}:${m}`]!} brand={b} mode={m} />)}
          </div>
        ))}
      </div>
    </Fig>
  );
}

// ------------------------------------------------------------------ colour vision

/** The SVG filters of the four views (Machado 2009), once per page. */
export function CvdFilters({ v }: { v: Visuals }) {
  return (
    <svg className="docs-sr" aria-hidden="true" width="0" height="0">
      {Object.entries(v.cvdMatrices).map(([id, m]) => (
        <filter key={id} id={`docs-cvd-${id}`} colorInterpolationFilters="linearRGB">
          <feColorMatrix type="matrix" values={`${m.slice(0, 3).join(' ')} 0 0 ${m.slice(3, 6).join(' ')} 0 0 ${m.slice(6, 9).join(' ')} 0 0 0 0 0 1 0`} />
        </filter>
      ))}
    </svg>
  );
}

function MoneyContext() {
  return (
    <div className="docs-vmoney">
      <Group label="Buchungen Dezember">
        <Row lead={<IconChip icon="wallet" color="accent" />} title="Lohn" subtitle="Acme AG" value={<Amount value={6200} tone="positive" signed />} />
        <Row lead={<IconChip icon="house" color={1} />} title="Miete" subtitle="Anna Muster" value={<Amount value={-2100} />} />
        <Row lead={<IconChip icon="zap" color={3} />} title="Strom" subtitle="Überfällig" value={<Amount value={-142.3} />} meta={<Status tone="negative">Mahnung</Status>} />
        <Row lead={<IconChip icon="trending" color={2} />} title="Depot" subtitle="seit Januar" value={<Amount value={48210.35} />} meta={<Trend value={5.95} label="Rendite" />} />
      </Group>
      <div className="docs-vmoney__bars" aria-hidden="true">
        {[[62, 48], [58, 61], [70, 44], [66, 52]].map(([inn, out], i) => (
          <span key={i} className="docs-vmoney__pair">
            <span className="docs-vmoney__bar" data-k="in" style={{ blockSize: `${inn}%` }} />
            <span className="docs-vmoney__bar" data-k="out" style={{ blockSize: `${out}%` }} />
            <span className="docs-vmoney__month">{['Sep', 'Okt', 'Nov', 'Dez'][i]}</span>
          </span>
        ))}
      </div>
      <p className="docs-vlegend"><span><span className="docs-vlegend__sq" data-k="in" /> Einnahmen</span><span><span className="docs-vlegend__sq" data-k="out" /> Ausgaben</span></p>
    </div>
  );
}

export function MoneyColours({ v }: { v: Visuals }) {
  const [view, setView] = useState('deutan');
  const kinds = v.cvdKinds.filter((k) => k.id !== 'normal');
  return (
    <Fig take={<>Money in is green with a plus, money out has a real minus and its own bar colour, red is kept for what is wrong (the reminder). Seen without red-green vision the in and out colours merge; the signs, the words and the order of the bars still carry it.</>}>
      <CvdFilters v={v} />
      <div className="docs-vpair">
        <div className="docs-vpanel docs-vpanel--plain" role="group" aria-label="Typical vision">
          <p className="docs-vpanel__head"><span>Typical vision</span></p>
          <MoneyContext />
        </div>
        <div className="docs-vpanel docs-vpanel--plain" role="group" aria-label="Simulated colour vision">
          <div className="docs-vpanel__head docs-vpanel__head--control">
            <Segment label="Simulated view" value={view} onChange={setView} options={kinds.map((k) => ({ value: k.id, label: k.id === 'achroma' ? 'Grey' : k.id[0]!.toUpperCase() + k.id.slice(1) }))} />
          </div>
          <div style={{ filter: `url(#docs-cvd-${view})` }}><MoneyContext /></div>
        </div>
      </div>
    </Fig>
  );
}

export function ColourVision({ v }: { v: Visuals }) {
  const { brand, theme } = useSituation();
  const d = v.cvd[`${brand}:${theme}`]!;
  const nearest = (n: { a: string; b: string; de: number }, label: string): ReactNode => (
    <span className="docs-vcvd__near" data-low={n.de < v.deMin ? '' : undefined}>{label} <strong>{n.de.toFixed(1)}</strong> <span className="docs-muted">{short(n.a).replace('data-', '')} / {short(n.b).replace('data-', '')}</span></span>
  );
  return (
    <Fig take={<>The four meaning colours stay apart for most people (in and out ΔE {d.views.normal!.inOut.toFixed(0)}). {(() => { const low = v.cvdKinds.filter((k) => k.id !== 'normal' && d.views[k.id]!.inOut < v.deMin).map((k) => k.label.split(' ')[0]); return low.length ? <>For {low.join(', ')} in and out fall under ΔE {v.deMin}, too close to tell apart. </> : null; })()}So a chart never relies on hue alone: signs, labels and a legend in the same order.</>}>
      <div className="docs-vcvd">
        <p className="docs-vcvd__cols" aria-hidden="true"><span>Meaning: in · out · stock · rest</span><span>Series 1–8</span></p>
        {v.cvdKinds.map((k) => {
          const view = d.views[k.id]!;
          return (
            <div key={k.id} className="docs-vcvd__row">
              <p className="docs-vcvd__label"><strong>{k.label}</strong>{k.share && <span className="docs-muted"> · {k.share}</span>}</p>
              <div className="docs-vcvd__strip" style={{ background: view.box }} role="img" aria-label={`${k.label}: data colours`}>
                <span className="docs-vcvd__group">{view.hex.slice(0, 4).map((h, i) => <span key={i} style={{ background: h }} />)}</span>
                <span className="docs-vcvd__group">{view.hex.slice(4).map((h, i) => <span key={i} style={{ background: h }} />)}</span>
              </div>
              <p className="docs-vcvd__nums">{nearest(view.meaning, 'nearest meaning pair')}{nearest(view.series, 'nearest series pair')}<span className="docs-vcvd__near" data-low={view.inOut < v.deMin ? '' : undefined}>in/out <strong>{view.inOut.toFixed(1)}</strong></span></p>
            </div>
          );
        })}
        <p className="docs-muted docs-vcvd__foot">Distances in OKLab × 100. Under {v.deMin} two fills side by side read as one colour.</p>
      </div>
    </Fig>
  );
}
