// Fits the live previews (`.docs-thumb` in a clipped stage) to their content. A preview is laid
// out at the stage's width less a 16 px inset per side (at least a small phone's width), at a
// scale of at least --fit-min (0.75), so its text stays readable: small content is scaled up and
// centred, content that does not fit is cropped rather than shrunk (it starts at the inset and
// fades out at the stage's edge). Only the preview's own box and transform change, so nothing
// shifts the page; with scripts on, a preview shows once it is fitted (data-fit), so its content
// does not jump from the prerendered size to the fitted one.
import { useEffect, type RefObject } from 'react';

/** The free edge around a preview, in stage pixels. */
const INSET = 16;
/** The bottom fade of a cropped preview (site.css), plus the inset: what ends above it is seen whole. */
const FADE = 44;
/** What an example is about when it is cropped: an error message, a destructive action. */
const KEY = '.ds-field__error, .ds-btn--danger';
/** Drawings fitted by scale: a card's drawing, the terminals of the home tiles. */
const ART = '.docs-card__art, .docs-tile__art > .docs-tile__term';
/** The narrowest layout, a small phone's content width: narrower, components would be squeezed. */
const MIN_LAYOUT = 300;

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
  // Measure unscaled: the transform off, laid out as wide as the stage allows at a scale of s
  thumb.style.transition = 'none';
  thumb.style.transform = 'none';
  const measure = (s: number) => {
    thumb.style.inlineSize = `${Math.max(MIN_LAYOUT, room.w / s)}px`;
    const t = thumb.getBoundingClientRect();
    const e = extent(thumb.firstElementChild ?? thumb, t);
    // A page wider than its box has content that does not wrap (a shelf, a table): cropped
    const page = thumb.firstElementChild?.getBoundingClientRect();
    return { t, l: e.l - t.left, top: e.t - t.top, cw: e.r - e.l, ch: e.b - e.t, cut: e.cut || (!!page && page.width > t.width + 1) };
  };
  let m = measure(min);
  if (!Number.isFinite(m.cw)) { thumb.style.transform = ''; thumb.style.transition = ''; thumb.dataset.fit = ''; return; }
  // As large as fits, never under the floor (what does not fit is cropped). A larger scale lays
  // out narrower, so measure again (text may wrap, a minimum width may grow the content)
  let s = min;
  for (let i = 0; i < 3; i++) {
    const next = Math.max(min, Math.min(max, room.w / m.cw, room.h / m.ch));
    if (Math.abs(next - s) < 0.005) break;
    s = next;
    m = measure(s);
  }
  const wide = m.cut || m.cw * s > room.w + 1;
  let tall = m.ch * s > room.h + 1, top = false;
  const dx = wide ? INSET - m.l * s : W / 2 - (m.l + m.cw / 2) * s;
  let dy = tall ? INSET - m.top * s : H / 2 - (m.top + m.ch / 2) * s;
  if (tall) {
    // The state the example is about (an error, the destructive action) stays in view: the
    // preview moves up until it ends above the bottom fade, or the content's end sits at the inset
    const keys = [...thumb.querySelectorAll(KEY)].map((k) => k.getBoundingClientRect()).filter((k) => k.height > 0);
    const keyEnd = keys.length ? Math.max(...keys.map((k) => k.bottom)) - m.t.top : 0;
    if (keyEnd && dy + keyEnd * s > H - FADE) {
      const end = H - INSET - (m.top + m.ch) * s;
      dy = Math.max(end, H - FADE - keyEnd * s);
      top = true;
      if (dy <= end + 1) tall = false;
    }
  }
  // Placed from the stage's top-left corner (the CSS centring is undone by origin 0 0)
  thumb.dataset.fit = [tall ? 'tall' : '', wide ? 'wide' : '', top ? 'top' : ''].join(' ').trim();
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
    const run = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { for (const t of el.querySelectorAll<HTMLElement>('.docs-thumb')) fit(t); for (const a of el.querySelectorAll<HTMLElement>(ART)) fitArt(a); }); };
    const onResize = () => { if (innerWidth !== width) { width = innerWidth; run(); } };
    void document.fonts?.ready.then(run);
    run();
    addEventListener('resize', onResize);
    // A picture that arrives late changes its preview's size
    el.addEventListener('load', run, true);
    // A brand brings its own fonts and radii: fit again once they are in
    const mo = new MutationObserver(() => { run(); void document.fonts?.ready.then(run); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-brand'] });
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', onResize); el.removeEventListener('load', run, true); mo.disconnect(); };
  }, [root, key]);
}
