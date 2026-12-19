// Fits the live previews (`.docs-thumb` in a clipped stage) to their content: small content is
// scaled up and centred, tall content scaled down, and what still does not fit starts at the top
// (the stage fades it out at the bottom). Only transforms change, so nothing shifts the layout.
import { useEffect, type RefObject } from 'react';

const PAD = 0.86;

function fit(thumb: HTMLElement) {
  const stage = thumb.parentElement;
  if (!stage || stage.dataset.kind === 'screen') return;
  const W = stage.clientWidth, H = stage.clientHeight;
  if (!W || !H) return;
  const base = Number.parseFloat(getComputedStyle(thumb).getPropertyValue('--s')) || 0.8;
  const max = Number.parseFloat(getComputedStyle(stage).getPropertyValue('--fit-max')) || 1;
  // Measure unscaled: the transform off, the content's own box (the union of its blocks)
  thumb.style.transition = 'none';
  thumb.style.transform = 'none';
  const t = thumb.getBoundingClientRect();
  let l = Infinity, r = -Infinity, top = Infinity, b = -Infinity;
  const page = thumb.firstElementChild ?? thumb;
  for (const el of page.querySelectorAll<HTMLElement>(':scope > *, :scope > * > *')) {
    const x = el.getBoundingClientRect();
    if (x.width < 1 || x.height < 1) continue;
    const pos = getComputedStyle(el).position;
    if (pos === 'fixed' || pos === 'absolute') continue;
    // Off-screen helpers (a visually hidden native input) are not content
    if (x.right <= t.left || x.left >= t.right || x.bottom <= t.top) continue;
    l = Math.min(l, x.left); r = Math.max(r, x.right); top = Math.min(top, x.top); b = Math.max(b, x.bottom);
  }
  if (!Number.isFinite(l)) { thumb.style.transform = ''; thumb.style.transition = ''; return; }
  const cw = r - l, ch = b - top;
  const s = Math.max(0.42, Math.min(max, (W * PAD) / cw, (H * PAD) / ch, base * 1.5));
  const dx = W / 2 - (l - t.left + cw / 2) * s;
  const tall = ch * s > H * 0.95;
  const dy = tall ? H * 0.06 - (top - t.top) * s : H / 2 - (top - t.top + ch / 2) * s;
  // Placed from the stage's top-left corner (the CSS centring is undone by inset 0 / origin 0 0)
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
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', onResize); };
  }, [root, key]);
}
