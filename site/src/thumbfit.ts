// Fits the live previews (`.docs-thumb` in a clipped stage) to their content. A preview is laid
// out at the stage's width less a 16 px inset per side (at least a small phone's width), at a
// scale of at least --fit-min (0.75), so its text stays readable: small content is scaled up and
// centred. A preview is never cut at its top or its sides: content wider than the stage is scaled
// down to its width (only a row that scrolls sideways, a shelf or a tab strip, is cropped at the
// right on purpose); content taller than the stage starts at the top inset and fades out at the
// bottom, scaled down further if that keeps the state it is about (an error, the destructive
// action, an empty state's button, a form's or a sheet's main action) above the fade, or, when
// that key ends the preview (an app shell's tab bar, a form's Save), the whole preview into the stage. Only the preview's own box and transform
// change, so nothing shifts the page; with scripts on, a preview shows once it is fitted
// (data-fit), so its content does not jump from the prerendered size to the fitted one.
import { useEffect, type RefObject } from 'react';
import { LOOK_DONE } from './reveal';

/** The free edge around a preview, in stage pixels. */
const INSET = 16;
/** The bottom fade of a cropped preview (site.css), plus the inset: what ends above it is seen whole. */
const FADE = 44;
/** What an example is about when it is cropped: an error message, a destructive action, an empty state's way out, a screen's tab bar. */
const KEY = '.ds-field__error, .ds-btn--danger, .ds-empty > .ds-btn, .ds-tabbar';
/**
 * The main action that ends a form or a sheet (Save, Create): kept in view with the key where the
 * stage has room for both, else the key alone is (the errors of a long form before its button).
 */
const ACTION = '.ds-buttonrow > .ds-btn--primary, .ds-sheet__foot .ds-btn--primary';
/** Drawings fitted by scale: a card's drawing, the terminals of the home tiles. */
const ART = '.docs-card__art, .docs-tile__art > .docs-tile__term';
/** The narrowest layout, a small phone's content width: narrower, components would be squeezed. */
const MIN_LAYOUT = 300;
/** A top bar (back link, centred title, action) needs a phone's full width, or its parts touch. */
const MIN_LAYOUT_BAR = 360;
/** Room a preview is laid out with beyond its scaled width, in layout pixels (see measure). */
const SLACK = 8;
/**
 * A fitted scale leaves this much of the room free, so the same content in another brand's faces
 * (a few per cent wider or taller) still fits at it and keeps its size on a brand switch.
 */
const HEAD = 0.96;
/** The smallest scale for content that is wider than the stage (it is shown whole, not cut). */
const WIDE_MIN = 0.55;
/** The smallest scale that brings a tall preview's key state above the fade, its top intact. */
const KEY_MIN = 0.55;
/** The smallest scale of a preview shown whole because its key ends it (a phone screen with its tab bar). */
const WHOLE_MIN = 0.5;

/**
 * Whether the element draws a box of its own (a card, a field, a button), or clips a picture laid
 * over it (a stage, a map), so it counts whole.
 */
function ownBox(el: Element): boolean {
  const c = getComputedStyle(el);
  if (c.overflowX !== 'visible' && [...el.children].some((k) => getComputedStyle(k).position === 'absolute')) return true;
  return (c.backgroundColor !== 'rgba(0, 0, 0, 0)' && c.backgroundColor !== 'transparent') || c.borderTopWidth !== '0px' || c.borderBottomWidth !== '0px' || c.boxShadow !== 'none';
}

/**
 * The content's real extent: blocks that span the whole page without a box of their own (a row,
 * a stack, a paragraph) are measured by what is in them, so a single button is not as wide as the
 * page. Positioned helpers and anything outside the preview (a hidden native input) do not count;
 * what a clipping box hides does not count either. `cut` tells that a row inside scrolls or clips
 * sideways (a shelf, a wide table): the preview is cropped there on purpose.
 */
