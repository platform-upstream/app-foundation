// A change of the whole look (brand, theme) as a circle that grows from the control the reader
// touched (a View Transition of the root); without View Transitions or with reduced motion the
// change just happens. `after` runs right after the change, before the new look is captured (a
// scroll correction lands in the same frame). While the circle grows the page under it stands still:
// no colour transitions (data-recolor, the module's rule), loops paused (data-vt), previews out of
// sight fitted afterwards (thumbfit.ts listens for LOOK_DONE). The new picture is live, so whatever
// moves in it is painted again in every frame.
import { flushSync } from 'react-dom';

/** On window once the change of look has finished. */
export const LOOK_DONE = 'docs-look-done';
let changes = 0;

/** Safari and every browser on an iPhone. */
export const webkit = () => /AppleWebKit/.test(navigator.userAgent) && !/Chrome\/|Chromium\//.test(navigator.userAgent);

type VT = (cb: () => void) => { finished: Promise<void>; ready: Promise<void> };

function done(run: number) {
  if (run !== changes) return; // a newer change is on its way
  const root = document.documentElement;
  delete root.dataset.vt;
  root.removeAttribute('data-vt-fade');
  delete root.dataset.recolor;
  dispatchEvent(new Event(LOOK_DONE));
}

export function revealChange(from: { clientX: number; clientY: number } | null, change: () => void, after?: () => void) {
  const run = ++changes;
  const root = document.documentElement;
  const vt = (document as Document & { startViewTransition?: VT }).startViewTransition;
  if (!vt || !from || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root.dataset.recolor = '';
    change();
    after?.();
    requestAnimationFrame(() => requestAnimationFrame(() => done(run)));
    return;
  }
  const r = Math.hypot(Math.max(from.clientX, innerWidth - from.clientX), Math.max(from.clientY, innerHeight - from.clientY));
  root.style.setProperty('--reveal-x', `${from.clientX}px`);
  root.style.setProperty('--reveal-y', `${from.clientY}px`);
  root.style.setProperty('--reveal-r', `${Math.ceil(r)}px`);
  root.dataset.vt = 'reveal';
  root.toggleAttribute('data-vt-fade', webkit()); // no circle there: site.css
  const t = vt.call(document, () => { root.dataset.recolor = ''; flushSync(change); after?.(); });
  void t.finished.finally(() => done(run));
}

/** The point of a click, or the middle of the element for a key press. */
export function pointOf(e: { clientX?: number; clientY?: number; currentTarget: EventTarget | null }) {
  if (e.clientX || e.clientY) return { clientX: e.clientX ?? 0, clientY: e.clientY ?? 0 };
  const r = (e.currentTarget as HTMLElement | null)?.getBoundingClientRect();
  return r ? { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 } : null;
}
