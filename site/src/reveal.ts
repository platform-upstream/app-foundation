// A change of the whole look (brand, theme) as a circle that grows from the control the reader
// touched (a View Transition of the root); without View Transitions or with reduced motion the
// change just happens. `after` runs right after the change, before the new look is captured (a
// scroll correction lands in the same frame).
import { flushSync } from 'react-dom';

type VT = (cb: () => void) => { finished: Promise<void>; ready: Promise<void> };

export function revealChange(from: { clientX: number; clientY: number } | null, change: () => void, after?: () => void) {
  const vt = (document as Document & { startViewTransition?: VT }).startViewTransition;
  if (!vt || !from || matchMedia('(prefers-reduced-motion: reduce)').matches) { change(); after?.(); return; }
  const root = document.documentElement;
  const r = Math.hypot(Math.max(from.clientX, innerWidth - from.clientX), Math.max(from.clientY, innerHeight - from.clientY));
  root.style.setProperty('--reveal-x', `${from.clientX}px`);
  root.style.setProperty('--reveal-y', `${from.clientY}px`);
  root.style.setProperty('--reveal-r', `${Math.ceil(r)}px`);
  root.dataset.vt = 'reveal';
  const t = vt.call(document, () => { flushSync(change); after?.(); });
  void t.finished.finally(() => { delete root.dataset.vt; });
}

/** The point of a click, or the middle of the element for a key press. */
export function pointOf(e: { clientX?: number; clientY?: number; currentTarget: EventTarget | null }) {
  if (e.clientX || e.clientY) return { clientX: e.clientX ?? 0, clientY: e.clientY ?? 0 };
  const r = (e.currentTarget as HTMLElement | null)?.getBoundingClientRect();
  return r ? { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 } : null;
}
