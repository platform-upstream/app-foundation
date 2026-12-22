// One documentation page: head (title, summary, copy as Markdown), the generated body with live
// examples, widgets and do/don't pairs in place, the props of its components, related pages.
import { Inline, breakable } from './Inline';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType, type CSSProperties, type ReactElement, type ReactNode, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { scrollEdges, useScrollEdges } from '@ds/scroll-edges';
import { Button, ContextMenu, HeadingLevel, Icon, IconButton, Segment, Status, Tabs, TextAction } from '@ds/Design';
import { DEVICE_ICON, DEVICES, DeviceFrame, type Device } from './DeviceFrame';
import { copyText } from './copy';
import { shortCode } from './codeBreak';
import { BASE, groupId, meta, nav, sectionSlugs, type ComponentProps, type ExampleData, type PageData, type PageStatus, type PairHalf } from './data';
import { Link, SCROLL_RESTORED, scrollToHash, useLinkCapture, useRouter } from './router';
import { Widget } from './widgets';
import { Playground } from './Playground';
import { Anatomy } from './Anatomy';
import { SectionChip } from './sections';

const SECTION_TITLE: Record<string, string> = { 'getting-started': 'Getting started', foundations: 'Foundations', components: 'Components', patterns: 'Patterns', templates: 'Templates', content: 'Content', accessibility: 'Accessibility' };

function Html({ html, className }: { html: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLinkCapture(ref);
  // The copy buttons of the Markdown's code blocks (generated HTML, no React of their own)
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const on = (e: MouseEvent) => {
      const btn = (e.target as Element).closest('[data-copy]');
      const code = btn?.closest('.docs-codeblock')?.querySelector('pre')?.textContent;
      if (code != null) void copyText(code, 'Code');
    };
    el.addEventListener('click', on);
    return () => el.removeEventListener('click', on);
  }, []);
  return <div ref={ref} className={className} dangerouslySetInnerHTML={{ __html: html.replaceAll('%BASE%', BASE) }} />;
}

export function Code({ html, code, label = 'Code' }: { html: string; code: string; label?: string }) {
  return (
    <div className={`docs-codeblock${shortCode(code) ? ' docs-codeblock--short' : ''}`}>
      <div className="docs-code" dangerouslySetInnerHTML={{ __html: html }} />
      <IconButton icon="copy" label={`Copy ${label.toLowerCase()}`} size="sm" className="docs-copy" onClick={() => void copyText(code, label)} />
    </div>
  );
}

type View = 'fit' | Device;
// "MacBook" ends in a part that a very narrow phone leaves out (CSS): "Mac" still names it
const VIEWS: { value: View; label: ReactNode; icon: ReactElement }[] = [{ value: 'fit', label: 'Fit', icon: DEVICE_ICON.fit }, ...(Object.keys(DEVICES) as Device[]).map((d) => ({
  value: d, icon: DEVICE_ICON[d],
  label: d === 'desktop' ? <>Mac<span className="docs-example__long">Book</span></> : DEVICES[d].label,
}))];

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** A device too wide for the column at 0.75 of its size: the example reaches out over the table of
 *  contents and the main area's margins (never over the navigation), from 900 px on; the device then
 *  grows into the wider stage (CSS). Below 900 px it pans inside the stage instead. Returns the
 *  margins to set. */
function useWideExample(fig: RefObject<HTMLElement | null>, view: View): { start: number; end: number } | null {
  const [wide, setWide] = useState<{ start: number; end: number } | null>(null);
  useIsoLayoutEffect(() => {
    const el = fig.current;
    if (!el || view === 'fit') { setWide(null); return; }
    const measure = () => {
      const col = el.parentElement;
      if (!col || !matchMedia('(min-width: 900px)').matches) { setWide(null); return; }
      const c = col.getBoundingClientRect();
      const main = el.closest('.docs-main')?.getBoundingClientRect() ?? c;
      const edge = 16;
      // the stage's sides (slim for the MacBook, CSS), the panel's mat and border
      const stagePad = 2 * (view === 'desktop' ? 8 : 24) + 2 * 8 + 2;
      const need = DEVICES[view].body[0] * 0.75 + stagePad - c.width;
      if (need <= 0) { setWide(null); return; }
      // Within the page's main area only (the navigation stays visible): first to the right, over
      // the table of contents, then into the main area's left margin
      const end = Math.max(0, Math.min(need, Math.min(main.right, document.documentElement.clientWidth) - edge - c.right));
      const start = Math.max(0, Math.min(need - end, c.left - main.left - edge));
      setWide((w) => (w && w.start === Math.round(start) && w.end === Math.round(end) ? w : { start: Math.round(start), end: Math.round(end) }));
    };
    measure();
    addEventListener('resize', measure);
    return () => removeEventListener('resize', measure);
  }, [fig, view]);
  return wide;
}

/** A preview taller than its cap (the hero on a phone, CSS): marked, so it fades out and the bar
 *  under it offers "Show all" (on the bar's one line: nothing moves when the mark comes). Measured
 *  on the view in place (never while a switch morphs: the old view and the morph's own heights
 *  would count), again when a switch ends. */
function useCapped(ref: RefObject<HTMLDivElement | null>, on: boolean, morphing: boolean) {
  const [over, setOver] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!on || morphing || !el || typeof ResizeObserver === 'undefined') return;
    const measure = () => setOver(el.scrollHeight > el.clientHeight + 1);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const layer = el.querySelector(':scope > [data-layer]:not([data-leaving])');
    if (layer) ro.observe(layer);
    measure();
    return () => ro.disconnect();
  }, [ref, on, morphing]);
  return over;
}

/** The bottom of what sticks over the page's top (the header, a stuck tab bar). */
function stuckBottom(): number {
  let b = document.querySelector('.docs-header')?.getBoundingClientRect().bottom ?? 0;
  for (const el of document.querySelectorAll<HTMLElement>('.docs-stick[data-stuck], .docs-tabs')) {
    if (getComputedStyle(el).position !== 'sticky') continue;
    const r = el.getBoundingClientRect();
    if (r.height && r.top <= b + 1) b = Math.max(b, r.bottom);
  }
  return b;
}

/** The timing of the morph: the tokens' slow duration with the spatial curve (a linear() spring
 *  read point by point; any other curve eases out). */
function morphTiming(): { ms: number; ease: (t: number) => number } {
  const cs = getComputedStyle(document.documentElement);
  const raw = cs.getPropertyValue('--ds-duration-slow').trim();
  const ms = (parseFloat(raw) * (/[^m]s$/.test(raw) ? 1000 : 1)) || 300;
  const curve = cs.getPropertyValue('--ds-ease-spatial').trim();
  const pts = /^linear\(([^%]*)\)$/.exec(curve)?.[1]?.split(',').map(Number).filter((n) => !Number.isNaN(n));
  if (!pts || pts.length < 2) return { ms, ease: (t) => 1 - (1 - t) ** 3 };
  return { ms, ease: (t) => { const x = Math.min(1, Math.max(0, t)) * (pts.length - 1); const i = Math.min(pts.length - 2, Math.floor(x)); return pts[i]! + (pts[i + 1]! - pts[i]!) * (x - i); } };
}

