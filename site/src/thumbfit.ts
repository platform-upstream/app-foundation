// Fits the live previews (`.docs-thumb` in a clipped stage) to their content: small content is
// scaled up and centred, tall content scaled down, and what still does not fit starts at the top
// (the stage fades it out at the bottom). Only transforms change, so nothing shifts the layout.
import { useEffect, type RefObject } from 'react';

const PAD = 0.86;

/** Whether the element draws a box of its own (a card, a field, a button), so it counts whole. */
function ownBox(el: Element): boolean {
  const c = getComputedStyle(el);
  return (c.backgroundColor !== 'rgba(0, 0, 0, 0)' && c.backgroundColor !== 'transparent') || c.borderTopWidth !== '0px' || c.borderBottomWidth !== '0px' || c.boxShadow !== 'none';
}

/**
 * The content's real extent: blocks that span the whole page without a box of their own (a row,
 * a stack, a paragraph) are measured by what is in them, so a single button is not as wide as the
 * page. Positioned helpers and anything outside the preview (a hidden native input) do not count.
 */
function extent(page: Element, t: DOMRect) {
  const box = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity };
  const wide = page.getBoundingClientRect().width * 0.97;
  const add = (x: DOMRect) => {
    if (x.width < 1 || x.height < 1) return;
    if (x.right <= t.left || x.left >= t.right || x.bottom <= t.top) return;
    box.l = Math.min(box.l, x.left); box.r = Math.max(box.r, x.right); box.t = Math.min(box.t, x.top); box.b = Math.max(box.b, x.bottom);
  };
  const walk = (el: Element, depth: number) => {
    for (const c of el.children) {
      const x = c.getBoundingClientRect();
      if (x.width < 1 || x.height < 1) continue;
      const pos = getComputedStyle(c).position;
      if (pos === 'fixed' || pos === 'absolute') continue;
      if (x.width < wide || depth > 5 || ownBox(c)) { add(x); continue; }
      if (c.children.length) { walk(c, depth + 1); continue; }
      const r = document.createRange();
      r.selectNodeContents(c);
      add(r.getBoundingClientRect());
    }
  };
  walk(page, 0);
  return box;
}

function fit(thumb: HTMLElement) {
  const stage = thumb.parentElement;
  if (!stage) return;
  const W = stage.clientWidth, H = stage.clientHeight;
  if (!W || !H) return;
  const max = Number.parseFloat(getComputedStyle(stage).getPropertyValue('--fit-max')) || 1;
  // Measure unscaled: the transform off
  thumb.style.transition = 'none';
  thumb.style.transform = 'none';
  const t = thumb.getBoundingClientRect();
  const { l, r, t: top, b } = extent(thumb.firstElementChild ?? thumb, t);
  if (!Number.isFinite(l)) { thumb.style.transform = ''; thumb.style.transition = ''; return; }
  const cw = r - l, ch = b - top;
  // Narrow phone cards may go a little smaller, so a field is seen whole
  const s = Math.max(W < 200 ? 0.44 : 0.5, Math.min(max, (W * PAD) / cw, (H * PAD) / ch));
  // Too wide even at the smallest scale: start at the left edge, like a row that scrolls
  const dx = cw * s > W * 0.96 ? W * 0.06 - (l - t.left) * s : W / 2 - (l - t.left + cw / 2) * s;
  const tall = ch * s > H * 0.95;
  const dy = tall ? H * 0.07 - (top - t.top) * s : H / 2 - (top - t.top + ch / 2) * s;
  // Placed from the stage's top-left corner (the CSS centring is undone by origin 0 0)
  thumb.dataset.fit = tall ? 'tall' : '';
  void thumb.offsetWidth;
  thumb.style.transition = '';
  thumb.style.transformOrigin = '0 0';
  thumb.style.transform = `translate(${dx - thumb.offsetLeft}px, ${dy - thumb.offsetTop}px) scale(${s})`;
}

/** Fits every preview under the element once it is laid out, and again when the width changes. */
export function useThumbFit(root: RefObject<HTMLElement | null>, key?: unknown) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let raf = 0, width = innerWidth;
    const run = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { for (const t of el.querySelectorAll<HTMLElement>('.docs-thumb')) fit(t); }); };
    const onResize = () => { if (innerWidth !== width) { width = innerWidth; run(); } };
    void document.fonts?.ready.then(run);
    run();
    addEventListener('resize', onResize);
    // A brand brings its own fonts and radii: fit again once they are in
    const mo = new MutationObserver(() => { run(); void document.fonts?.ready.then(run); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-brand'] });
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', onResize); mo.disconnect(); };
  }, [root, key]);
}
