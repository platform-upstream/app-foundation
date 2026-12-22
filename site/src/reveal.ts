// A change of the whole look (brand, theme) as a circle that grows from the control the reader
// touched (a View Transition of the root); without View Transitions or with reduced motion the
// change just happens. `after` runs right after the change, before the new look is captured (a
// scroll correction lands in the same frame). While the circle grows the page under it stands still:
// no colour transitions (data-recolor, the module's rule), loops paused (data-vt), previews out of
// sight fitted afterwards (thumbfit.ts listens for LOOK_DONE). The new picture is live, so whatever
// moves in it is painted again in every frame.
//
// Two ways to draw the same circle. Chromium and Firefox clip the new picture (site.css, docs-reveal).
// WebKit would paint the whole page again for every step of a clip-path, so there the picture sits in a
// round box that only scales up, and scales back down inside it by the same amount: two transforms,
// which the graphics chip moves alone (data-vt-disc). For that the old and the new page have names of
// their own, look-old and look-new.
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
  delete root.dataset.vtDisc;
  clearDisc();
  document.querySelector('[data-vt-key]')?.removeAttribute('data-vt-key');
  delete root.dataset.recolor;
  dispatchEvent(new Event(LOOK_DONE));
}

const MS = 620;

/** The easing --ds-ease-spatial (a spring as linear(), or a curve) at n + 1 even steps. */
function eased(n: number): number[] {
  const easing = getComputedStyle(document.documentElement).getPropertyValue('--ds-ease-spatial').trim();
  try {
    const effect = new KeyframeEffect(null, null, { duration: n, easing, fill: 'both' });
    const clock = new Animation(effect);
    return Array.from({ length: n + 1 }, (_, i) => { clock.currentTime = i; return effect.getComputedTiming().progress ?? i / n; });
  } catch {
    return Array.from({ length: n + 1 }, (_, i) => 1 - (1 - i / n) ** 3);
  }
}

// They hold their last step until the transition is gone; left alone they would show the next change at full size
let disc: Animation[] = [];
const clearDisc = () => { for (const a of disc.splice(0)) a.cancel(); };

/** The round box grows, the picture in it stays where it is. */
function growDisc() {
  // Dense steps: between two of them a scale and its inverse do not cancel out exactly
  const steps = eased(124).map((p) => Math.max(p, 0.004));
  const grow = (pseudoElement: string, scale: (s: number) => number) =>
    document.documentElement.animate(steps.map((s) => ({ transform: `scale(${scale(s)})` })), { duration: MS, fill: 'both', pseudoElement });
  clearDisc();
  disc = [grow('::view-transition-image-pair(look-new)', (s) => s), grow('::view-transition-new(look-new)', (s) => 1 / s)];
}

/** `key`: the control that changes with the look (the sun that turns into a moon): it stays on top of
 *  the circle in a picture of its own and plays its own movement. */
export function revealChange(from: { clientX: number; clientY: number } | null, change: () => void, after?: () => void, key?: Element | null) {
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
  const asDisc = webkit();
  if (asDisc) root.dataset.vtDisc = 'old';
  key?.setAttribute('data-vt-key', '');
  const t = vt.call(document, () => { root.dataset.recolor = ''; if (asDisc) { clearDisc(); root.dataset.vtDisc = 'new'; } flushSync(change); after?.(); });
  if (asDisc) void t.ready.then(growDisc, () => undefined);
  void t.finished.finally(() => done(run));
}

/** The point of a click, or the middle of the element for a key press. */
export function pointOf(e: { clientX?: number; clientY?: number; currentTarget: EventTarget | null }) {
  if (e.clientX || e.clientY) return { clientX: e.clientX ?? 0, clientY: e.clientY ?? 0 };
  const r = (e.currentTarget as HTMLElement | null)?.getBoundingClientRect();
  return r ? { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 } : null;
}