type Box = { x: number; y: number; w: number };
/** The thing a view shows: the device, or the whole example. */
const subjectOf = (layer: Element) => layer.querySelector('.docs-dev') ?? layer;

/** A device's lid (the bezel around the screen) inside its box, from the box alone (the drawing's
 *  own scale may not be set yet when the morph measures): place, size, corner radii, the screen's
 *  insets and corner radius, all in page px. The MacBook's base hangs under the lid. */
type Lid = { x: number; y: number; w: number; h: number; rt: number; rb: number; pt: number; px: number; pb: number; sr: number; s: number };
const LID: Record<Device, { w: number; base: number; rt: number; rb: number; pt: number; px: number; pb: number; sr: number }> = {
  phone: { w: 418, base: 0, rt: 66, rb: 66, pt: 14, px: 14, pb: 14, sr: 52 },
  tablet: { w: 868, base: 0, rt: 46, rb: 46, pt: 24, px: 24, pb: 24, sr: 22 },
  desktop: { w: 1484, base: 30, rt: 28, rb: 12, pt: 30, px: 22, pb: 24, sr: 6 },
};
function lidOf(box: { x: number; y: number; w: number; h: number }, device: Device): Lid {
  const l = LID[device];
  const s = box.w / DEVICES[device].body[0];
  const w = l.w * s;
  return { x: box.x + (box.w - w) / 2, y: box.y, w, h: box.h - l.base * s, rt: l.rt * s, rb: l.rb * s, pt: l.pt * s, px: l.px * s, pb: l.pb * s, sr: l.sr * s, s };
}
const mix = (a: number, b: number, p: number) => a + (b - a) * p;

/**
 * The switch between Fit, iPhone, iPad and MacBook morphs: the view switched from stays over the
 * new one for the morph (`leaving`); between devices one drawn bezel changes shape and the screens
 * fade through it (Fit only zooms a little and hands over); the stage's height follows. The page
 * scrolls along in the same frames so the switch stays where it was tapped (or, for a device that
 * would start under the header, so far that the device shows whole). Reduced motion: the switch and the scroll
 * at once. `deps`: later layout changes of the same switch (the wider margins), which measure again.
 */
