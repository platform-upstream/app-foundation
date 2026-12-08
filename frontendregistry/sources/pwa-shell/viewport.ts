// Shared PWA shell mechanics (app-foundation registry module `pwa-shell`). Registry-owned: do not
// edit in an application.
import { useEffect, useState } from 'react';

/** A soft keyboard takes at least this much height (iPhone ~290px, a hardware keyboard's
 *  suggestion bar ~55px); Safari's toolbars change the visible height by less than this. */
export const KEYBOARD_MIN_HEIGHT = 150;

const NO_KEYBOARD_INPUTS = new Set([
  'button', 'checkbox', 'color', 'date', 'datetime-local', 'file', 'hidden', 'image', 'month',
  'radio', 'range', 'reset', 'submit', 'time', 'week',
]);

/** Whether focusing el brings up the soft keyboard: a writable text field or contenteditable. */
export function takesTyping(el: Element | null): boolean {
  if (!el || !(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  if (el.getAttribute('inputmode') === 'none') return false;
  if (el instanceof HTMLTextAreaElement) return !el.readOnly && !el.disabled;
  if (el instanceof HTMLInputElement) return !NO_KEYBOARD_INPUTS.has(el.type) && !el.readOnly && !el.disabled;
  return false;
}

export interface KeyboardSignals {
  /** A field that takes typing has focus. */
  typing: boolean;
  /** visualViewport.height × scale now (a pinch zoom shrinks the height, not the screen). */
  height: number;
  /** The tallest such height seen at this width, i.e. the visible height without a keyboard. */
  baseline: number;
  /** No visualViewport (old browsers): only focus and the pointer can decide. */
  noViewport?: boolean;
  coarse?: boolean;
}

/**
 * Whether the soft keyboard is up. Focus alone is not enough: iOS keeps a field focused after the
 * keyboard is gone (scrolling, a tap on plain content, resuming the app) and focus() without a
 * gesture opens no keyboard, so the nav vanished with no keyboard in sight. The visible height must
 * also have shrunk against the height without a keyboard. Compared with that remembered baseline,
 * not with innerHeight, because iOS standalone shrinks innerHeight and the visual viewport together.
 */
export function keyboardIsOpen({ typing, height, baseline, noViewport, coarse }: KeyboardSignals): boolean {
  if (!typing) return false;
  if (noViewport) return !!coarse;
  return baseline - height >= KEYBOARD_MIN_HEIGHT;
}

/**
 * Whether the document has to be scrolled back to the top. The shell is one screen high and <main>
 * scrolls inside it, so the document itself never scrolls. iOS standalone still leaves it scrolled
 * at times: after the keyboard closes it keeps the offset it scrolled to keep the field visible,
 * and a drag that starts on the top bar can move it when the shell is a little taller than the web
 * view. The top bar is then gone and a gap opens under the nav (seen in Finance, iOS 27,
 * 2026-12-05). While the keyboard is up the offset belongs to iOS and stays.
 */
export function documentNeedsReset({ open, scrollY }: { open: boolean; scrollY: number }): boolean {
  return !open && Math.abs(scrollY) >= 1;
}

/**
 * Mirrors window.visualViewport into CSS custom properties so the shell can follow the soft
 * keyboard. Safari has neither the viewport key `interactive-widget` nor the VirtualKeyboard API,
 * so the shell shrinks to the visible viewport instead; Chrome on Android, without the key, also
 * keeps its layout viewport and shrinks the visual one (resizes-visual), so both take this path.
 *
 * Scrolls a document iOS left scrolled back to the top (documentNeedsReset).
 * On <html>: --app-height, --vv-offset-top, --vv-bottom (px), and the `keyboard-open` class while
 * the soft keyboard is up (see keyboardIsOpen). Returns whether the keyboard is open.
 */
export function useVisualViewport(): boolean {
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const root = document.documentElement;
    const viewport = window.visualViewport;
    let frame = 0;
    // Visible height without a keyboard, per layout width (a rotation starts a new one).
    let baselineWidth = -1;
    let baseline = 0;
    const apply = () => {
      frame = 0;
      const layoutHeight = window.innerHeight;
      const height = viewport?.height ?? layoutHeight;
      const top = viewport?.offsetTop ?? 0;
      root.style.setProperty('--app-height', `${height}px`);
      root.style.setProperty('--vv-offset-top', `${top}px`);
      root.style.setProperty('--vv-bottom', `${Math.max(0, layoutHeight - height - top)}px`);
      const typing = takesTyping(document.activeElement);
      const screenHeight = height * (viewport?.scale || 1);
      const width = window.innerWidth;
      if (width !== baselineWidth) {
        baselineWidth = width;
        // Rotated with the keyboard up: the screen's long or short side stands in until it closes.
        const screen = window.screen;
        const guess = screen ? (width <= Math.min(screen.width, screen.height) ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height)) : 0;
        baseline = typing ? Math.max(screenHeight, guess) : screenHeight;
      } else {
        // Without a typing field there is no keyboard: the height now is the baseline (Safari's
        // toolbars move it a little). With one, only growth counts.
        baseline = typing ? Math.max(baseline, screenHeight) : screenHeight;
      }
      const coarse =
        typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
      const open = keyboardIsOpen({ typing, height: screenHeight, baseline, noViewport: !viewport, coarse });
      root.classList.toggle('keyboard-open', open);
      if (documentNeedsReset({ open, scrollY: window.scrollY })) window.scrollTo(0, 0);
      setKeyboardOpen(open);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    apply();
    const windowEvents = ['resize', 'orientationchange', 'focusin', 'focusout', 'pageshow', 'scroll'];
    viewport?.addEventListener('resize', schedule);
    viewport?.addEventListener('scroll', schedule);
    for (const name of windowEvents) window.addEventListener(name, schedule);
    document.addEventListener('visibilitychange', schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      viewport?.removeEventListener('resize', schedule);
      viewport?.removeEventListener('scroll', schedule);
      for (const name of windowEvents) window.removeEventListener(name, schedule);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, []);
  return keyboardOpen;
}

/** Whether el or an ancestor below the shell is a vertical scroller with content to scroll. */
export function canScrollY(el: Element | null): boolean {
  for (let node = el; node && node !== document.documentElement; node = node.parentElement) {
    if (!(node instanceof HTMLElement)) continue;
    const overflow = getComputedStyle(node).overflowY;
    if ((overflow === 'auto' || overflow === 'scroll') && node.scrollHeight > node.clientHeight + 1) {
      // A scroller at its end still takes the drag: its overscroll-behavior: contain stops it there.
      return true;
    }
    if (node.classList.contains('app-shell') || node.tagName === 'DIALOG') return false;
  }
  return false;
}

/**
 * Keeps iOS from rubber-banding the whole shell. The document never scrolls (the shell is one
 * screen high, <main> scrolls inside), yet iOS standalone moves the whole page with the nav off the
 * bottom edge when a vertical drag starts where nothing can scroll: on the nav, the top bar or a page
 * shorter than the screen (overscroll-behavior on the root does not stop it, iOS 26, 2026-11-21).
 * The same holds inside an open <dialog> (sheets, menus). Such drags are cancelled; horizontal drags,
 * pinch zoom and anything inside a scroller stay native.
 */
export function useNoShellRubberBand(): void {
  useEffect(() => {
    if (typeof window === 'undefined' || !('ontouchstart' in window)) return;
    let startX = 0;
    let startY = 0;
    let decided: 'native' | 'blocked' | null = null;
    const onStart = (event: TouchEvent) => {
      decided = event.touches.length === 1 ? null : 'native';
      startX = event.touches[0]?.clientX ?? 0;
      startY = event.touches[0]?.clientY ?? 0;
    };
    const onMove = (event: TouchEvent) => {
      if (decided === 'native' || event.touches.length !== 1) return;
      const touch = event.touches[0];
      if (!touch) return;
      if (decided === null) {
        const dx = touch.clientX - startX;
        const dy = touch.clientY - startY;
        if (Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
        const target = event.target instanceof Element ? event.target : null;
        // Open sheets and menus are <dialog>s in the top layer, outside the shell: guarded the same way.
        const inShell = !!target?.closest('.app-shell, dialog[open]');
        decided = !inShell || Math.abs(dx) > Math.abs(dy) || canScrollY(target) ? 'native' : 'blocked';
      }
      if (decided === 'blocked' && event.cancelable) event.preventDefault();
    };
    document.addEventListener('touchstart', onStart, { passive: true });
    document.addEventListener('touchmove', onMove, { passive: false });
    return () => {
      document.removeEventListener('touchstart', onStart);
      document.removeEventListener('touchmove', onMove);
    };
  }, []);
}