function extent(page: Element, t: DOMRect) {
  const box = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity, cut: false };
  const wide = page.getBoundingClientRect().width * 0.97;
  const add = (x: DOMRect, clip: DOMRect | null) => {
    const l = clip ? Math.max(x.left, clip.left) : x.left, r = clip ? Math.min(x.right, clip.right) : x.right;
    const top = clip ? Math.max(x.top, clip.top) : x.top, bottom = clip ? Math.min(x.bottom, clip.bottom) : x.bottom;
    if (r - l < 1 || bottom - top < 1) return;
    if (r <= t.left || l >= t.right || bottom <= t.top) return;
    box.l = Math.min(box.l, l); box.r = Math.max(box.r, r); box.t = Math.min(box.t, top); box.b = Math.max(box.b, bottom);
  };
  const walk = (el: Element, depth: number, clip: DOMRect | null) => {
    for (const c of el.children) {
      const cs = getComputedStyle(c);
      // A box that only groups (display: contents) has no rectangle of its own
      if (cs.display === 'contents') { walk(c, depth, clip); continue; }
      const x = c.getBoundingClientRect();
      if (x.width < 1 || x.height < 1) continue;
      if (cs.position === 'fixed' || cs.position === 'absolute') continue;
      const clips = cs.overflowX !== 'visible';
      // A block that bleeds past both edges (a month head reaching to the page's edges) counts as
      // wide as the page
      if (x.left < t.left - 1 && x.right > t.right + 1) { add(new DOMRect(t.left, x.top, t.width, x.height), clip); continue; }
      // A row that scrolls, or runs past the preview's edge, is cropped there
      if ((clips && c.scrollWidth > c.clientWidth + 1) || x.right > t.right + 1) box.cut = true;
      if (x.width < wide || depth > 5 || ownBox(c)) { add(x, clip); continue; }
      if (c.children.length) { walk(c, depth + 1, clips ? x : clip); continue; }
      const r = document.createRange();
      r.selectNodeContents(c);
      add(r.getBoundingClientRect(), clip);
    }
  };
  walk(page, 0, null);
  return box;
}