function useViewMorph(fig: RefObject<HTMLElement | null>, preview: RefObject<HTMLDivElement | null>, view: View, setView: (v: View) => void, deps: unknown[]) {
  const [leaving, setLeaving] = useState<View | null>(null);
  const from = useRef<{ layer: DOMRect; subject: DOMRect; preview: DOMRect; anchor: number; start: number; s0: number; t: number } | null>(null);
  const frame = useRef(0);
  // No scroll anchoring while the page scrolls along (the browser would correct the stage's growth
  // between the morph's frames on its own: a second motion)
  const anchor = (on: boolean) => { document.documentElement.style.overflowAnchor = on ? '' : 'none'; };
  const clear = () => {
    cancelAnimationFrame(frame.current);
    anchor(true);
    const pv = preview.current;
    if (!pv) return;
    pv.style.removeProperty('block-size'); pv.style.removeProperty('max-block-size');
    for (const l of pv.querySelectorAll<HTMLElement>(':scope > [data-layer]')) for (const k of ['transform', 'transform-origin', 'opacity', 'visibility', 'inset-inline-start', 'inset-block-start', 'inline-size']) l.style.removeProperty(k);
    pv.querySelector<HTMLElement>(':scope > .docs-morph')?.removeAttribute('style');
  };
  useEffect(() => () => { cancelAnimationFrame(frame.current); anchor(true); }, []);
  const pick = (v: View) => {
    const pv = preview.current;
    const views = fig.current?.querySelector('.docs-example__views');
    if (v === view || !pv || !views) { setView(v); return; }
    clear();
    const layer = pv.querySelector(':scope > [data-layer]:not([data-leaving])');
    if (!layer) { setView(v); return; }
    from.current = { layer: layer.getBoundingClientRect(), subject: subjectOf(layer).getBoundingClientRect(), preview: pv.getBoundingClientRect(), anchor: views.getBoundingClientRect().top, start: 0, s0: scrollY, t: 0 };
    setLeaving(matchMedia('(prefers-reduced-motion: reduce)').matches ? null : view);
    setView(v);
  };
  useIsoLayoutEffect(() => {
    const f = from.current;
    const pv = preview.current;
    const views = fig.current?.querySelector('.docs-example__views');
    const cur = pv?.querySelector<HTMLElement>(':scope > [data-layer]:not([data-leaving])');
    if (!f || !pv || !views || !cur) return;
    const old = pv.querySelector<HTMLElement>(':scope > [data-leaving]');
    clear();
    // The new view as it will stand (scrolled back to where the switch started from; a shorter page
    // may not reach that far, so measure from where it is)
    scrollTo({ top: f.s0, behavior: 'instant' });
    const base = scrollY;
    const pr = pv.getBoundingClientRect();
    const cr = cur.getBoundingClientRect();
    const sr = subjectOf(cur).getBoundingClientRect();
    const oldH = old ? f.preview.height : pr.height;
    // A capped stage (the hero on a phone) ends at the cap when its view is taller than the cap's
    // threshold (CSS decides that from its scroll timeline, off while morphing)
    const cs = getComputedStyle(pv);
    const cap = parseFloat(cs.getPropertyValue('--docs-cap')), capOver = parseFloat(cs.getPropertyValue('--docs-cap-over'));
    const newH = pv.hasAttribute('data-cap') && cap && capOver && cur.offsetHeight > capOver ? cap : pr.height;
    // One scroll, run with the morph: the switch stays where it was tapped (the page scrolls by the
    // stage's change), unless the new device would then start under the header: the page stops
    // where its top is 16 px under it (the device and the switch below it both in view). Both ends
    // lie in the range the page can scroll at that moment (no clamped, jerky path near the top)
    const d = newH - oldH;
    const short = pr.height - newH;
    const top0 = base + views.getBoundingClientRect().top - short - d - f.anchor;
    const maxEnd = Math.max(0, document.documentElement.scrollHeight - short - innerHeight);
    const stuck = stuckBottom();
    let target = top0 + d;
    if (sr.top + base - target < stuck + 8) target = Math.min(target, sr.top + base - stuck - 16);
    const end = Math.min(maxEnd, Math.max(0, target));
    // The path starts where the page stood at the tap (the stage still has its old height then):
    // the first frame moves nothing, not even by a rounding
    const start = Math.min(Math.max(0, maxEnd - d), f.s0);
    if (!old) { from.current = null; scrollTo({ top: end, behavior: 'instant' }); return; }
    anchor(false);
    // The old view in its old place, in the preview's coordinates; the subjects' boxes
    const left = f.layer.left - pr.left;
    const oldTop = f.layer.top - f.preview.top;
    Object.assign(old.style, { insetInlineStart: `${left}px`, insetBlockStart: `${oldTop}px`, inlineSize: `${f.layer.width}px` });
    const o: Box = { x: f.subject.left - f.layer.left + left + f.subject.width / 2, y: f.subject.top - f.preview.top, w: f.subject.width };
    const curLeft = cr.left - pr.left, curTop = cr.top - pr.top;
    const oldDev = old.querySelector('.docs-dev')?.getAttribute('data-device') as Device | null;
    const curDev = cur.querySelector('.docs-dev')?.getAttribute('data-device') as Device | null;
    const { ms, ease } = morphTiming();
    if (!f.start) f.start = performance.now();
    const clamp = (x: number) => Math.min(1, Math.max(0, x));
    const outline = pv.querySelector<HTMLElement>(':scope > .docs-morph');
    // The end: the new view as laid out; the old one and the outline stay hidden until React
    // removes them (a frame may be painted before that: never with the old view back in full)
    const finish = () => {
      old.style.visibility = 'hidden';
      if (outline) outline.style.display = 'none';
      for (const k of ['transform', 'transform-origin', 'opacity']) cur.style.removeProperty(k);
      pv.style.removeProperty('block-size'); pv.style.removeProperty('max-block-size');
      anchor(true);
      from.current = null;
      setLeaving(null);
    };
    // The morph's time, never back (a frame's timestamp may lie before the tap's own clock): the
    // page's scroll follows it, one motion that ends in the frame the morph ends, at the exact end
    const progress = (now: number) => (f.t = Math.max(f.t, Math.min(1, (now - f.start) / ms)));
    let step: (now: number) => void;
    if (oldDev && curDev && outline) {
      // Device to device: one bezel. A drawn outline (bezel, ring, blank screen) runs from the old
      // lid to the new one in size, place and radii; each device is fitted onto it frame by frame.
      // The old screen fades into the outline's blank one, then the new one fades in over it: the
      // two never show at once (no double bezel, no trailing edge)
      const oL = lidOf({ x: o.x - o.w / 2, y: o.y, w: o.w, h: f.subject.height }, oldDev);
      const nL = lidOf({ x: sr.left - pr.left, y: sr.top - pr.top, w: sr.width, h: sr.height }, curDev);
      old.style.transformOrigin = `${oL.x - left}px ${oL.y - oldTop}px`;
      cur.style.transformOrigin = `${nL.x - curLeft}px ${nL.y - curTop}px`;
      outline.style.display = 'block';
      step = (now: number) => {
        const t = progress(now);
        const p = ease(t);
        const b = { x: mix(oL.x, nL.x, p), y: mix(oL.y, nL.y, p), w: mix(oL.w, nL.w, p), h: mix(oL.h, nL.h, p) };
        const fit = (L: Lid) => `translate(${b.x - L.x}px, ${b.y - L.y}px) scale(${b.w / L.w}, ${b.h / L.h})`;
        old.style.transform = fit(oL);
        cur.style.transform = fit(nL);
        // The new screen starts as the old one is gone: the drawn bezel (opaque) carries the moment between
        const a = 1 - clamp(t / 0.3), c = clamp((t - 0.3) / 0.4);
        old.style.opacity = String(a);
        cur.style.opacity = String(c);
        const s = mix(oL.s, nL.s, p);
        Object.assign(outline.style, {
          transform: `translate(${b.x}px, ${b.y}px)`, inlineSize: `${b.w}px`, blockSize: `${b.h}px`,
          borderRadius: `${mix(oL.rt, nL.rt, p)}px ${mix(oL.rt, nL.rt, p)}px ${mix(oL.rb, nL.rb, p)}px ${mix(oL.rb, nL.rb, p)}px`,
          padding: `${mix(oL.pt, nL.pt, p)}px ${mix(oL.px, nL.px, p)}px ${mix(oL.pb, nL.pb, p)}px`,
        });
        outline.style.setProperty('--ring', `${3 * s}px`);
        outline.style.setProperty('--sr', `${mix(oL.sr, nL.sr, p)}px`);
        // Its drop shadow only while neither device shows its own
        outline.style.setProperty('--shadow', String(1 - Math.max(a, c)));
        pv.style.maxBlockSize = 'none';
        pv.style.blockSize = `${mix(oldH, newH, p)}px`;
        scrollTo({ top: mix(start, end, p), behavior: 'instant' });
        if (t < 1) { frame.current = requestAnimationFrame(step); return; }
        finish();
      };
    } else {
      // To and from Fit the two layers differ in shape: they zoom a little and hand over, the new
      // one coming in about 30 ms before the old is gone (never an empty stage; one of the two is no device)
      const n: Box = { x: sr.left - pr.left + sr.width / 2, y: sr.top - pr.top, w: sr.width };
      const zoom = 0.97;
      const lead = Math.max(0, 0.3 - 30 / ms);
      old.style.transformOrigin = `${o.x - left}px ${o.y - oldTop}px`;
      cur.style.transformOrigin = `${n.x - curLeft}px ${n.y - curTop}px`;
      step = (now: number) => {
        const t = progress(now);
        const p = ease(t);
        old.style.transform = `scale(${1 + (zoom - 1) * t})`;
        old.style.opacity = String(1 - clamp(t / 0.3));
        cur.style.transform = `scale(${zoom + (1 - zoom) * p})`;
        cur.style.opacity = String(clamp((t - lead) / 0.45));
        pv.style.maxBlockSize = 'none';
        pv.style.blockSize = `${mix(oldH, newH, p)}px`;
        scrollTo({ top: mix(start, end, p), behavior: 'instant' });
        if (t < 1) { frame.current = requestAnimationFrame(step); return; }
        finish();
      };
    }
    step(performance.now());
  }, [view, ...deps]);
  return { leaving, pick };
}

/** `compact`: no caption (the hero, whose words stand in the page's lead above). `cap`: on a phone
 *  the stage stops at a height and fades, with a button to show all of it (the hero: the tabs stay
 *  near the top). */
