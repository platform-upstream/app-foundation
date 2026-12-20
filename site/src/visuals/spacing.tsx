// Foundations › Spacing: the scale and its use, and redlines measured on real components. A
// redline scene renders the module's own components, measures them in the browser after the
// first paint (so it shows what this device and pointer get) and draws the distances over them;
// the legend under it names each token with its value from tokens.css.
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Amount, Button, Chip, Field, Group, IconButton, IconChip, Row, SectionHead, SwitchButton, TextAction } from '@ds/Design';
import { HeadButton, LargeTitle } from '@ds/DesignShell';
import type { TokenData, TokenEntry } from '../data';
import redlines from './redlines.json';
import { Fig, TokenName, pxOf, tokenOf, useSituation } from './shared';

type Edge = 'top' | 'bottom' | 'left' | 'right';
export type Spec =
  | { kind: 'dist'; a: string; ae: Edge; b: string; be: Edge; token: string; what: string; at?: number; dx?: number; dy?: number }
  | { kind: 'size'; el: string; axis: 'x' | 'y'; token: string; what: string; at?: number }
  | { kind: 'box'; el: string; token: string; what: string }
  | { kind: 'font'; el: string; token: string; what: string; dx?: number };
interface Drawn { i: number; x: number; y: number; w: number; h: number; value: number; kind: Spec['kind']; axis: 'x' | 'y'; px: number; py: number; text?: string }

/** `sel` or `sel@n` (the n-th match). */
function pick(root: Element, sel: string): Element | null {
  try {
    const m = /^([^@]*)@(\d+)(?: (.*))?$/.exec(sel);
    if (!m) return root.querySelector(sel);
    const hit = root.querySelectorAll(m[1]!)[+m[2]!] ?? null;
    return hit && m[3] ? hit.querySelector(m[3]) : hit;
  } catch { return null; }
}