function fit(thumb: HTMLElement) {
  const stage = thumb.parentElement;
  if (!stage) return;
  const W = stage.clientWidth, H = stage.clientHeight;
  if (!W || !H) return;
  const css = getComputedStyle(stage);
  const max = Number.parseFloat(css.getPropertyValue('--fit-max')) || 1;
  const min = Math.min(max, Number.parseFloat(css.getPropertyValue('--fit-min')) || 0.75);
  const room = { w: W - 2 * INSET, h: H - 2 * INSET };
  const minLayout = thumb.querySelector('.ds-topbar') ? MIN_LAYOUT_BAR : MIN_LAYOUT;
  // Measure unscaled: the transform off, laid out as wide as the stage allows at a scale of s
  thumb.style.transition = 'none';
  thumb.style.transform = 'none';
  // Laid out a little wider than the scale leaves room for (SLACK): content that fits exactly is
  // never laid out on the edge, where a fraction of a pixel decides whether a row wraps
  const measure = (s: number) => {
    thumb.style.inlineSize = `${Math.max(minLayout, room.w / s + SLACK)}px`;
    const t = thumb.getBoundingClientRect();
    const e = extent(thumb.firstElementChild ?? thumb, t);
    // A page wider than its box has content that does not wrap (a shelf, a table): cropped
    const page = thumb.firstElementChild?.getBoundingClientRect();
    return { t, l: e.l - t.left, top: e.t - t.top, cw: e.r - e.l, ch: e.b - e.t, cut: e.cut || (!!page && page.width > t.width + 1) };
  };
  // Content that fills the layout reaches SLACK into the inset: still whole
  const over = (x: { cw: number }, s: number) => x.cw * s > room.w + SLACK * s + 1;
  let m = measure(min);
  if (!Number.isFinite(m.cw)) { thumb.style.transform = ''; thumb.style.transition = ''; thumb.dataset.fit = ''; return; }
  // As large as fits, never under the floor (what does not fit is cropped). A larger scale lays
  // out narrower, so text may wrap and the content grow: measured again at each scale, which only
  // ever steps down from the widest layout's fit. The result is one function of the content (no
  // loop that settles in one of two layouts by chance), the same for a preview and its copy
  let s = Math.max(min, Math.min(max, HEAD * room.w / m.cw, HEAD * room.h / m.ch));
  let at = min;
  for (let i = 0; i < 8 && s > min + 0.005; i++) {
    m = measure(s); at = s;
    if (!over(m, s) && m.ch * s <= room.h + 1) break;
    s = Math.max(min, Math.min(HEAD * room.w / m.cw, HEAD * room.h / m.ch, s - 0.02));
  }
  // A re-fit at the same stage size (a brand switch, a late font) keeps the scale it had while the
  // content still fits whole at it in the same shape (no row wrapped or unwrapped): a preview does
  // not change its size with the brand
  const key = `${W}x${H}`;
  const same = thumb.dataset.fitStage === key, was = thumb.dataset.fit ?? '';
  const prev = Number(thumb.dataset.fitScale), prevH = Number(thumb.dataset.fitH);
  // Taller than the room: cropped at the bottom. Content that was whole before the re-fit stays
  // centred while it still fits in the stage itself (into the inset), so a face a little taller
  // does not move it to the top
  const isTall = () => m.ch * s > (same && s === prev && !was.includes('tall') ? H - 2 : room.h + 1);
  if (same && prev && prev !== s && prev >= min && prev <= max) {
    const p = measure(prev);
    if (!p.cut && !over(p, prev) && p.ch * prev <= room.h + 1 && Math.abs(p.ch - prevH) < 4) { s = prev; m = p; at = prev; }
  }
  if (at !== s) m = measure(s);
  // Wider than the stage (and not a row that scrolls): scaled down to the stage's width, under the
  // floor if need be. A smaller scale lays out wider, so the content may wrap less: measure again
  for (let i = 0; i < 3 && !m.cut && over(m, s) && s > WIDE_MIN + 0.005; i++) {
    s = Math.max(WIDE_MIN, Math.min(s, room.w / m.cw));
    m = measure(s);
  }
  // Taller than the stage: the state the example is about (an error, the destructive action, the
  // form's Save) is brought above the bottom fade by a smaller scale, never by moving the top out of view
  const keyEnd = (sel: string) => {
    const keys = [...thumb.querySelectorAll(sel)].map((k) => k.getBoundingClientRect()).filter((k) => k.height > 0);
    return keys.length ? Math.max(...keys.map((k) => k.bottom)) - m.t.top - m.top : 0;
  };
  const lift = (sel: string) => {
    for (let i = 0; i < 3 && isTall(); i++) {
      const end = keyEnd(sel);
      if (!end || INSET + end * s <= H - FADE) break;
      // A key that ends the content (an empty state's button, a screen's tab bar, a form's Save):
      // the whole preview is fitted to the stage (no fade), which keeps it larger than lifting the
      // key above the fade
      const last = end >= m.ch - 4;
      let next = last ? Math.max(WHOLE_MIN, HEAD * room.h / end) : Math.max(KEY_MIN, (H - FADE - INSET) / end);
      // A re-fit keeps the scale it had when that is within a hair of it (the key a pixel into the
      // fade); a whole preview keeps it on a brand switch even when the new face makes it a little
      // taller (its foot then fades): a preview does not change its size with the brand
      if (same && was.includes('tall') && Math.abs(prev - next) <= 0.01) next = prev;
      if (same && last && !was.includes('tall') && prev > 0 && prev < s - 0.005) next = prev;
      if (next >= s - 0.005) break;
      s = next;
      m = measure(s);
    }
  };
  const before = s;
  lift(`${KEY}, ${ACTION}`);
  // The action out of reach even at the smallest scale (a long form on a low stage): the key alone
  if (s !== before && isTall() && thumb.querySelector(ACTION)) {
    const end = keyEnd(`${KEY}, ${ACTION}`);
    if (end && INSET + end * s > H - FADE + 4) { s = before; m = measure(s); lift(KEY); }
  }
  const wide = m.cut || over(m, s);
  const tall = isTall();
  let dx = wide ? INSET - m.l * s : W / 2 - (m.l + m.cw / 2) * s;
  // A re-fit at the same stage and scale (a brand switch, a late font) keeps the content's left edge
  // where it was while the content still ends inside the stage: a face a little wider grows it to
  // the right instead of moving it sideways by half the difference
  const prevDx = Number(thumb.dataset.fitDx);
  if (same && !wide && !was.includes('wide') && s === prev && Number.isFinite(prevDx) && thumb.dataset.fitDx) {
    const l = prevDx + m.l * s, r = l + m.cw * s;
    if (l >= INSET / 2 && r <= W - INSET / 2) dx = prevDx;
  }
  const dy = tall ? INSET - m.top * s : H / 2 - (m.top + m.ch / 2) * s;
  // Placed from the stage's top-left corner (the CSS centring is undone by origin 0 0)
  thumb.dataset.fit = [tall ? 'tall' : '', wide ? 'wide' : ''].join(' ').trim();
  thumb.dataset.fitScale = String(s);
  thumb.dataset.fitStage = key;
  thumb.dataset.fitH = String(m.ch);
  thumb.dataset.fitDx = String(dx);
  void thumb.offsetWidth;
  thumb.style.transition = '';
  thumb.style.transformOrigin = '0 0';
  thumb.style.transform = `translate(${dx - thumb.offsetLeft}px, ${dy - thumb.offsetTop}px) scale(${s})`;
}