export function Example({ data, Component, compact, cap }: { data: ExampleData; Component: ComponentType | undefined; compact?: boolean; cap?: boolean }) {
  const [code, setCode] = useState(false);
  const [view, setView] = useState<View>(data.view ?? 'fit');
  const [all, setAll] = useState(false);
  const preview = useRef<HTMLDivElement>(null);
  const fig = useRef<HTMLElement>(null);
  const capped = cap && data.cap !== 'none' && !all && view === 'fit';
  const wide = useWideExample(fig, view);
  const [pans, setPans] = useState(false);
  const { leaving, pick } = useViewMorph(fig, preview, view, setView, [wide]);
  const over = useCapped(preview, !!capped, leaving !== null);
  const wideStyle = wide ? ({ marginInlineStart: -wide.start, marginInlineEnd: -wide.end } as CSSProperties) : undefined;
  return (
    <figure className="docs-example" data-layout={data.layout} data-wide={wide ? '' : undefined} style={wideStyle} ref={fig} id={`example-${data.id.replace(/\//g, '-')}`} aria-label={compact ? data.title : undefined}>
      {!compact && (
        <figcaption className="docs-example__head">
          <span className="docs-example__title">{data.title}</span>
          {data.description && <span className="docs-example__desc"><Inline text={data.description} /></span>}
        </figcaption>
      )}
      <div className="docs-preview" data-view={view} data-morph={leaving ? '' : undefined} data-cap={capped ? '' : undefined} data-over={capped && over ? '' : undefined} ref={preview}>
        {/* The view switched from stays a moment over the new one (useViewMorph), hidden from all but the eye;
            between two devices a drawn bezel under both carries the change of outline */}
        {leaving && <div className="docs-morph" aria-hidden="true"><div /></div>}
        {(leaving && leaving !== view ? [leaving, view] : [view]).map((v) => {
          const live = v === view;
          const gone = live ? {} : { 'data-leaving': '', 'aria-hidden': true, inert: true };
          return v === 'fit'
            // A page shown inside the docs page: its title is an h3 (one h1 per document)
            ? <div key="fit" className="docs-preview__inner" lang="de" data-layer="" {...gone}><HeadingLevel level={3}>{Component ? <Component /> : <p className="docs-muted">Example missing.</p>}</HeadingLevel></div>
            : <div key={v} className="docs-dev-stage" data-layer="" {...gone} {...(live && pans ? { tabIndex: 0, role: 'region', 'aria-label': `${data.title} on the ${DEVICES[v].label}, scrolls sideways` } : {})}><DeviceFrame example={data.id} device={v} title={data.title} size="readable" shell={!/^(templates|shell)\//.test(data.id)} onPan={live ? setPans : undefined} hold={live && leaving !== null && leaving !== v} /></div>;
        })}
        {view !== 'fit' && pans && !leaving && <p className="docs-dev-hint"><Icon name="chevL" />Swipe to see the whole {DEVICES[view].label}<Icon name="chevR" /></p>}
      </div>
      <div className="docs-example__bar">
        <Segment small inline label={`Width of ${data.title}`} value={view} onChange={pick} options={VIEWS} className="docs-example__views" />
        <TextAction icon={code ? 'chevD' : 'chevR'} onClick={() => setCode((c) => !c)} aria-expanded={code} muted>{code ? 'Hide code' : 'Show code'}</TextAction>
        <TextAction icon="copy" onClick={() => void copyText(data.code, 'Code')} muted>Copy</TextAction>
        {capped && over && <TextAction icon="chevD" className="docs-preview__all" onClick={() => setAll(true)}>Show all</TextAction>}
      </div>
      {code && <div className="docs-example__code"><div className="docs-code" dangerouslySetInnerHTML={{ __html: data.html }} /></div>}
    </figure>
  );
}

/** A whole screen (a template) at phone and desktop width, live in frames, with its code. */
function Screen({ data, solo }: { data: ExampleData; solo?: boolean }) {
  const [code, setCode] = useState(false);
  return (
    <figure className="docs-screen" id={`screen-${data.id.replace(/\//g, '-')}`}>
      {/* A template page's one screen: its caption says the page's lead again, so only a screen reader gets it */}
      <figcaption className={solo ? 'docs-example__head docs-sr' : 'docs-example__head'}>
        <span className="docs-example__title">{data.title}</span>
        {data.description && <span className="docs-example__desc"><Inline text={data.description} /></span>}
      </figcaption>
      <div className="docs-screen__frames">
        <DeviceFrame example={data.id} device="phone" title={data.title} />
        <DeviceFrame example={data.id} device="desktop" title={data.title} />
      </div>
      <div className="docs-example__bar">
        <TextAction icon={code ? 'chevD' : 'chevR'} onClick={() => setCode((c) => !c)} aria-expanded={code} muted>{code ? 'Hide code' : 'Show code'}</TextAction>
        <TextAction icon="copy" onClick={() => void copyText(data.code, 'Code')} muted>Copy</TextAction>
        <a className="docs-screen__open" href={`${BASE}frame/?ex=${encodeURIComponent(data.id)}`} target="_blank" rel="noopener">Open alone<Icon name="arrowUpRight" /></a>
      </div>
      {code && <div className="docs-example__code"><div className="docs-code" dangerouslySetInnerHTML={{ __html: data.html }} /></div>}
    </figure>
  );
}

function PairCard({ half, Component, data }: { half: PairHalf; Component?: ComponentType; data?: ExampleData }) {
  const ok = half.kind === 'do';
  return (
    <figure className="docs-pair" data-kind={half.kind}>
      {data && (
        <div className="docs-preview docs-preview--pair" data-layout={data.layout}><div className="docs-preview__inner" lang="de"><HeadingLevel level={3}>{Component ? <Component /> : null}</HeadingLevel></div></div>
      )}
      <figcaption className="docs-pair__text">
        <span className="docs-pair__label"><Icon name={ok ? 'checkCircle' : 'xCircle'} />{ok ? 'Do' : "Don't"}</span>
        <Html html={half.html} />
      </figcaption>
    </figure>
  );
}

export function PropsTable({ comp }: { comp: ComponentProps }) {
  // No column of dashes: the descriptions show only when a prop of this component has one
  const described = comp.props.some((p) => p.description);
  return (
    <section className="docs-props" aria-labelledby={`props-${comp.name}`}>
      <h3 id={comp.name.toLowerCase()}><span id={`props-${comp.name}`}>{comp.name}</span></h3>
      {comp.description && <p className="docs-props__desc"><Inline text={comp.description} /></p>}
      {comp.props.length === 0 ? <p className="docs-muted">No props of its own.</p> : (
        <div className="docs-table-wrap edge-fade" data-ds-scroll-x="" tabIndex={0} role="group" aria-label="Table, scrolls sideways">
          <table className="docs-table docs-proptable">
            <thead><tr><th scope="col">Prop</th><th scope="col">Type</th><th scope="col">Default</th>{described && <th scope="col">Description</th>}</tr></thead>
            <tbody>
              {comp.props.map((p) => (
                <tr key={p.name}>
                  <th scope="row"><code>{p.name}</code>{p.required && <span className="docs-required" title="required">required</span>}{p.deprecated && <span className="docs-required docs-deprecated">deprecated</span>}</th>
                  <td data-label="Type"><code className="docs-type">{breakable(p.type)}</code></td>
                  <td data-label="Default" data-empty={p.default ? undefined : ''}>{p.default ? <code>{breakable(p.default)}</code> : <span className="docs-muted">–</span>}</td>
                  {described && <td data-label="Description" data-empty={p.description ? undefined : ''}>{p.description ? <Inline text={p.description} /> : <span className="docs-muted">–</span>}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {comp.nativeText && <p className="docs-props__native">Also takes the {comp.nativeText}.</p>}
      <p className="docs-props__source"><a href={`https://github.com/platform-upstream/app-foundation/blob/main/${comp.source}#L${comp.line}`}>{comp.source.split('/').pop()}:{comp.line}</a></p>
    </section>
  );
}

const PLACEHOLDER = /<div data-(example|widget|pair|screen)="([^"]+)"(?: data-arg="([^"]*)")?><\/div>/g;
const H2 = /<h2 id="([^"]+)"/g;

/** The page's HTML cut at its h2s: the part before the first one (id null), then one part per h2. */
function splitAtH2(html: string): { id: string | null; html: string }[] {
  const out: { id: string | null; html: string }[] = [];
  const starts: { id: string; at: number }[] = [];
  H2.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = H2.exec(html))) starts.push({ id: m[1]!, at: m.index });
  out.push({ id: null, html: html.slice(0, starts[0]?.at ?? html.length) });
  starts.forEach((st, i) => out.push({ id: st.id, html: html.slice(st.at, starts[i + 1]?.at ?? html.length) }));
  return out;
}

/** One part of the page: its prose with the live examples, widgets and do/don't pairs in place. */
function Chunk({ page, html, skip }: { page: PageData; html: string; skip?: string }) {
  const { loaded } = useRouter();
  const parts: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  PLACEHOLDER.lastIndex = 0;
  while ((m = PLACEHOLDER.exec(html))) {
    const before = html.slice(last, m.index);
    const [, kind, id, arg] = m;
    if (before.trim()) parts.push(<Html key={`h${i++}`} html={before} className="docs-prose" />);
    if (kind === 'example' && id && id !== skip) {
      const data = page.exampleData[id];
      if (data) parts.push(<Example key={`e${i++}`} data={data} Component={loaded.examples[id]} />);
    } else if (kind === 'screen' && id) {
      const data = page.exampleData[id];
      if (data) parts.push(<Screen key={`s${i++}`} data={data} solo={/^templates\//.test(id) && (html.match(/<div data-screen="/g) ?? []).length === 1} />);
    } else if (kind === 'widget' && id) {
      parts.push(<Widget key={`w${i++}`} id={id} arg={arg ?? null} />);
    } else if (kind === 'pair' && id) {
      const pair = page.pairs[Number(id)];
      if (pair) {
        parts.push(
          <div key={`p${i++}`} className="docs-pairs">
            {[pair.do, pair.dont].map((half, k) => half && (
              <PairCard key={k} half={half} Component={half.example ? loaded.examples[half.example] : undefined} data={half.example ? page.exampleData[half.example] : undefined} />
            ))}
          </div>,
        );
      }
    }
    last = m.index + m[0].length;
  }
  const rest = html.slice(last);
  if (rest.trim()) parts.push(<Html key={`h${i++}`} html={rest} className="docs-prose" />);
  return <>{parts}</>;
}

/** Which parts of a guide the reader has opened or closed (page and part), kept while they stay on the
 *  site: after Back the page is as tall as it was left. */
const folds = new Map<string, boolean>();
/** A guide with this many parts folds them on a phone. */
const FOLD_FROM = 4;

/** One part of a guide: its heading and what follows. From the tablet on it always shows; on a phone
 *  (site.css .docs-fold) the heading opens and closes it, so a long page starts as a list of its parts. */
function Fold({ page, id, html, first }: { page: PageData; id: string; html: string; first: boolean }) {
  const key = `${page.slug}#${id}`;
  const [open, setOpen] = useState(() => folds.get(key) ?? first);
  const ref = useRef<HTMLElement>(null);
  const set = useCallback((v: boolean) => { folds.set(key, v); setOpen(v); }, [key]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reveal = () => set(true);
    el.addEventListener('docs-reveal', reveal);
    return () => el.removeEventListener('docs-reveal', reveal);
  }, [set]);
  const end = html.indexOf('</h2>') + '</h2>'.length;
  const rules = (html.match(/class="docs-rule"/g) ?? []).length;
  const title = page.toc.find((t) => t.id === id)?.title ?? id;
  return (
    <section className="docs-fold" data-docs-fold="" data-open={open ? '' : undefined} ref={ref}>
      <div className="docs-fold__head">
        <Html html={html.slice(0, end)} className="docs-prose" />
        {rules > 0 && <span className="docs-fold__n" aria-hidden="true">{rules}</span>}
        <button type="button" className="docs-fold__btn" aria-expanded={open} aria-controls={`part-${id}`} aria-label={title} onClick={() => set(!open)}><Icon name="chevD" /></button>
      </div>
      <div className="docs-fold__body" id={`part-${id}`}><Chunk page={page} html={html.slice(end)} /></div>
    </section>
  );
}

/** The first example of the page when it stands before any h2: the page's hero. */
function heroOf(page: PageData): string | null {
  const intro = splitAtH2(page.html)[0]!.html;
  PLACEHOLDER.lastIndex = 0;
  const m = PLACEHOLDER.exec(intro);
  return m && m[1] === 'example' && m[2] && page.exampleData[m[2]] ? m[2] : null;
}

const RELEASE = /^v\d+-\d+-\d+$/;
const SHOWN_RELEASES = 5;

type TabId = 'usage' | 'playground' | 'accessibility' | 'anatomy' | 'props' | 'changes';
const TAB_OF: Record<string, TabId> = { accessibility: 'accessibility', keyboard: 'accessibility', 'screen-readers': 'accessibility' };
const TAB_LABEL: Record<TabId, string> = { usage: 'Usage', playground: 'Playground', accessibility: 'Accessibility', anatomy: 'Anatomy', props: 'Props', changes: 'Changes' };

/** A component page's views: which tabs it has, and the toc entries of each. */
function tabsOf(page: PageData): { id: TabId; toc: { id: string; title: string }[] }[] {
  const out: { id: TabId; toc: { id: string; title: string }[] }[] = [];
  const add = (id: TabId, t?: { id: string; title: string }) => {
    let tab = out.find((x) => x.id === id);
    if (!tab) { tab = { id, toc: [] }; out.push(tab); }
    if (t) tab.toc.push(t);
  };
  add('usage');
  if (page.playground && page.props[page.playground.component]) add('playground');
  for (const t of page.toc) {
    if (t.id === 'anatomy') add('anatomy', t);
    else if (t.id === 'props') add('props', t);
    else if (t.id === 'changes') { if (page.changes.length) add('changes', t); }
    else add(TAB_OF[t.id] ?? 'usage', t);
  }
  // Props right after Usage: what a developer opens most, in view on a phone without scrolling the bar
  const order: TabId[] = ['usage', 'props', 'playground', 'accessibility', 'anatomy', 'changes'];
  return out.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
}

/** A panel of a component page: hidden until chosen, but found by the browser's find in page.
 * `switched`: the reader chose a tab on this page; only then does a panel come in with a rise (a
 * page that opens, also after Back, shows its panel at once). */
function Panel({ id, active, switched, onReveal, children }: { id: TabId; active: boolean; switched: boolean; onReveal: (id: TabId) => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reveal = () => onReveal(id);
    el.addEventListener('beforematch', reveal);
    el.addEventListener('docs-reveal', reveal);
    return () => { el.removeEventListener('beforematch', reveal); el.removeEventListener('docs-reveal', reveal); };
  }, [id, onReveal]);
  return (
    <div ref={ref} className="docs-panel" id={`panel-${id}`} role="tabpanel" aria-labelledby={`tab-${id}`} data-docs-panel={id} data-switched={switched ? '' : undefined} hidden={active ? undefined : ('until-found' as unknown as boolean)}>
      {children}
    </div>
  );
}

/** The headings the reader is at (the last one above the upper third of the window). */
function useSpy(ids: string[], key: string) {
  const [at, setAt] = useState<string | null>(null);
  useEffect(() => {
    if (!ids.length) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const line = innerHeight * 0.3;
      let cur: string | null = null;
      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el || !el.offsetParent) continue;
        if (el.getBoundingClientRect().top <= line) cur = id; else break;
      }
      // At the end of the page the last heading counts, even if it never reaches the line
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = [...ids].reverse().find((id) => document.getElementById(id)?.offsetParent) ?? cur;
      setAt(cur);
    };
    const on = () => { if (!frame) frame = requestAnimationFrame(measure); };
    // After Back the router restores the scroll position and says so: the section is named in the
    // same frame, not one frame after the page
    const restored = () => { cancelAnimationFrame(frame); flushSync(measure); };
    measure();
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    addEventListener(SCROLL_RESTORED, restored);
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); removeEventListener(SCROLL_RESTORED, restored); cancelAnimationFrame(frame); };
  }, [ids.join(), key]);
  return at;
}