function measure(canvas: HTMLElement, specs: Spec[]): Drawn[] {
  const base = canvas.getBoundingClientRect();
  // `sel~content`: the element's content box (its padding left out), as a heading's text line
  const rect = (spec: string) => {
    const [sel, box] = spec.split('~');
    const e = pick(canvas, sel!);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    const cs = getComputedStyle(e);
    const p = box === 'content' ? { t: parseFloat(cs.paddingTop), b: parseFloat(cs.paddingBottom), l: parseFloat(cs.paddingLeft), r: parseFloat(cs.paddingRight) } : { t: 0, b: 0, l: 0, r: 0 };
    return { left: r.left - base.left + p.l, right: r.right - base.left - p.r, top: r.top - base.top + p.t, bottom: r.bottom - base.top - p.b };
  };
  const out: Drawn[] = [];
  specs.forEach((s, i) => {
    const at = 'at' in s && s.at != null ? s.at : 0.5;
    if (s.kind === 'dist') {
      const a = rect(s.a), b = rect(s.b);
      if (!a || !b) return;
      const ea = a[s.ae], eb = b[s.be];
      if (s.ae === 'left' || s.ae === 'right') {
        const top = Math.max(a.top, b.top), bottom = Math.min(a.bottom, b.bottom);
        const [y0, y1] = bottom > top ? [top, bottom] : [b.top, b.bottom];
        const x = Math.min(ea, eb), w = Math.abs(eb - ea);
        out.push({ i, x, y: y0, w, h: y1 - y0, value: w, kind: s.kind, axis: 'x', px: x + w / 2 + (s.dx ?? 0), py: y0 + (y1 - y0) * at + (s.dy ?? 0) });
      } else {
        const left = Math.max(a.left, b.left), right = Math.min(a.right, b.right);
        const [x0, x1] = right > left ? [left, right] : [b.left, b.right];
        const y = Math.min(ea, eb), h = Math.abs(eb - ea);
        out.push({ i, x: x0, y, w: x1 - x0, h, value: h, kind: s.kind, axis: 'y', px: x0 + (x1 - x0) * at + (s.dx ?? 0), py: y + h / 2 + (s.dy ?? 0) });
      }
    } else if (s.kind === 'size') {
      const r = rect(s.el);
      if (!r) return;
      if (s.axis === 'y') out.push({ i, x: r.left - 14, y: r.top, w: 0, h: r.bottom - r.top, value: r.bottom - r.top, kind: s.kind, axis: 'y', px: r.left - 14, py: r.top + (r.bottom - r.top) * at });
      else out.push({ i, x: r.left, y: r.top - 14, w: r.right - r.left, h: 0, value: r.right - r.left, kind: s.kind, axis: 'x', px: r.left + (r.right - r.left) * at, py: r.top - 14 });
    } else if (s.kind === 'font') {
      const e = pick(canvas, s.el);
      if (!e) return;
      const cs = getComputedStyle(e);
      const size = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight);
      // The text's first line, measured on its glyph boxes (a heading's box may be taller than its
      // text): the band is the line box around it, the tick 2 px before its first glyph
      const range = document.createRange();
      range.selectNodeContents(e);
      const rs = [...range.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5);
      if (!rs.length) return;
      const first = rs[0]!;
      const line = rs.filter((r) => r.top < first.bottom && r.bottom > first.top);
      const l = Math.min(...line.map((r) => r.left)) - base.left, r = Math.max(...line.map((r) => r.right)) - base.left;
      const mid = (Math.min(...line.map((r) => r.top)) + Math.max(...line.map((r) => r.bottom))) / 2 - base.top;
      const h = Number.isNaN(lh) ? size * 1.2 : lh;
      // The pill stands just left of the tick, on the first line
      out.push({ i, x: l - 2, y: mid - h / 2, w: r - l + 2, h, value: size, kind: s.kind, axis: 'y', px: l - 6 + (s.dx ?? 0), py: mid, text: `${fmt(size)}/${Number.isNaN(lh) ? '–' : fmt(lh)}` });
    } else {
      const r = rect(s.el);
      if (!r) return;
      out.push({ i, x: r.left, y: r.top, w: r.right - r.left, h: r.bottom - r.top, value: r.bottom - r.top, kind: s.kind, axis: 'y', px: r.left + (r.right - r.left) / 2, py: r.bottom + 12 });
    }
  });
  return place(canvas, out);
}

const labelOf = (d: Drawn) => (d.kind === 'font' ? fmt(d.value) : d.text ?? (d.kind === 'box' ? `${Math.round(d.w)}×${Math.round(d.h)}` : fmt(d.value)));

/** Moves each pill off the words and icons it would cover (and off the pills before it): along its
 *  band, the nearest free place within 64 px (96 for a font size), a low band's pill also a little up
 *  or down off a line; where there is none it stays put. */