/**
 * Scales a drawing (`.docs-card__art`, a tile's terminal) down to its stage less the inset, so a
 * row of shapes or a long command is never cut at a narrow card's edge; its layout box keeps its
 * size (the `scale` property), so nothing moves around it.
 */
function fitArt(art: HTMLElement) {
  const stage = art.parentElement;
  if (!stage) return;
  art.style.scale = '';
  // Measured as wide as the stage lets it be: the union of everything drawn in it
  art.style.maxInlineSize = 'none';
  let l = Infinity, r = -Infinity;
  for (const e of [art, ...art.querySelectorAll('*')]) {
    const x = e.getBoundingClientRect();
    if (x.width > 0) { l = Math.min(l, x.left); r = Math.max(r, x.right); }
  }
  const room = stage.clientWidth - 2 * INSET;
  if (room > 0 && r - l > room + 0.5) art.style.scale = String(Math.max(0.5, room / (r - l)));
  else art.style.maxInlineSize = '';
}

/** Fits every preview under the element once it is laid out, and again when the width changes. */
export function useThumbFit(root: RefObject<HTMLElement | null>, key?: unknown) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let raf = 0, width = innerWidth;
    const run = () => { if (document.documentElement.dataset.vt === 'reveal') return; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { for (const t of el.querySelectorAll<HTMLElement>('.docs-thumb')) fit(t); for (const a of el.querySelectorAll<HTMLElement>(ART)) fitArt(a); }); };
    const onResize = () => { if (innerWidth !== width) { width = innerWidth; run(); } };
    void document.fonts?.ready.then(run);
    run();
    addEventListener('resize', onResize);
    // A picture that arrives late changes its preview's size
    el.addEventListener('load', run, true);
    // A brand brings its own fonts and radii: fit again once they are in
    // While the circle of the change grows (reveal.ts) only what is in sight is fitted, at once, so
    // the new picture has it right; the rest waits until the circle is through
    const changing = () => document.documentElement.dataset.vt === 'reveal';
    const mo = new MutationObserver(() => {
      if (!changing()) { run(); void document.fonts?.ready.then(run); return; }
      const seen = [...el.querySelectorAll<HTMLElement>('.docs-thumb')].filter((t) => { const r = (t.parentElement ?? t).getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; });
      for (const t of seen) fit(t);
    });
    addEventListener(LOOK_DONE, run);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-brand'] });
    // A face that arrives after the fit (one the brand's previews use first) changes their size
    document.fonts?.addEventListener('loadingdone', run);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', onResize); el.removeEventListener('load', run, true); mo.disconnect(); removeEventListener(LOOK_DONE, run); document.fonts?.removeEventListener('loadingdone', run); };
  }, [root, key]);
}