function Toc({ page, toc, at }: { page: PageData; toc: { id: string; title: string }[]; at: string | null }) {
  return (
    <nav className="docs-toc" aria-label="On this page">
      {toc.length >= 2 && (
        <>
          <h2 className="docs-toc__title">On this page</h2>
          <ul>{toc.map((t) => <li key={t.id}><a href={`#${t.id}`} aria-current={at === t.id ? 'location' : undefined}>{t.title}</a></li>)}</ul>
        </>
      )}
      <div className="docs-toc__agents">
        <a href={`${BASE}${page.slug}.md`}><Icon name="file" />View as Markdown</a>
        <a href={`${BASE}llms.txt`}><Icon name="zap" />llms.txt</a>
        <a href="#main" className="docs-toc__top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }}><Icon name="arrowUpRight" />Back to top</a>
      </div>
    </nav>
  );
}

/** Under the header on a phone and tablet: where the reader is, and a list of the page's parts. */
function OnPage({ toc, at }: { toc: { id: string; title: string }[]; at: string | null }) {
  if (toc.length < 3) return null;
  // Before the first heading the bar names nothing yet (the reader has not reached a section)
  const cur = toc.find((t) => t.id === at);
  const jump = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    scrollToHash(id);
    history.replaceState(history.state, '', `#${id}`);
    // The keyboard continues in the section, not back at the top of the article
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  };
  return (
    <div className="docs-onpage">
      <ContextMenu
        label={cur ? `On this page: ${cur.title}` : 'On this page'}
        className="docs-onpage__btn"
        trigger={cur
          ? <><span className="docs-onpage__label">On this page:</span> <span className="docs-onpage__at" data-truncate="">{cur.title}</span><Icon name="chevD" className="docs-onpage__chev" /></>
          : <><span className="docs-onpage__at">On this page</span><Icon name="chevD" className="docs-onpage__chev" /></>}
        groups={[toc.map((t) => ({ label: t.title, icon: t.id === at ? 'check' : 'arrowRight', onSelect: () => jump(t.id) }))]}
      />
    </div>
  );
}