function place(canvas: HTMLElement, out: Drawn[]): Drawn[] {
  const base = canvas.getBoundingClientRect();
  const stage = canvas.querySelector('.docs-vred__stage');
  if (!stage) return out;
  type Box = { l: number; t: number; r: number; b: number };
  const busy: Box[] = [];
  const add = (r: DOMRect) => { if (r.width > 0.5 && r.height > 0.5) busy.push({ l: r.left - base.left, t: r.top - base.top, r: r.right - base.left, b: r.bottom - base.top }); };
  const walk = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.nodeValue?.trim()) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) add(r);
  }
  for (const e of stage.querySelectorAll('svg, img')) add(e.getBoundingClientRect());
  // and small filled shapes: an icon's chip, a badge, a dot
  for (const e of stage.querySelectorAll('*')) {
    const r = e.getBoundingClientRect();
    if (r.width > 56 || r.height > 56) continue;
    const cs = getComputedStyle(e);
    if (!/^(?:transparent|rgba\(0, 0, 0, 0\))$/.test(cs.backgroundColor) || cs.backgroundImage !== 'none') add(r);
  }
  // Lines a pill should not sit on where it can help it: a list's separators (drawn by a ::before)
  // and the edges of a box (a pill is inside the box or outside it, not on its border)
  const lines: Box[] = [];
  for (const e of stage.querySelectorAll('*')) {
    const ps = getComputedStyle(e, '::before');
    const r = e.getBoundingClientRect();
    if (ps.content !== 'none' && ps.position === 'absolute' && parseFloat(ps.borderTopWidth) > 0) {
      const t = r.top - base.top + (parseFloat(ps.top) || 0);
      lines.push({ l: r.left - base.left + (parseFloat(ps.left) || 0), t, r: r.right - base.left - (parseFloat(ps.right) || 0), b: t + 1 });
    }
    if (e.matches('.ds-group')) {
      const [l, t, rr, b] = [r.left - base.left, r.top - base.top, r.right - base.left, r.bottom - base.top];
      lines.push({ l, t, r: l + 1, b }, { l: rr - 1, t, r: rr, b }, { l, t, r: rr, b: t + 1 }, { l, t: b - 1, r: rr, b });
    }
  }
  const W = base.width, H = base.height;
  const over = (a: Box, list: Box[], m = 2) => list.some((b) => a.l < b.r + m && a.r > b.l - m && a.t < b.b + m && a.b > b.t - m);
  const hits = (a: Box) => a.l < 0 || a.t < 0 || a.r > W || a.b > H || over(a, busy);
  return out.map((d) => {
    const w = labelOf(d).length * 8.6 + 10, h = 20;
    const box = (px: number, py: number): Box => (d.kind === 'font' ? { l: px - w, t: py - h / 2, r: px, b: py + h / 2 } : { l: px - w / 2, t: py - h / 2, r: px + w / 2, b: py + h / 2 });
    // A horizontal measure moves up or down its band, a vertical one sideways: first to a place off
    // the lines too, else to one off the words only
    const vertical = d.axis === 'x' || d.kind === 'box';
    let best = { px: d.px, py: d.py };
    // (off a line only nearby: a font size may go round its row's box, a measure stays at its band)
    const far = d.kind === 'font' ? 96 : 64;
    search: for (const [clear, reach] of [[(a: Box) => !hits(a) && !over(a, lines, 5), d.kind === 'font' ? far : 24], [(a: Box) => !hits(a), far]] as const) {
      // A vertical measure lower than its pill (a row's 10 px inset under a separator) may also slide
      // up or down within its band's reach, so the pill can sit off the line it starts at
      const slide = !vertical && d.kind === 'dist' && d.h < h ? [0, 4, -4, 8, -8, 12, -12].filter((o) => Math.abs(o) <= d.h / 2 + h / 2 - 3) : [0];
      for (let k = 0; k <= reach; k += 4) {
        const tries = k ? [k, -k] : [0];
        const free = tries.flatMap((o) => (vertical ? [{ px: d.px, py: d.py + o }] : slide.map((y) => ({ px: d.px + o, py: d.py + y })))).find((c) => clear(box(c.px, c.py)));
        if (free) { best = free; break search; }
      }
    }
    busy.push(box(best.px, best.py));
    return { ...d, ...best };
  });
}

const fmt = (n: number) => (Math.abs(n - Math.round(n)) < 0.05 ? String(Math.round(n)) : n.toFixed(1));

/** A token's value here and, where a mouse changes it, there. */
function tokenValue(t: TokenEntry | undefined) {
  if (!t) return { touch: null as number | null, mouse: null as number | null };
  const touch = pxOf(t.light);
  const fine = t.presets?.['media:pointer-fine'];
  return { touch, mouse: fine != null ? pxOf(fine) : null };
}