const REPO = 'https://github.com/platform-upstream/app-foundation';
/** A release after the one this site was built from: in MIGRATING.md, not tagged yet. */
const later = (v: string) => { const a = v.slice(1).split('.').map(Number); const b = meta.version.release.slice(1).split('.').map(Number); return a[0]! - b[0]! || a[1]! - b[1]! || a[2]! - b[2]!; };
const release = (v: string) => (later(v) > 0 ? `${v} (next)` : v);
const STATUS_TONE = { stable: 'positive', beta: 'warning', deprecated: 'negative' } as const;
const STATUS_LABEL = { stable: 'Stable', beta: 'Beta', deprecated: 'Deprecated' } as const;

/** Status, release and accessibility of a component page, one line under the summary. */
function StatusLine({ status, changes }: { status: PageStatus; changes: PageData['changes'] }) {
  return (
    <dl className="docs-status">
      <div><dt className="docs-sr">Status</dt><dd><Status tone={STATUS_TONE[status.status]} pill>{STATUS_LABEL[status.status]}{status.replacement ? ` · use ${status.replacement}` : ''}</Status></dd></div>
      <div><dt>Since</dt><dd><Link to="getting-started/changelog/">{release(status.since)}</Link></dd></div>
      {status.changed !== status.since && <div><dt>Changed</dt><dd>{changes.some((r) => r.version === status.changed) ? <a href="#changes">{release(status.changed)}</a> : <Link to="getting-started/changelog/">{release(status.changed)}</Link>}</dd></div>}
      <div><dt>Accessibility</dt><dd><Link to="accessibility/">{status.a11y ? `reviewed ${status.a11y.reviewed}` : 'axe on every build'}</Link></dd></div>
    </dl>
  );
}

/** The page's own Markdown for an agent: copy it, open it, or hand it to a chat assistant. */
function AgentActions({ page }: { page: PageData }) {
  const mdUrl = `${BASE}${page.slug}.md`;
  const absolute = `${meta.siteUrl}/${page.slug}.md`;
  const prompt = `Read ${absolute} and help me use "${page.title}" of this design system in my React app. Follow its rules; the index of all pages is ${meta.siteUrl}/llms.txt.`;
  const copyMarkdown = async () => {
    const res = await fetch(mdUrl);
    await copyText(await res.text(), 'Page as Markdown');
  };
  const open = (url: string) => { window.open(url, '_blank', 'noopener'); };
  return (
    <div className="docs-split" role="group" aria-label="Page for agents">
      <Button size="compact" icon="copy" aria-label="Copy for agents" onClick={() => void copyMarkdown()}><span className="docs-split__label" aria-hidden="true">Copy for agents</span></Button>
      <ContextMenu
        label="More ways to use this page with an agent"
        className="docs-split__more"
        trigger={<Icon name="chevD" />}
        groups={[
          [
            { label: 'View as Markdown', icon: 'file', onSelect: () => { location.href = mdUrl; } },
            { label: 'Copy Markdown link', icon: 'share', onSelect: () => void copyText(absolute, 'Link') },
          ],
          [
            { label: 'Open in Claude', icon: 'arrowUpRight', onSelect: () => open(`https://claude.ai/new?q=${encodeURIComponent(prompt)}`) },
            { label: 'Open in ChatGPT', icon: 'arrowUpRight', onSelect: () => open(`https://chatgpt.com/?hints=search&q=${encodeURIComponent(prompt)}`) },
          ],
          [{ label: 'Set up the MCP server', icon: 'zap', onSelect: () => { location.href = `${BASE}getting-started/agents/#mcp-server`; } }],
        ]}
      />
    </div>
  );
}

/** Edit the page's source on GitHub or open an issue with the page filled in. */
function PageFoot({ page }: { page: PageData }) {
  const issue = `${REPO}/issues/new?title=${encodeURIComponent(`Docs: ${page.title}`)}&body=${encodeURIComponent(`Page: ${meta.siteUrl}/${page.slug}/\nVersion: ${meta.version.describe}\n\nWhat I saw (width 390 or 1440, light or dark, browser):\n\nWhat I expected:\n`)}`;
  return (
    <div className="docs-page-foot">
      <a href={`${REPO}/edit/main/${page.source}`}><Icon name="pencil" />Edit this page</a>
      <a href={issue}><Icon name="alert" />Report a problem</a>
      <Link to="getting-started/contributing/"><Icon name="users" />Contributing</Link>
    </div>
  );
}

/** The page's tables that scroll sideways fade the edge with more (scroll-edges' marks). */
function useTableEdges(root: RefObject<HTMLElement | null>, key: string) {
  useEffect(() => {
    const wraps = [...(root.current?.querySelectorAll<HTMLElement>('.docs-table-wrap') ?? [])];
    const mark = (el: HTMLElement) => {
      const { start, end } = scrollEdges(el.scrollLeft, el.clientWidth, el.scrollWidth);
      el.toggleAttribute('data-more-start', start);
      el.toggleAttribute('data-more-end', end);
    };
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver((entries) => { for (const e of entries) mark(e.target as HTMLElement); });
    const onScroll = (e: Event) => mark(e.currentTarget as HTMLElement);
    for (const el of wraps) { ro?.observe(el); el.addEventListener('scroll', onScroll, { passive: true }); }
    return () => { ro?.disconnect(); for (const el of wraps) el.removeEventListener('scroll', onScroll); };
  }, [root, key]);
}

function Crumbs({ page }: { page: PageData }) {
  const title = SECTION_TITLE[page.section] ?? page.section;
  const hasOverview = sectionSlugs().includes(page.section);
  return (
    <nav className="docs-crumbs" aria-label="Breadcrumb">
      <ol>
        <li><Link to="">Overview</Link></li>
        {page.slug !== page.section && <li>{hasOverview ? <Link to={`${page.section}/`}>{title}</Link> : title}</li>}
        {page.group && <li><Link to={`${page.section}/#${groupId(page.group)}`}>{page.group}</Link></li>}
      </ol>
    </nav>
  );
}

function Pager({ page }: { page: PageData }) {
  const card = (to: { slug: string; title: string }, dir: 'prev' | 'next') => {
    const p = nav.pages.find((x) => x.slug === to.slug);
    return (
      <Link to={`${to.slug}/`} className={`docs-pager__${dir}`}>
        <span className="docs-pager__dir"><Icon name={dir === 'prev' ? 'chevL' : 'chevR'} />{dir === 'prev' ? 'Previous' : 'Next'}</span>
        <span className="docs-pager__title">{to.title}</span>
        {p && <span className="docs-pager__where">{p.group ?? SECTION_TITLE[p.section]}</span>}
      </Link>
    );
  };
  return (
    <nav className="docs-pager" aria-label="Previous and next page">
      {page.prev ? card(page.prev, 'prev') : <span />}
      {page.next ? card(page.next, 'next') : <span />}
    </nav>
  );
}