export function Redline({ data, specs, children, label, wide }: { data: TokenData; specs: Spec[]; children: ReactNode; label: string; wide?: boolean }) {
  const canvas = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState<Drawn[]>([]);
  const { brand, theme } = useSituation();
  useLayoutEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let frame = 0;
    const run = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => setDrawn(measure(el, specs))); };
    run();
    const ro = new ResizeObserver(run);
    ro.observe(el);
    void document.fonts?.ready.then(run);
    return () => { ro.disconnect(); cancelAnimationFrame(frame); };
  }, [specs, brand, theme]);
  return (
    <div className="docs-vred" data-wide={wide ? '' : undefined}>
      <div className="docs-vred__canvas" ref={canvas}>
        <div className="docs-vred__stage" inert>{children}</div>
        <div className="docs-vred__ov" aria-hidden="true">
          {drawn.map((d) => (
            d.kind === 'font'
              ? <span key={d.i} className="docs-vred__line" style={{ left: d.x, top: d.y, width: d.w, height: d.h }} />
              : d.kind === 'box'
              ? <span key={d.i} className="docs-vred__box" style={{ left: d.x, top: d.y, width: d.w, height: d.h }} />
              : d.kind === 'size'
              ? <span key={d.i} className="docs-vred__size" data-axis={d.axis} style={{ left: d.x, top: d.y, width: d.w, height: d.h }} />
              : <span key={d.i} className="docs-vred__band" data-axis={d.axis} style={{ left: d.x, top: d.y, width: d.w, height: d.h }} />
          ))}
          {drawn.map((d) => <span key={`p${d.i}`} className="docs-vred__pill" data-kind={d.kind} style={{ left: d.px, top: d.py }}>{labelOf(d)}</span>)}
        </div>
      </div>
      <p className="docs-vred__live docs-muted">Measured live in this window. On a desktop or with a mouse, margins and controls take their desktop values; the token column gives the phone value.</p>
      <ul className="docs-vred__legend" aria-label={`${label}: measures`}>
        {specs.map((s, i) => {
          const t = tokenOf(data, s.token);
          const v = tokenValue(t);
          const m = drawn.find((d) => d.i === i);
          return (
            <li key={i}>
              <span className="docs-vred__key" data-kind={s.kind}>{m ? m.text ?? (s.kind === 'box' ? `${Math.round(m.w)}×${Math.round(m.h)}` : fmt(m.value)) : v.touch ?? '–'}</span>
              <span className="docs-vred__what">{s.what}</span>
              <span className="docs-vred__tok"><TokenName name={s.token} />{v.touch != null && <span className="docs-muted"> {v.touch}{v.mouse != null && v.mouse !== v.touch ? ` · mouse ${v.mouse}` : ''}</span>}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ------------------------------------------------------------------ the scenes


function RowScene() {
  return (
    <Group label="Buchungen">
      <Row lead={<IconChip icon="wallet" color="accent" />} title="Lohn" subtitle="Acme AG" value={<Amount value={6200} tone="positive" signed />} />
      <Row lead={<IconChip icon="house" color={1} />} title="Miete" subtitle="Anna Muster" value={<Amount value={-2100} />} />
      <Row lead={<IconChip icon="zap" color={3} />} title="Strom" value={<Amount value={-142.3} />} />
    </Group>
  );
}


function SectionScene() {
  return (
    <div className="docs-vred__page">
      <SectionHead title="Bald fällig" count={2} action={<TextAction>Alle</TextAction>} />
      <Group label="Bald fällig">
        <Row lead={<IconChip icon="zap" color={3} />} title="Strom" subtitle="31. Dez." value={<Amount value={-142.3} />} />
        <Row lead={<IconChip icon="tv" color={6} />} title="Internet" subtitle="12. Jan." value={<Amount value={-59.9} />} />
      </Group>
      <SectionHead title="Konten" action={<TextAction>Alle</TextAction>} />
      <Group label="Konten">
        <Row lead={<IconChip icon="landmark" color={5} />} title="Privatkonto" value={<Amount value={8420.75} />} />
      </Group>
    </div>
  );
}


function FieldScene() {
  return (
    <div>
      <Field label="Betreff" defaultValue="Stromrechnung Dezember" />
      <Field label="Gutschein" placeholder="Code" action={<Button size="compact">Prüfen</Button>} />
    </div>
  );
}


function HeadScene() {
  return (
    <LargeTitle title="Eingang" count={12}
      actions={<><HeadButton label="Suchen" icon="search" /><HeadButton label="Hinzufügen" icon="plus" /></>} />
  );
}


function TargetScene() {
  return (
    <div className="docs-vred__targets">
      <IconButton icon="pencil" label="Bearbeiten" />
      <Chip selected>Monat</Chip>
      <SwitchButton checked onChange={() => undefined}>Erinnern</SwitchButton>
    </div>
  );
}


function TypeScene({ data }: { data: TokenData }) {
  // The large title fits a share of the screen (cqi): measured against this narrow box it would
  // show less than an app on this window gets, so the scene takes the share of the window instead
  const fit = tokenOf(data, '--ds-largetitle-fit')?.raw.replace(/cqi\b/, 'vw');
  return (
    <div className="docs-vred__page docs-vred__page--type" style={fit ? ({ '--ds-largetitle-fit': fit } as CSSProperties) : undefined}>
      <LargeTitle title="Übersicht" subtitle="Dezember 2026" />
      <SectionHead title="Bald fällig" count={2} />
      <Group label="Bald fällig">
        <Row lead={<IconChip icon="zap" color={3} />} title="Strom" subtitle="31. Dez." value={<Amount value={-142.3} />} />
      </Group>
    </div>
  );
}

const NODES: Record<string, (p: { data: TokenData }) => ReactNode> = { type: TypeScene, row: RowScene, section: SectionScene, field: FieldScene, head: HeadScene, targets: TargetScene };
/** The measures of each scene (src/visuals/redlines.json, also read by the Markdown twins). */
const SCENES = redlines as unknown as Record<string, { specs: Spec[]; label: string; take: string; wide?: boolean }>;

export function RedlineScene({ data, scene }: { data: TokenData; scene: string }) {
  const s = SCENES[scene];
  if (!s) return <p className="docs-muted">No scene {scene}.</p>;
  const Node = NODES[scene]!;
  return <Fig take={s.take}><Redline data={data} specs={s.specs} label={s.label} wide={s.wide}><Node data={data} /></Redline></Fig>;
}

// ------------------------------------------------------------------ the scale

const STEPS = [0, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48];

export function SpaceScale({ data }: { data: TokenData }) {
  // Who reads each step: tokens whose value is var(--ds-space-N)
  const users = (n: number) => data.index.filter((t) => t.level >= 2 && !t.name.startsWith('--ds-space-') && new RegExp(`var\\(--ds-space-${n}\\)(?![\\d_])`).test(t.raw)).map((t) => t.name);
  return (
    <Fig take="A 4 px grid with two half steps (2 and 6) for icon-to-text gaps. Up to 24 the steps grow by 4, then by 8: each step is a visible change (at least 1.2 times the one before), and the named roles sit on it.">
      <ol className="docs-vspace">
        {STEPS.map((n, i) => {
          const prev = STEPS[i - 1];
          const ratio = prev ? n / prev : null;
          const list = users(n);
          return (
            <li key={n} data-half={n === 2 || n === 6 ? '' : undefined}>
              <span className="docs-vspace__n">{n}</span>
              <span className="docs-vspace__sq-wrap"><span className="docs-vspace__sq" style={{ inlineSize: n, blockSize: n }} /></span>
              <span className="docs-vspace__ratio">{ratio ? `×${ratio.toFixed(2).replace(/\.?0+$/, '')}` : ''}</span>
              <span className="docs-vspace__users">
                {list.slice(0, 4).map((u) => <code key={u}>{u.replace('--ds-', '')}</code>)}
                {list.length > 4 && <span className="docs-muted">+{list.length - 4}</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </Fig>
  );
}