export function DocPage() {
  const { loaded } = useRouter();
  const page = loaded.page as PageData;
  const pageRef = useRef<HTMLDivElement>(null);
  useTableEdges(pageRef, page.slug);
  const isComponent = page.section === 'components' && page.components.length > 0;
  const tabs = useMemo(() => (isComponent ? tabsOf(page) : []), [page, isComponent]);
  const [tab, setTab] = useState<TabId>('usage');
  const reveal = useCallback((id: TabId) => setTab(id), []);
  const [switched, setSwitched] = useState(false);
  const hero = heroOf(page);
  const chunks = useMemo(() => splitAtH2(page.html), [page.html]);
  // A page of releases (the changelog) shows the last few; the earlier ones wait behind a disclosure
  const earlierAt = isComponent ? -1 : chunks.findIndex((c, i) => c.id != null && RELEASE.test(c.id) && chunks.slice(0, i).filter((x) => x.id != null && RELEASE.test(x.id)).length >= SHOWN_RELEASES);
  const earlierToc = earlierAt < 0 ? -1 : page.toc.findIndex((t) => t.id === chunks[earlierAt]!.id);
  const toc = isComponent ? (tabs.find((t) => t.id === tab)?.toc ?? []) : earlierToc >= 0 ? [...page.toc.slice(0, earlierToc), { id: 'earlier-releases', title: 'Earlier releases' }] : page.toc;
  const at = useSpy(toc.map((t) => t.id), tab);
  const importBlock = page.importHtml && page.importCode ? <Code html={page.importHtml} code={page.importCode} label="Import" /> : null;
  const tabsRef = useRef<HTMLDivElement>(null);
  // The tab strip (inside Tabs) fades at the edge where more tabs are (a phone cuts the row)
  const tabStrip = useMemo(() => ({ get current() { return tabsRef.current?.querySelector<HTMLElement>('.ds-tabs') ?? null; } }), []);
  useScrollEdges(tabStrip as RefObject<HTMLElement | null>);
  // The tab bar marked while it sticks under the header (a hairline under it then, CSS)
  useEffect(() => {
    const bar = tabsRef.current?.parentElement;
    if (!bar) return;
    let frame = 0;
    const mark = () => {
      frame = 0;
      const header = document.querySelector('.docs-header')?.getBoundingClientRect().bottom ?? 0;
      bar.toggleAttribute('data-stuck', scrollY > 0 && bar.getBoundingClientRect().top <= header + 0.5);
    };
    const on = () => { if (!frame) frame = requestAnimationFrame(mark); };
    mark();
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(frame); };
  }, [page.slug]);
  const choose = (id: string) => {
    setTab(id as TabId);
    setSwitched(true);
    if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
    // Back to the tabs when the reader was further down
    const el = tabsRef.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' });
  };
  const changesCount = page.changes.length;

  const prose = (filter: (id: string | null) => boolean, skipHero: boolean) => chunks.filter((c) => filter(c.id)).map((c, i) => <Chunk key={`${c.id ?? 'intro'}-${i}`} page={page} html={c.html} skip={skipHero && hero ? hero : undefined} />);
  const propsBlock = page.components.length > 0 && (
    <section className="docs-props-all">
      <h2 id="props"><a className="docs-anchor" href="#props" aria-hidden="true" tabIndex={-1}>#</a>Props</h2>
      <p className="docs-muted">Generated from the TypeScript source: the {page.components.length === 1 ? 'component' : `${page.components.length} components`} of this page, of {meta.components} in the module.</p>
      {page.components.map((c) => page.props[c] && <PropsTable key={c} comp={page.props[c]} />)}
    </section>
  );
  const changesBlock = changesCount > 0 && (
    <section className="docs-changes">
      <h2 id="changes"><a className="docs-anchor" href="#changes" aria-hidden="true" tabIndex={-1}>#</a>Changes</h2>
      <p className="docs-muted">The last releases that changed {page.components.length > 1 ? 'these components' : page.components[0]}; all of them in the <Link to="getting-started/changelog/">changelog</Link>.</p>
      <ol className="docs-changes__list">
        {page.changes.map((r) => (
          <li key={r.version} className="docs-changes__release">
            <h3>{r.version}</h3>
            <ul>{r.items.map((it, i) => (
              <li key={i}>
                <span dangerouslySetInnerHTML={{ __html: it.html }} />
                {it.children.length > 0 && <ul>{it.children.map((h, j) => <li key={j} dangerouslySetInnerHTML={{ __html: h }} />)}</ul>}
              </li>
            ))}</ul>
          </li>
        ))}
      </ol>
    </section>
  );
  const related = page.related.length > 0 && (
    <section className="docs-related">
      <h2 id="related">Related</h2>
      <ul className="docs-related__list">
        {page.related.map((r) => { const sec = r.slug.split('/')[0]!; return <li key={r.slug}><Link to={`${r.slug}/`}><SectionChip id={sec} /><span className="docs-related__t">{r.title}</span><span className="docs-related__s">{nav.sections.find((x) => x.id === sec)?.title}</span><Icon name="chevR" className="docs-related__go" /></Link></li>; })}
      </ul>
    </section>
  );

  return (
    <div className="docs-page" ref={pageRef} data-kind={isComponent ? 'component' : 'guide'}>
      <article className="docs-article">
        <header className="docs-page-head">
          <Crumbs page={page} />
          <div className="docs-page-head__row">
            <h1 tabIndex={-1}>{page.title}</h1>
            <div className="docs-page-actions"><AgentActions page={page} /></div>
          </div>
          <p className="docs-lead"><Inline text={page.summary} /></p>
          {page.status && <StatusLine status={page.status} changes={page.changes} />}
        </header>
        {isComponent ? (
          <>
            {hero && (
              <div className="docs-hero-demo">
                <h2 id="example" className="docs-sr">Example</h2>
                <Example data={page.exampleData[hero]!} Component={loaded.examples[hero]} compact cap />
              </div>
            )}
            {/* Tabs and "On this page" stick as one bar: no strip of content between them */}
            <div className="docs-stick">
              <div className="docs-tabs" ref={tabsRef}>
                <Tabs label={`${page.title}: views`} idBase="tab" value={tab} onChange={choose} items={tabs.map((t) => ({ id: t.id, label: TAB_LABEL[t.id], count: t.id === 'props' ? page.components.length : t.id === 'changes' ? changesCount : undefined }))} />
              </div>
              <OnPage toc={toc} at={at} />
            </div>
            <Panel id="usage" active={tab === 'usage'} switched={switched} onReveal={reveal}>
              {prose((id) => id === null || (TAB_OF[id] == null && id !== 'anatomy' && id !== 'props' && id !== 'changes'), true)}
              {related}
            </Panel>
            {tabs.some((t) => t.id === 'playground') && (
              <Panel id="playground" active={tab === 'playground'} switched={switched} onReveal={reveal}>
                <Playground data={page.playground!} comp={page.props[page.playground!.component]!} />
              </Panel>
            )}
            {tabs.some((t) => t.id === 'accessibility') && (
              <Panel id="accessibility" active={tab === 'accessibility'} switched={switched} onReveal={reveal}>
                {prose((id) => id != null && TAB_OF[id] === 'accessibility', false)}
                {page.status?.a11y && <p className="docs-muted">Reviewed {page.status.a11y.reviewed}: {page.status.a11y.scope}</p>}
              </Panel>
            )}
            {page.anatomy && (
              <Panel id="anatomy" active={tab === 'anatomy'} switched={switched} onReveal={reveal}>
                <Anatomy data={page.anatomy} Component={loaded.examples[page.anatomy.example]} title={page.title} />
              </Panel>
            )}
            <Panel id="props" active={tab === 'props'} switched={switched} onReveal={reveal}>
              {importBlock}
              {propsBlock}
            </Panel>
            {changesCount > 0 && (
              <Panel id="changes" active={tab === 'changes'} switched={switched} onReveal={reveal}>
                {changesBlock}
              </Panel>
            )}
          </>
        ) : (
          <>
            <OnPage toc={toc} at={at} />
            {(() => {
              // A guide's first example stays at the top; its import (if any) goes under the intro
              const [intro, ...rest] = chunks;
              const fold = rest.length >= FOLD_FROM;
              const part = (c: (typeof chunks)[number], i: number) => (fold && c.id != null
                ? <Fold key={`${page.slug}#${c.id}`} page={page} id={c.id} html={c.html} first={c === rest[0]} />
                : <Chunk key={`${c.id}-${i}`} page={page} html={c.html} />);
              return (
                <>
                  {intro && <Chunk page={page} html={intro.html} />}
                  {importBlock}
                  {(earlierAt < 0 ? rest : chunks.slice(1, earlierAt)).map(part)}
                  {earlierAt >= 0 && (
                    <details className="docs-earlier" id="earlier-releases">
                      <summary><Icon name="chevR" className="docs-earlier__chev" />Earlier releases<span className="docs-earlier__n">{chunks.length - earlierAt}</span></summary>
                      {chunks.slice(earlierAt).map(part)}
                    </details>
                  )}
                </>
              );
            })()}
            {page.anatomy && <Anatomy data={page.anatomy} Component={loaded.examples[page.anatomy.example]} title={page.title} />}
            {propsBlock}
            {changesBlock}
            {related}
          </>
        )}
        <PageFoot page={page} />
        <Pager page={page} />
      </article>
      <Toc page={page} toc={toc} at={at} />
    </div>
  );
}

export function NotFound() {
  return (
    <div className="docs-page">
      <article className="docs-article">
        <header className="docs-page-head">
          <p className="docs-eyebrow">404</p>
          <h1 tabIndex={-1}>Page not found</h1>
          <p className="docs-lead">This address has no page. Search or start from the overview.</p>
          <div className="docs-page-actions"><Link to="" className="ds-btn ds-btn--primary">Overview</Link></div>
        </header>
      </article>
    </div>
  );
}

