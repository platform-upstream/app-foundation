/**
 * Phone audit (app-foundation registry module `phone-audit`). Registry-owned: do not edit in an
 * application; `frontend-registry check` fails on any change. The application feeds its routes and
 * fixtures through phone-audit-tests.ts (or calls these helpers from its own specs).
 *
 * Checks one loaded page the way a phone sees it (touch, phone viewport, service worker blocked):
 *
 *   page-overflow      the document is wider than the window
 *   wide-element       an element reaches past the window edge outside a horizontal scroller
 *   sideways-pan       a real touch swipe moves the page, the visual viewport or the main scroller
 *                      sideways, zooms, or navigates (Chromium only: CDP touch events)
 *   text-overflow      text runs out of its button, link or other control (ellipsis and line clamp
 *                      are intended and pass; visually hidden text such as .sr-only and absolutely
 *                      positioned children and pseudo-elements, as a NavBadge or .hit-target's
 *                      ::after, are left out)
 *   covered-target     a visible control a tap cannot reach: at two of three points (centre, two
 *                      inset corners) elementFromPoint finds something else on top (an overlay,
 *                      a sticky bar, a neighbour's hit area), at every scroll step it was on screen
 *                      (the document or the scroller is scrolled in up to 24 steps)
 *   page-error,        with phoneAudit (or watchErrors): an uncaught exception, a console error or
 *   console-error,     a failed request while the route was open; `allowErrors` accepts the
 *   request-failed     application's documented noise
 *   number-split       a number is broken across two lines
 *   tap-target         a control is smaller than 44 x 44 (an invisible ::before/::after that grows
 *                      the target, as .hit-target in `touch` or a stretched link's ::after over its
 *                      positioned card, counts; inline links in text pass); inside a dense grid
 *                      ([data-ds-grid]: a month's days, a palette) 32 x 32 is the floor
 *   input-font         a field's font is under 16px (iOS zooms in on focus)
 *   small-text         text under 14px
 *   autofocus          a field is focused right after load (on touch the keyboard opens and
 *                      `pwa-shell` drops the nav; phoneAudit skips it on desktop sizes)
 *   nav-on-focus       focusing a text field drops the shell's nav (`.app-shell-nav`) although no
 *                      keyboard came up: only a real keyboard may hide it (iOS keeps a field focused
 *                      after the keyboard is gone, and the nav stayed away)
 *   cls                the page's layout shifts from the first paint until it settled (openRoute)
 *                      add up to more than `clsBudget` (0.05; shifts right after an input do not
 *                      count); the finding names the moved elements. Chromium only (Layout
 *                      Instability API, installLayoutShiftObserver before page.goto; without it
 *                      or in WebKit and Firefox the check is left out)
 *   layout-shift       something moves during a refetch window (Layout Instability API, Chromium
 *                      only; needs installLayoutShiftObserver before page.goto)
 *   axe                axe-core violations of wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa
 *                      (`@axe-core/playwright` as the application's devDependency)
 *   running-animation  with reducedMotion 'reduce', an animation or transition still runs after
 *                      load (auditReducedMotion)
 *
 * plus the platform's own rules (`platformRules`, for example forbidComputedStyle). What Chromium
 * cannot show (the status bar, lvh/dvh, the keyboard, haptics) stays a check on a real iPhone.
 */
import type { BrowserContextOptions, CDPSession, Page } from '@playwright/test';

/** One phone size the audit runs at. */
export interface PhoneViewport {
  name: string;
  width: number;
  height: number;
  deviceScaleFactor: number;
  /** false: a desktop with mouse and hover (no touch, not mobile). Default true. */
  touch?: boolean;
}

/** The smallest phone still in use (iPhone SE) and the common one (iPhone 12 to 16). */
export const PHONE_VIEWPORTS: readonly PhoneViewport[] = [
  { name: '375x667', width: 375, height: 667, deviceScaleFactor: 2 },
  { name: '390x844', width: 390, height: 844, deviceScaleFactor: 3 },
];

/** iPad portrait and landscape, with touch. */
export const TABLET_VIEWPORTS: readonly PhoneViewport[] = [
  { name: '820x1180', width: 820, height: 1180, deviceScaleFactor: 2 },
  { name: '1180x820', width: 1180, height: 820, deviceScaleFactor: 2 },
];

/** Desktops with a mouse: a laptop, a full-HD and a 27-inch screen. */
export const DESKTOP_VIEWPORTS: readonly PhoneViewport[] = [
  { name: '1440x900', width: 1440, height: 900, deviceScaleFactor: 2, touch: false },
  { name: '1920x1080', width: 1920, height: 1080, deviceScaleFactor: 1, touch: false },
  { name: '2560x1440', width: 2560, height: 1440, deviceScaleFactor: 1, touch: false },
];

/** Every size of the acceptance criteria: phones, iPad both ways, desktops. */
export const ACCEPTANCE_VIEWPORTS: readonly PhoneViewport[] = [...PHONE_VIEWPORTS, ...TABLET_VIEWPORTS, ...DESKTOP_VIEWPORTS];

/** Target and input-font floors for a viewport: 44 and 16 with touch; 24 (WCAG 2.5.8) and none with a mouse. */
export function viewportFloors(viewport: PhoneViewport): Pick<AuditOptions, 'minTarget' | 'minInputFont'> {
  return viewport.touch === false ? { minTarget: 24, minInputFont: 0 } : {};
}

/** Context options for a phone: touch, mobile viewport, no service worker (it would serve stale builds and hide routes).
 *  A viewport with `touch: false` is a desktop: no touch, not mobile, hover works. */
export function phoneContextOptions(viewport: PhoneViewport, extra: BrowserContextOptions = {}): BrowserContextOptions {
  const touch = viewport.touch !== false;
  return {
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: viewport.deviceScaleFactor,
    isMobile: touch,
    hasTouch: touch,
    serviceWorkers: 'block',
    locale: 'de-CH',
    ...extra,
  };
}

/** One problem on one page. `selector` names the element where there is one. */
export interface Finding {
  check: string;
  detail: string;
  selector?: string;
  text?: string;
}

/** A platform's own rule, run on the loaded page after the built-in checks. `run` gets the
 *  audit's `ignore` of this run (shared and route ignore together), so a rule built once for many
 *  routes still leaves a route's ignored part out. */
export interface PlatformRule {
  name: string;
  run: (page: Page, context?: { ignore?: string }) => Promise<Finding[]>;
}

export interface AuditOptions {
  /** Checks to leave out, by name. */
  skip?: string[];
  /** Elements matching this selector (and everything inside them) are not reported, nor count as a cover. */
  ignore?: string;
  /** Extra selector for the application's own controls (`.chip, .seg > *`), judged like buttons. */
  controls?: string;
  /** The page's own scroller, swiped and measured with the window. Default: `.app-shell-main` (pwa-shell). */
  scroller?: string;
  /** Floors: tap target edge (44), field font (16), text (14), all in CSS pixels. */
  minTarget?: number;
  minInputFont?: number;
  minText?: number;
  /** axe-core tags and rules to disable; `false` turns axe off. */
  axe?: { tags?: string[]; disableRules?: string[] } | false;
  /**
   * Starts a refetch for the layout-shift window. Default: a `visibilitychange` and a `focus`
   * event, which TanStack Query treats as a return to the app (it refetches only stale queries:
   * run the audit with staleTime 0, or pass a refetch that invalidates or serves changed data).
   */
  refetch?: (page: Page) => Promise<void>;
  /** How long after the refetch layout shifts count (ms, default 1500); less once no request, timer,
   *  animation or change of the document is left that could still move something. */
  refetchWindowMs?: number;
  /** The largest summed layout-shift score allowed in that window (default 0.001: none). */
  maxLayoutShift?: number;
  /** The largest summed layout-shift score from the first paint until the page settled (check
   *  `cls`, default 0.05; web.dev's "good" is 0.1 over a whole visit). */
  clsBudget?: number;
  platformRules?: PlatformRule[];
  /** Scroll steps of covered-target after the first look (default 24, each half the scroller). */
  coverSteps?: number;
  /**
   * Page errors the application accepts (phoneAudit's error gate, watchErrors): return true for
   * documented noise, as a request its mocks fail on purpose. Default: every error counts.
   */
  allowErrors?: (error: PageError) => boolean;
}

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/**
 * Records layout shifts from the first paint on (`window.__phoneAuditShifts`), and which timers are
 * still to run (`window.__phoneAuditTimers`, by id when each is due: with them layout-shift and
 * sideways-pan know that nothing more is coming and need not sit out their whole window). Call before page.goto; the
 * shifts are a no-op where the browser has no Layout Instability API (WebKit, Firefox).
 */
export async function installLayoutShiftObserver(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const due = new Map<number, number>();
    (window as unknown as { __phoneAuditTimers: Map<number, number> }).__phoneAuditTimers = due;
    const { setTimeout: set, clearTimeout: clear, setInterval: every, clearInterval: stop } = window;
    // The document's timeline: a test that fixes the clock (page.clock) stops performance.now()
    const at = (delay?: number) => Number(document.timeline.currentTime ?? 0) + (Number(delay) || 0);
    window.setTimeout = ((handler: TimerHandler, delay?: number, ...args: unknown[]) => {
      if (typeof handler !== 'function') return set.call(window, handler, delay, ...args);
      const id = set.call(window, () => { due.delete(id); handler(...args); }, delay);
      due.set(id, at(delay));
      return id;
    }) as typeof window.setTimeout;
    window.setInterval = ((handler: TimerHandler, delay?: number, ...args: unknown[]) => {
      if (typeof handler !== 'function') return every.call(window, handler, delay, ...args);
      const id = every.call(window, () => { due.set(id, at(delay)); handler(...args); }, delay);
      due.set(id, at(delay));
      return id;
    }) as typeof window.setInterval;
    // One list of ids for both, as in the browser: clearTimeout stops an interval too
    window.clearTimeout = (id) => { due.delete(id as number); clear.call(window, id); };
    window.clearInterval = (id) => { due.delete(id as number); stop.call(window, id); };
    const store: { supported: boolean; entries: { value: number; sources: string[] }[] } = { supported: false, entries: [] };
    (window as unknown as { __phoneAuditShifts: typeof store }).__phoneAuditShifts = store;
    if (typeof PerformanceObserver === 'undefined' || !PerformanceObserver.supportedEntryTypes?.includes('layout-shift')) return;
    store.supported = true;
    const name = (node: Node | null) => {
      if (!node || !(node instanceof Element)) return '';
      const classes = typeof node.className === 'string' ? node.className.trim().split(/\s+/).filter(Boolean).slice(0, 2) : [];
      return node.tagName.toLowerCase() + (node.id ? '#' + node.id : '') + classes.map((c) => '.' + c).join('');
    };
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean; sources?: { node: Node | null }[] })[]) {
        if (entry.hadRecentInput) continue;
        store.entries.push({ value: entry.value, sources: (entry.sources ?? []).map((source) => name(source.node)).filter(Boolean) });
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
}

/**
 * Waits until the page is quiet: network idle (best effort), web fonts loaded and, unless
 * `animations` is false, the finite animations finished (at most 3s).
 */
export async function settle(page: Page, { animations = true }: { animations?: boolean } = {}): Promise<void> {
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  await page.evaluate(async (waitForAnimations) => {
    await document.fonts?.ready;
    if (waitForAnimations) {
      const finite = document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity);
      let limit: ReturnType<typeof setTimeout> | undefined;
      await Promise.race([Promise.allSettled(finite.map((a) => a.finished)), new Promise((resolve) => { limit = setTimeout(resolve, 3000); })]);
      clearTimeout(limit); // left running it would pass for a timer of the page (waitOut)
    }
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, animations);
}

/** Opens `path`, waits for `ready` (the application's "data is on screen") and settles. */
export async function openRoute(page: Page, path: string, ready?: (page: Page) => Promise<void>, settleOptions?: { animations?: boolean }): Promise<void> {
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  if (ready) await ready(page);
  await settle(page, settleOptions);
}

interface DomOptions {
  ignore: string;
  controls: string;
  scroller: string;
  minTarget: number;
  minInputFont: number;
  minText: number;
  skip: string[];
}

/** The DOM checks, run inside the page. Self-contained: Playwright serializes it. */
function domChecks(options: DomOptions): Finding[] {
  const findings: Finding[] = [];
  const seen = new Set<string>();
  const skip = new Set(options.skip);
  const add = (finding: Finding) => {
    const key = finding.check + '|' + (finding.selector ?? '') + '|' + (finding.text ?? '') + '|' + (finding.selector ? '' : finding.detail);
    if (seen.has(key) || skip.has(finding.check)) return;
    seen.add(key);
    findings.push(finding);
  };
  const ignored = (el: Element) => !!options.ignore && !!el.closest(options.ignore);
  const visible = (el: Element) => {
    const rect = el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return null;
    const style = getComputedStyle(el);
    if (style.visibility === 'hidden' || style.display === 'none' || el.closest('[inert], [aria-hidden="true"]')) return null;
    return rect;
  };
  const describe = (el: Element): string => {
    const part = (node: Element) => {
      if (node.id) return node.tagName.toLowerCase() + '#' + CSS.escape(node.id);
      const classes = typeof node.className === 'string' ? node.className.trim().split(/\s+/).filter(Boolean).slice(0, 2) : [];
      let out = node.tagName.toLowerCase() + classes.map((c) => '.' + CSS.escape(c)).join('');
      const parent = node.parentElement;
      if (parent) {
        const same = [...parent.children].filter((child) => child.tagName === node.tagName);
        if (same.length > 1) out += `:nth-of-type(${same.indexOf(node) + 1})`;
      }
      return out;
    };
    const parts: string[] = [];
    for (let node: Element | null = el; node && node !== document.body && parts.length < 4; node = node.parentElement) {
      parts.unshift(part(node));
      if (node.id) break;
    }
    return parts.join(' > ');
  };
  // Visually hidden text for screen readers (.sr-only: a 1px absolute box, clip or clip-path) is
  // not on screen, so it neither overflows nor splits nor is small.
  const visuallyHidden = (el: Element) => {
    for (let a: Element | null = el; a && a !== document.body; a = a.parentElement) {
      const style = getComputedStyle(a);
      if (style.position !== 'absolute' && style.position !== 'fixed') continue;
      const rect = a.getBoundingClientRect();
      if ((rect.width <= 1 && rect.height <= 1) || /^rect\(0(px)?,? 0(px)?,? 0(px)?,? 0(px)?\)$/.test(style.clip) || /^inset\(50%\)$/.test(style.clipPath)) return true;
    }
    return false;
  };
  // Out of flow inside a control (a NavBadge over its icon, a positioned decoration): placed on
  // purpose, so not measured against the control.
  const outOfFlowWithin = (el: Element, stop: Element) => {
    for (let a: Element | null = el; a && a !== stop; a = a.parentElement) {
      const position = getComputedStyle(a).position;
      if (position === 'absolute' || position === 'fixed') return true;
    }
    return false;
  };
  const text = (el: Element) => ((el as HTMLElement).innerText || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const vw = document.documentElement.clientWidth;
  const round = (n: number) => Math.round(n * 10) / 10;

  // Sideways: the document, the page's scroller, elements past the window edge.
  // clientWidth, not innerWidth: a mobile browser zooms out to fit wide content, and innerWidth
  // (the visual viewport) grows with it.
  if (document.documentElement.scrollWidth > vw + 1)
    add({ check: 'page-overflow', detail: `document is ${document.documentElement.scrollWidth}px wide in a ${vw}px window` });
  const scroller = options.scroller ? document.querySelector(options.scroller) : null;
  if (scroller && scroller.scrollWidth > scroller.clientWidth + 1 && getComputedStyle(scroller).overflowX !== 'clip')
    add({ check: 'page-overflow', selector: describe(scroller), detail: `scroller content is ${scroller.scrollWidth}px wide in ${scroller.clientWidth}px` });
  const heldByScroller = (el: Element) => {
    for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
      const style = getComputedStyle(a);
      if (style.overflowX !== 'visible' && a !== scroller && a !== document.body) {
        const rect = a.getBoundingClientRect();
        if (rect.left >= -0.5 && rect.right <= vw + 0.5) return true;
      }
      if (style.position === 'fixed') break;
    }
    return false;
  };
  for (const el of document.body.querySelectorAll('*')) {
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0 || (rect.right <= vw + 0.5 && rect.left >= -0.5)) continue;
    if (ignored(el) || heldByScroller(el) || !visible(el)) continue;
    // Report the outermost offender only.
    const parent = el.parentElement;
    if (parent && parent !== document.body) {
      const pr = parent.getBoundingClientRect();
      if ((pr.right > vw + 0.5 || pr.left < -0.5) && !heldByScroller(parent)) continue;
    }
    add({ check: 'wide-element', selector: describe(el), detail: `spans ${Math.round(rect.left)}..${Math.round(rect.right)} in a ${vw}px window` });
  }

  // Text that runs out of its control.
  const controlSelector = 'button, a[href], [role=button], [role=tab], [role=radio], [role=option], [role=menuitem], [role=link], summary, label, select' + (options.controls ? ', ' + options.controls : '');
  const truncated = (from: Element, stop: Element) => {
    for (let a: Element | null = from; a; a = a.parentElement) {
      const style = getComputedStyle(a);
      // An ellipsis only works on a block container: on a flex or grid box the text is just cut.
      if (style.textOverflow === 'ellipsis' && style.overflowX !== 'visible' && !/flex|grid/.test(style.display)) return true;
      if (style.webkitLineClamp && style.webkitLineClamp !== 'none') return true;
      if (a === stop) break;
    }
    return false;
  };
  const range = document.createRange();
  // Rows under content-visibility: auto that have not been drawn yet have no layout to judge
  const undrawn = (el: Element) => typeof el.checkVisibility === 'function' && !el.checkVisibility({ contentVisibilityAuto: true });
  // A control that carries content-visibility: auto itself is "visible" while its content is
  // skipped: its box has the estimate (contain-intrinsic-size), its text the real layout (F154).
  // Its content counts as not drawn when its first child element is skipped.
  const skipsContent = (el: Element) => {
    const first = el.firstElementChild;
    return first != null && getComputedStyle(el).contentVisibility === 'auto' && undrawn(first);
  };
  const controls = [...document.querySelectorAll(controlSelector)].filter((el) => !ignored(el) && visible(el) && !undrawn(el) && !skipsContent(el));
  for (const control of controls) {
    const box = control.getBoundingClientRect();
    const walker = document.createTreeWalker(control, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const owner = node.parentElement;
      if (!node.nodeValue?.trim() || !owner || owner.closest(controlSelector) !== control || !visible(owner) || (owner !== control && undrawn(owner)) || visuallyHidden(owner) || outOfFlowWithin(owner, control) || truncated(owner, control)) continue;
      range.selectNodeContents(node);
      const slack = Math.max(2.5, 0.3 * parseFloat(getComputedStyle(owner).fontSize));
      for (const line of range.getClientRects()) {
        if (line.width <= 0.5) continue;
        if (line.right > box.right + 1.5 || line.left < box.left - 1.5 || line.bottom > box.bottom + slack || line.top < box.top - slack) {
          add({ check: 'text-overflow', selector: describe(control), text: text(control), detail: `text ${Math.round(line.left)}..${Math.round(line.right)} x ${Math.round(line.top)}..${Math.round(line.bottom)} outside the control ${Math.round(box.left)}..${Math.round(box.right)} x ${Math.round(box.top)}..${Math.round(box.bottom)}` });
          break;
        }
      }
    }
    const style = getComputedStyle(control);
    if (control.clientWidth > 0 && control.scrollWidth > control.clientWidth + 1 && !/(auto|scroll)/.test(style.overflowX) && !truncated(control, control)) {
      // scrollWidth also counts absolutely positioned children and pseudo-elements (.hit-target's
      // ::after, a NavBadge): measure the in-flow content only.
      const inner = box.left + control.clientLeft;
      let right = inner + control.clientWidth;
      for (const child of control.querySelectorAll('*')) {
        if (outOfFlowWithin(child, control) || visuallyHidden(child)) continue;
        right = Math.max(right, child.getBoundingClientRect().right);
      }
      const textWalker = document.createTreeWalker(control, NodeFilter.SHOW_TEXT);
      for (let node = textWalker.nextNode(); node; node = textWalker.nextNode()) {
        const owner = node.parentElement;
        if (!node.nodeValue?.trim() || !owner || outOfFlowWithin(owner, control) || visuallyHidden(owner)) continue;
        range.selectNodeContents(node);
        right = Math.max(right, range.getBoundingClientRect().right);
      }
      if (right > inner + control.clientWidth + 1)
        add({ check: 'text-overflow', selector: describe(control), text: text(control), detail: `content ${Math.round(right - inner)}px wide in ${control.clientWidth}px` });
    }
  }

  // Numbers broken across lines ("1’234" | "’567", "12." | "11.2026").
  {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const number = /[+\-−]?\d(?:[\d’'.,:/  -]*\d)?/g;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const value = node.nodeValue ?? '';
      const owner = node.parentElement;
      if (!/\d/.test(value) || !owner || ignored(owner) || !visible(owner) || visuallyHidden(owner) || owner.closest('textarea, pre, code')) continue;
      range.selectNodeContents(node);
      if (range.getClientRects().length < 2) continue;
      for (const match of value.matchAll(number)) {
        if (match[0].length < 2) continue;
        range.setStart(node, match.index);
        range.setEnd(node, match.index + match[0].length);
        const tops = new Set([...range.getClientRects()].filter((r) => r.width > 0.5).map((r) => Math.round(r.top)));
        if (tops.size > 1) add({ check: 'number-split', selector: describe(owner), text: match[0], detail: `"${match[0]}" breaks across ${tops.size} lines` });
      }
    }
  }

  // Tap targets, with an invisible ::before/::after that grows the target. The pseudo-element's
  // box is measured against its containing block: the element itself when positioned (.hit-target),
  // else the nearest positioned ancestor (a stretched link's ::after with inset: 0 covers the card).
  const targetSelector = 'a[href], button, input:not([type=hidden]), select, textarea, summary, label, [role=button], [role=link], [role=tab], [role=checkbox], [role=radio], [role=switch], [role=menuitem], [role=option], [tabindex]:not([tabindex="-1"])' + (options.controls ? ', ' + options.controls : '');
  const containingBlock = (el: Element): Element => {
    for (let a: Element | null = el; a && a !== document.documentElement; a = a.parentElement) {
      const style = getComputedStyle(a);
      if (style.position !== 'static' || style.transform !== 'none' || style.translate !== 'none' || style.filter !== 'none' || /paint|layout|strict|content/.test(style.contain)) return a;
    }
    return document.documentElement;
  };
  const paddingBox = (el: Element) => {
    const rect = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return {
      left: rect.left + parseFloat(style.borderLeftWidth),
      right: rect.right - parseFloat(style.borderRightWidth),
      top: rect.top + parseFloat(style.borderTopWidth),
      bottom: rect.bottom - parseFloat(style.borderBottomWidth),
    };
  };
  const hitBox = (el: Element, rect: DOMRect) => {
    let left = rect.left, right = rect.right, top = rect.top, bottom = rect.bottom;
    for (const pseudo of ['::before', '::after']) {
      const style = getComputedStyle(el, pseudo);
      if (style.content === 'none' || style.content === 'normal' || style.position !== 'absolute' || style.display === 'none') continue;
      const px = (v: string) => (v.endsWith('px') ? parseFloat(v) : NaN);
      const [t, r, b, l] = [px(style.top), px(style.right), px(style.bottom), px(style.left)];
      if ([t, r, b, l].some(Number.isNaN)) continue;
      const block = paddingBox(containingBlock(el));
      left = Math.min(left, block.left + l);
      right = Math.max(right, block.right - r);
      top = Math.min(top, block.top + t);
      bottom = Math.max(bottom, block.bottom - b);
    }
    return { width: right - left, height: bottom - top };
  };
  const inlineInText = (el: Element) => {
    if (getComputedStyle(el).display !== 'inline' || !el.parentElement) return false;
    return [...el.parentElement.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && !!n.nodeValue?.trim());
  };
  for (const el of document.querySelectorAll(targetSelector)) {
    if (ignored(el) || (el as HTMLButtonElement).disabled) continue;
    const rect = visible(el);
    if (!rect || rect.width <= 1 || rect.height <= 1) continue;
    const type = (el as HTMLInputElement).type;
    // A checkbox or radio takes the finger through its label, which is judged instead; the label of
    // a text field is just text (the field is the target).
    if (el.tagName === 'INPUT' && (type === 'checkbox' || type === 'radio') && ((el as HTMLInputElement).labels?.length ?? 0) > 0) continue;
    if (el.tagName === 'LABEL' && !['checkbox', 'radio'].includes(((el as HTMLLabelElement).control as HTMLInputElement | null)?.type ?? '')) continue;
    if (el.tagName === 'A' && inlineInText(el)) continue;
    const hit = hitBox(el, rect);
    // A dense grid (a month's days, a colour palette: data-ds-grid) gives each cell at least 32
    const floor = el.closest('[data-ds-grid]') ? Math.min(32, options.minTarget) : options.minTarget;
    if (hit.width < floor - 0.5 || hit.height < floor - 0.5)
      add({ check: 'tap-target', selector: describe(el), text: text(el), detail: `${round(hit.width)} x ${round(hit.height)} under ${floor} x ${floor}` });
  }

  // Field fonts (iOS zooms in under 16px) and small text.
  for (const el of document.querySelectorAll('input:not([type=checkbox], [type=radio], [type=range], [type=color], [type=file], [type=hidden], [type=button], [type=submit], [type=reset], [type=image]), select, textarea, [contenteditable=""], [contenteditable=true]')) {
    if (ignored(el) || !visible(el)) continue;
    const size = parseFloat(getComputedStyle(el).fontSize);
    if (size < options.minInputFont - 0.01) add({ check: 'input-font', selector: describe(el), detail: `font-size ${size}px under ${options.minInputFont}px` });
  }
  {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const owner = node.parentElement;
      if (!node.nodeValue?.trim() || !owner || ignored(owner) || !visible(owner) || visuallyHidden(owner) || owner.closest('script, style, noscript, template')) continue;
      const size = parseFloat(getComputedStyle(owner).fontSize);
      if (size < options.minText - 0.01) add({ check: 'small-text', selector: describe(owner), text: text(owner), detail: `font-size ${size}px under ${options.minText}px` });
    }
  }
  return findings;
}

/** A focused field right after load: on a phone the keyboard opens and pwa-shell hides the nav. */
function focusedField(ignore: string): Finding[] {
  const el = document.activeElement;
  if (!el || el === document.body || (ignore && el.closest(ignore))) return [];
  const field = el.matches('input:not([type=checkbox], [type=radio], [type=range], [type=button], [type=submit], [type=reset]), select, textarea, [contenteditable=""], [contenteditable=true]');
  if (!field) return [];
  return [{ check: 'autofocus', selector: el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.getAttribute('name') ? `[name="${el.getAttribute('name')}"]` : ''), detail: 'a field has focus after load: the keyboard opens and the nav goes' }];
}

/**
 * Focuses up to six visible text fields outside dialogs, one at a time, and reports each after which
 * the shell's nav is gone or the document is marked keyboard-open. Chromium shows no soft keyboard,
 * so a hidden nav here is focus alone deciding. Keeps the scroll position after every focus (WebKit
 * ignores preventScroll and scrolls to the field, which would collapse a large title or hide a
 * nav that goes on scroll), restores the focus afterwards and waits until finite animations have
 * run out, so the checks after it read the page as loaded.
 */
async function navOnFocus(ignore: string): Promise<Finding[]> {
  const nav = () => document.querySelector('.app-shell-nav');
  if (!nav()) return [];
  const frames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 30))));
  const quiet = async () => {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const finite = document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity);
    if (finite.length) await Promise.race([Promise.allSettled(finite.map((a) => a.finished)), new Promise((resolve) => setTimeout(resolve, 800))]);
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  };
  const before = document.activeElement as HTMLElement | null;
  const scroller = document.querySelector('.app-shell-main');
  const page = document.scrollingElement;
  const scrollTop = scroller?.scrollTop ?? 0;
  const pageTop = page?.scrollTop ?? 0;
  const hold = () => {
    if (scroller && scroller.scrollTop !== scrollTop) scroller.scrollTop = scrollTop;
    if (page && page.scrollTop !== pageTop) page.scrollTop = pageTop;
  };
  const fields = [...document.querySelectorAll<HTMLElement>('input:not([type=checkbox], [type=radio], [type=range], [type=button], [type=submit], [type=reset], [type=file], [type=color], [type=date], [type=time], [type=hidden], [readonly], [disabled]), textarea:not([readonly], [disabled]), [contenteditable=""], [contenteditable=true]')]
    .filter((el) => !el.closest('dialog, [role=dialog]') && !(ignore && el.closest(ignore)) && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden')
    .slice(0, 6);
  const findings: Finding[] = [];
  for (const field of fields) {
    field.focus({ preventScroll: true });
    hold();
    await frames();
    hold();
    if (!nav() || document.documentElement.classList.contains('keyboard-open')) {
      findings.push({ check: 'nav-on-focus', selector: field.tagName.toLowerCase() + (field.id ? '#' + field.id : '') + (field.getAttribute('name') ? `[name="${field.getAttribute('name')}"]` : ''), detail: 'focusing this field hides the nav without a keyboard' });
    }
    field.blur();
    await frames();
  }
  before?.focus?.({ preventScroll: true });
  hold();
  await quiet();
  return findings;
}

interface CoverOptions {
  ignore: string;
  controls: string;
  scroller: string;
  maxSteps: number;
}

/**
 * Controls a finger cannot reach: at the centre and two inset corners of each visible control,
 * document.elementFromPoint must find the control, something inside it or around it (a label: its
 * control too). Two of three points on something else is a cover. The page is scrolled in steps
 * (the document, else its scroller or `main`) and a control counts only when it is covered at every
 * step it was on screen, so content passing under a sticky bar while scrolling is not reported, but
 * a row the nav hides at the end of the page is. Self-contained: Playwright serializes it.
 */
async function coveredTargets(options: CoverOptions): Promise<Finding[]> {
  const selector = 'button, a[href], [role=button], [role=tab], input:not([type=hidden]), select, textarea, summary, label[for]' + (options.controls ? ', ' + options.controls : '');
  const ignored = (el: Element) => !!options.ignore && !!el.closest(options.ignore);
  const describe = (el: Element): string => {
    const parts: string[] = [];
    for (let node: Element | null = el; node && node !== document.body && parts.length < 4; node = node.parentElement) {
      if (node.id) {
        parts.unshift(node.tagName.toLowerCase() + '#' + CSS.escape(node.id));
        break;
      }
      const classes = typeof node.className === 'string' ? node.className.trim().split(/\s+/).filter(Boolean).slice(0, 2) : [];
      let out = node.tagName.toLowerCase() + classes.map((c) => '.' + CSS.escape(c)).join('');
      const parent: Element | null = node.parentElement;
      if (parent) {
        const same = [...parent.children].filter((child) => child.tagName === node!.tagName);
        if (same.length > 1) out += `:nth-of-type(${same.indexOf(node) + 1})`;
      }
      parts.unshift(out);
    }
    return parts.join(' > ');
  };
  const label = (el: Element) => ((el as HTMLElement).innerText || el.getAttribute('aria-label') || el.getAttribute('title') || (el as HTMLInputElement).placeholder || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  // An open modal dialog makes everything outside it inert.
  const modal = document.querySelector(':modal');
  const skipped = (el: Element) => {
    if (ignored(el) || (el as HTMLButtonElement).disabled || el.closest('[inert], [aria-hidden="true"]')) return true;
    if (modal && !modal.contains(el)) return true;
    // Inside a closed <details> or under content-visibility: hidden the box may keep a size, but
    // nothing of it is painted.
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return true;
    const style = getComputedStyle(el);
    return style.visibility === 'hidden' || style.display === 'none' || style.pointerEvents === 'none' || parseFloat(style.opacity) === 0;
  };
  // What a tap may land on: the control, inside it, around it; for a label its control, for a field its labels.
  const reaches = (el: Element, hit: Element) => {
    if (hit === el || el.contains(hit) || hit.contains(el)) return true;
    const control = el.tagName === 'LABEL' ? (el as HTMLLabelElement).control : null;
    if (control && (hit === control || control.contains(hit))) return true;
    for (const own of (el as HTMLInputElement).labels ?? []) if (own === hit || own.contains(hit)) return true;
    return false;
  };
  // The part of the element on screen: the window, cut by every clipping ancestor up to a fixed one.
  const onScreen = (el: Element) => {
    const r = el.getBoundingClientRect();
    let left = Math.max(r.left, 0), top = Math.max(r.top, 0);
    let right = Math.min(r.right, document.documentElement.clientWidth), bottom = Math.min(r.bottom, window.innerHeight);
    for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
      const style = getComputedStyle(a);
      if (style.overflowX !== 'visible' || style.overflowY !== 'visible') {
        const c = a.getBoundingClientRect();
        if (style.overflowX !== 'visible') { left = Math.max(left, c.left); right = Math.min(right, c.right); }
        if (style.overflowY !== 'visible') { top = Math.max(top, c.top); bottom = Math.min(bottom, c.bottom); }
      }
      if (style.position === 'fixed') break;
    }
    return right - left >= 4 && bottom - top >= 4 ? { left, top, right, bottom } : null;
  };
  const scrollable = (el: Element | null): el is HTMLElement => !!el && el.scrollHeight > el.clientHeight + 1 && /auto|scroll|overlay/.test(getComputedStyle(el).overflowY);
  const doc = document.scrollingElement ?? document.documentElement;
  const candidates = [options.scroller ? document.querySelector(options.scroller) : null, document.querySelector('main')];
  const pane: HTMLElement | null = doc.scrollHeight > window.innerHeight + 1 ? null : candidates.find(scrollable) ?? null;
  const box = pane ?? doc;
  const start = box.scrollTop;
  const frames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const quiet = async () => {
    await frames();
    const finite = document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity);
    if (finite.length) await Promise.race([Promise.allSettled(finite.map((a) => a.finished)), new Promise((resolve) => setTimeout(resolve, 800))]);
    await frames();
  };

  const state = new Map<Element, { clear: boolean; step?: number; again?: boolean; finding?: Finding }>();
  const probe = (step: number) => {
    for (const el of document.querySelectorAll(selector)) {
      if (state.get(el)?.clear || skipped(el)) continue;
      const area = onScreen(el);
      if (!area) continue;
      const w = area.right - area.left, h = area.bottom - area.top;
      const ix = Math.min(10, w / 4), iy = Math.min(10, h / 4);
      const centre: [number, number] = [area.left + w / 2, area.top + h / 2];
      const points: Array<[number, number]> = [centre, [area.left + ix, area.top + iy], [area.right - ix, area.bottom - iy]];
      const covers: Element[] = [];
      for (const [x, y] of points) {
        const hit = document.elementFromPoint(x, y);
        if (hit && !reaches(el, hit)) covers.push(hit);
      }
      if (covers.length < 2 || covers.some((c) => ignored(c))) {
        state.set(el, { clear: true });
        continue;
      }
      const cover = covers[0];
      const seen = state.get(el);
      if (seen) { if (seen.step !== step) seen.again = true; continue; }
      if (!cover) continue;
      const where = step === 0 ? 'on load' : `after scrolling ${Math.round(box.scrollTop)}px`;
      const coverText = label(cover);
      state.set(el, {
        clear: false,
        step,
        finding: {
          check: 'covered-target',
          selector: describe(el),
          text: label(el),
          detail: `${where}, a tap at ${Math.round(centre[0])},${Math.round(centre[1])} lands on ${describe(cover)}${coverText ? ` ("${coverText}")` : ''}`,
        },
      });
    }
  };

  await quiet();
  probe(0);
  // A page that scrolled itself on load (a calendar at the current month): what lies above the
  // start never comes free going down. Sweep from the top; a control covered only at the start
  // position and never seen covered again (the page pulled itself back) is unknown (F119).
  const selfScrolled = start > 1;
  if (selfScrolled) {
    box.scrollTo({ top: 0, behavior: 'instant' });
    await quiet();
    probe(1);
  }
  const max = box.scrollHeight - box.clientHeight;
  // Half the scroller per step: a control at the bottom edge under the nav shows again above it
  // at the next step even with a tall top bar and nav on a small phone.
  const stride = Math.max(1, Math.round(box.clientHeight * 0.5));
  let last = 0;
  for (let step = selfScrolled ? 2 : 1; step <= options.maxSteps && box.scrollTop < max - 1; step++) {
    box.scrollTo({ top: Math.min(max, box.scrollTop + stride), behavior: 'instant' });
    await quiet();
    probe(step);
    last = step;
  }
  // The steps ran out before the end: a control first seen at the last step (at the bottom edge,
  // under the nav) was never seen again higher up, so it is unknown, not covered.
  const cut = box.scrollTop < max - 1;
  // Back where it was, and quiet again: a title that fades with the scroll must not be caught
  // half-way by the checks after this one.
  box.scrollTo({ top: start, behavior: 'instant' });
  await quiet();
  const findings: Finding[] = [];
  for (const entry of state.values()) {
    if (entry.clear || !entry.finding || (cut && entry.step === last)) continue;
    if (selfScrolled && entry.step === 0 && !entry.again) continue;
    findings.push(entry.finding);
  }
  return findings;
}

/** A console message, uncaught exception or failed request while a route was open. */
export interface PageError {
  kind: 'page-error' | 'console-error' | 'request-failed';
  text: string;
  /** The request's or the message's URL, where there is one. */
  url?: string;
}

/**
 * Collects page errors from now on: uncaught exceptions (`pageerror`), console messages of type
 * error and failed requests. Call before page.goto; the returned function gives the findings so far
 * (checks `page-error`, `console-error`, `request-failed`). Not counted: requests the page aborted
 * itself (net::ERR_ABORTED: a navigation, a cancelled fetch), WebKit's notice about an
 * interactive-widget viewport key (in index.html of apps from before v1.24), and whatever `allow` accepts, the
 * application's documented noise (a request its mocks fail on purpose, a third-party warning).
 */
export function watchErrors(page: Page, allow?: (error: PageError) => boolean): () => Finding[] {
  const errors: PageError[] = [];
  // WebKit logs the viewport key interactive-widget (Chromium's) as an error. The template has
  // dropped it (v1.24); apps installed earlier still carry it in their own index.html, so the
  // notice stays engine noise here.
  const engineNoise = /^Viewport argument key "interactive-widget" not recognized/;
  page.on('pageerror', (error) => errors.push({ kind: 'page-error', text: String(error?.stack ?? error).split('\n').slice(0, 3).join(' | ') }));
  page.on('console', (message) => {
    if (message.type() !== 'error' || engineNoise.test(message.text())) return;
    errors.push({ kind: 'console-error', text: message.text(), url: message.location()?.url || undefined });
  });
  page.on('requestfailed', (request) => {
    const failure = request.failure()?.errorText ?? 'failed';
    if (/ERR_ABORTED|NS_BINDING_ABORTED|cancelled/i.test(failure)) return;
    errors.push({ kind: 'request-failed', text: `${request.method()} ${failure}`, url: request.url() });
  });
  return () => errors
    .filter((error) => !allow?.(error))
    .map((error) => ({ check: error.kind, detail: error.text.slice(0, 300) + (error.url ? ` (${error.url})` : '') }));
}

/** The layout shifts recorded since the first paint (installLayoutShiftObserver), held against
 *  `clsBudget`. auditPage reads them first, while the page is as openRoute left it. */
async function cumulativeShift(page: Page, options: AuditOptions): Promise<Finding[]> {
  const entries = await page.evaluate(() => {
    const store = (window as unknown as { __phoneAuditShifts?: { supported: boolean; entries: { value: number; sources: string[] }[] } }).__phoneAuditShifts;
    return store?.supported ? store.entries.slice() : null;
  });
  if (!entries) return []; // no observer installed, or no Layout Instability API (WebKit, Firefox)
  const budget = options.clsBudget ?? 0.05;
  const score = entries.reduce((sum, entry) => sum + entry.value, 0);
  if (score <= budget) return [];
  // The elements of the largest shifts first
  const sources = [...new Set([...entries].sort((a, b) => b.value - a.value).flatMap((entry) => entry.sources))].slice(0, 6);
  const largest = [...entries].sort((a, b) => b.value - a.value).slice(0, 3).map((entry) => entry.value.toFixed(3)).join(', ');
  return [{ check: 'cls', selector: sources.join(', ') || undefined, detail: `layout shifted by ${score.toFixed(3)} from the first paint until the page settled (budget ${budget}; ${entries.length} shift${entries.length === 1 ? '' : 's'}, largest ${largest})` }];
}

/**
 * Waits `windowMs`, or less once nothing more can come: no request under way, no timer due before
 * its end, no finite animation, and the document unchanged for a quarter of a second. Without
 * installLayoutShiftObserver (no list of the timers) it waits the whole window.
 */
async function waitOut(page: Page, windowMs: number, start: () => Promise<void>): Promise<void> {
  const requests = new Set<unknown>();
  const sent = (request: unknown) => { requests.add(request); };
  const done = (request: unknown) => { requests.delete(request); };
  page.on('request', sent);
  page.on('requestfinished', done);
  page.on('requestfailed', done);
  try {
    await page.evaluate(() => {
      const w = window as unknown as { __phoneAuditChanges?: number };
      if (w.__phoneAuditChanges === undefined) new MutationObserver((list) => { w.__phoneAuditChanges! += list.length; }).observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
      w.__phoneAuditChanges = 0;
    });
    const end = Date.now() + windowMs;
    await start();
    let quietSince = Date.now();
    let changes = -1;
    while (Date.now() < end) {
      await page.waitForTimeout(Math.min(50, Math.max(0, end - Date.now())));
      const now = await page.evaluate((left) => {
        const w = window as unknown as { __phoneAuditTimers?: Map<number, number>; __phoneAuditChanges?: number };
        return {
          changes: w.__phoneAuditChanges ?? -1,
          coming: !w.__phoneAuditTimers || [...w.__phoneAuditTimers.values()].some((due) => due <= Number(document.timeline.currentTime) + left)
            || document.getAnimations().some((a) => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity),
        };
      }, end - Date.now());
      if (now.coming || requests.size > 0 || now.changes !== changes) quietSince = Date.now();
      else if (Date.now() - quietSince >= 250) break;
      changes = now.changes;
    }
  } finally {
    page.off('request', sent);
    page.off('requestfinished', done);
    page.off('requestfailed', done);
  }
}

async function layoutShift(page: Page, options: AuditOptions): Promise<Finding[]> {
  const supported = await page.evaluate(() => {
    const store = (window as unknown as { __phoneAuditShifts?: { supported: boolean; entries: unknown[] } }).__phoneAuditShifts;
    if (!store) return null;
    store.entries.length = 0;
    return store.supported;
  });
  if (supported === null) throw new Error('phone audit: call installLayoutShiftObserver(page) before page.goto, or skip "layout-shift"');
  if (!supported) return [];
  const refetch = options.refetch ?? ((p: Page) => p.evaluate(() => {
    document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
    window.dispatchEvent(new Event('focus'));
  }));
  await waitOut(page, options.refetchWindowMs ?? 1500, () => refetch(page));
  await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
  const entries = await page.evaluate(() => (window as unknown as { __phoneAuditShifts: { entries: { value: number; sources: string[] }[] } }).__phoneAuditShifts.entries.slice());
  const score = entries.reduce((sum, entry) => sum + entry.value, 0);
  if (score <= (options.maxLayoutShift ?? 0.001)) return [];
  const sources = [...new Set(entries.flatMap((entry) => entry.sources))].slice(0, 6);
  return [{ check: 'layout-shift', selector: sources.join(', ') || undefined, detail: `layout shifted by ${score.toFixed(4)} during the refetch window` }];
}

async function sidewaysPan(page: Page, options: AuditOptions): Promise<Finding[]> {
  let cdp: CDPSession;
  try {
    cdp = await page.context().newCDPSession(page);
  } catch {
    return []; // not Chromium
  }
  const scroller = options.scroller ?? '.app-shell-main';
  const state = () => page.evaluate((selector) => ({
    url: location.pathname + location.search + location.hash,
    x: window.scrollX,
    vv: window.visualViewport ? Math.round(window.visualViewport.offsetLeft * 10) / 10 : 0,
    scale: window.visualViewport?.scale ?? 1,
    main: (selector && document.querySelector(selector)?.scrollLeft) || 0,
  }), scroller);
  const size = page.viewportSize() ?? { width: 390, height: 844 };
  const swipe = async (x0: number, x1: number, y: number) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] });
    for (let step = 1; step <= 12; step++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + ((x1 - x0) * step) / 12, y }] });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  // 400 ms for what the swipe set off (momentum, snapping, a handler that navigates), less once the
  // page stands still for six frames with no timer due in that time and no finite animation left. What comes later still
  // shows after the next swipe; the last one gets the whole time.
  const rest = (selector: string) => new Promise<void>((resolve) => {
    const timers = (window as unknown as { __phoneAuditTimers?: Map<number, number> }).__phoneAuditTimers;
    const end = Number(document.timeline.currentTime) + 400;
    let last = '';
    let still = 0;
    let frames = 0;
    const look = () => {
      const now = [location.href, window.scrollX, window.scrollY, window.visualViewport?.offsetLeft, window.visualViewport?.scale, (selector && document.querySelector(selector)?.scrollLeft) || 0].join();
      const coming = !timers || [...timers.values()].some((due) => due <= end) || document.getAnimations().some((a) => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity);
      still = now === last && !coming ? still + 1 : 0;
      last = now;
      if (still >= 6 || ++frames >= 24) resolve();
      else requestAnimationFrame(look);
    };
    look();
  });
  const findings: Finding[] = [];
  const before = await state();
  const href = page.url();
  // Swipe across a few rows of the page (upper content, middle, lower), both ways.
  const rows = [0.35, 0.6, 0.8].map((f) => Math.round(size.height * f));
  for (const y of rows) {
    for (const [from, to] of [[0.85, 0.15], [0.15, 0.85]] as const) {
      await swipe(Math.round(size.width * from), Math.round(size.width * to), y);
      if (y === rows[2] && from < to) await page.waitForTimeout(400);
      else await page.evaluate(rest, scroller).catch(() => page.waitForTimeout(400)); // it navigated
      const after = await state();
      const way = from > to ? 'left' : 'right';
      if (after.url !== before.url) {
        // A history swipe (sideways overscroll handed to the browser) or a swipe handler.
        findings.push({ check: 'sideways-pan', detail: `a swipe ${way} at y=${y} navigated to ${after.url}` });
        await page.goto(href, { waitUntil: 'domcontentloaded' }).catch(() => {});
        await settle(page);
      } else if (after.x || after.vv || after.main || Math.abs(after.scale - before.scale) > 0.01) {
        findings.push({ check: 'sideways-pan', detail: `a swipe ${way} at y=${y} moved the page: scrollX ${after.x}, visual viewport ${after.vv}, scroller ${after.main}, scale ${after.scale}` });
      }
      await page.evaluate((selector) => {
        window.scrollTo(0, window.scrollY);
        const el = selector ? document.querySelector(selector) : null;
        if (el) el.scrollLeft = 0;
      }, scroller);
    }
  }
  await cdp.detach().catch(() => {});
  return findings.slice(0, 3);
}

async function axe(page: Page, options: AuditOptions): Promise<Finding[]> {
  if (options.axe === false) return [];
  const module = await import('@axe-core/playwright');
  const Builder = (module as unknown as { AxeBuilder?: typeof module.default }).AxeBuilder ?? module.default;
  let builder = new Builder({ page }).withTags(options.axe?.tags ?? WCAG_TAGS);
  if (options.axe?.disableRules?.length) builder = builder.disableRules(options.axe.disableRules);
  if (options.ignore) builder = builder.exclude(options.ignore);
  const result = await builder.analyze();
  return result.violations.flatMap((violation) => violation.nodes.map((node) => ({
    check: 'axe',
    selector: node.target.map(String).join(' '),
    detail: `${violation.id} (${violation.impact ?? 'n/a'}): ${violation.help}`,
  })));
}

/**
 * Audits the loaded page (open it with openRoute after installLayoutShiftObserver). Order matters:
 * the build-up's layout shifts (cls) are read first, then the focus check; the swipe runs last (it may
 * move or navigate the page).
 */
export async function auditPage(page: Page, options: AuditOptions = {}): Promise<Finding[]> {
  const skip = new Set(options.skip ?? []);
  const findings: Finding[] = [];
  // First: the shifts of the page's own build-up, before any check focuses or scrolls
  if (!skip.has('cls')) findings.push(...await cumulativeShift(page, options));
  if (!skip.has('autofocus')) findings.push(...await page.evaluate(focusedField, options.ignore ?? ''));
  if (!skip.has('nav-on-focus')) findings.push(...await page.evaluate(navOnFocus, options.ignore ?? ''));
  findings.push(...await page.evaluate(domChecks, {
    ignore: options.ignore ?? '',
    controls: options.controls ?? '',
    scroller: options.scroller ?? '.app-shell-main',
    minTarget: options.minTarget ?? 44,
    minInputFont: options.minInputFont ?? 16,
    minText: options.minText ?? 14,
    skip: [...skip],
  }));
  if (!skip.has('axe')) findings.push(...await axe(page, options));
  for (const rule of options.platformRules ?? []) if (!skip.has(rule.name)) findings.push(...await rule.run(page, { ignore: options.ignore }));
  // It scrolls the page: after the checks that read the page as loaded.
  if (!skip.has('covered-target')) findings.push(...await page.evaluate(coveredTargets, {
    ignore: options.ignore ?? '',
    controls: options.controls ?? '',
    scroller: options.scroller ?? '.app-shell-main',
    maxSteps: options.coverSteps ?? 24,
  }));
  if (!skip.has('layout-shift')) findings.push(...await layoutShift(page, options));
  if (!skip.has('sideways-pan')) findings.push(...await sidewaysPan(page, options));
  return findings;
}

/**
 * With reducedMotion 'reduce' on the context: after load (network idle, fonts, two frames, no
 * waiting for animations), nothing may still be animating or transitioning.
 */
export async function auditReducedMotion(page: Page, options: Pick<AuditOptions, 'ignore'> = {}): Promise<Finding[]> {
  return page.evaluate((ignore) => {
    const findings: Finding[] = [];
    for (const animation of document.getAnimations()) {
      if (animation.playState !== 'running') continue;
      const target = (animation.effect as KeyframeEffect | null)?.target;
      if (target && ignore && target.closest(ignore)) continue;
      const name = (animation as CSSAnimation).animationName ?? (animation as CSSTransition).transitionProperty ?? animation.id ?? 'script';
      const where = target ? target.tagName.toLowerCase() + (target.id ? '#' + target.id : '') + (typeof target.className === 'string' && target.className.trim() ? '.' + target.className.trim().split(/\s+/).slice(0, 2).join('.') : '') : undefined;
      findings.push({ check: 'running-animation', selector: where, detail: `"${name || 'script'}" still runs under prefers-reduced-motion: reduce` });
    }
    return findings;
  }, options.ignore ?? '');
}

/**
 * A platform rule that forbids a computed style: every visible element whose `property` is not
 * one of `allowed` is a finding. Example: forbidComputedStyle('no-glass', 'backdrop-filter').
 */
export function forbidComputedStyle(name: string, property: string, allowed: string[] = ['none'], ignore = ''): PlatformRule {
  return {
    name,
    run: (page) => page.evaluate(({ name, property, allowed, ignore }) => {
      const findings: Finding[] = [];
      for (const el of document.querySelectorAll('*')) {
        if (ignore && el.closest(ignore)) continue;
        const value = getComputedStyle(el).getPropertyValue(property).trim();
        if (!value || allowed.includes(value)) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width < 1 || rect.height < 1) continue;
        const classes = typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 2) : [];
        findings.push({ check: name, selector: el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + classes.map((c) => '.' + c).join(''), detail: `${property}: ${value}` });
      }
      return findings;
    }, { name, property, allowed, ignore }),
  };
}

/** Opens the profile menu (module `profile`): clicks the profile card a finger can reach (in the
 *  sidebar, or the compact one in the phone head; not the band's copy that is hidden, inert or
 *  see-through until the title collapses, nor one something else covers at its centre) and waits
 *  until the menu is open and has stopped moving. A card without a menu (no quick switches, no
 *  account entries) is a direct link to the settings page: it follows the link and waits until the
 *  card marks that page as the current one. */
export async function openProfileMenu(page: Page): Promise<void> {
  const index = await page.waitForFunction(() => {
    const cards = [...document.querySelectorAll<HTMLElement>('.pf-card:is(button, a)')];
    const reachable = (el: HTMLElement) => {
      if (el.closest('[inert]') || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
      if (getComputedStyle(el).pointerEvents === 'none') return false;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return false;
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      // Off screen (a sidebar's foot below the fold): the click scrolls it into view
      if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) return true;
      const hit = document.elementFromPoint(x, y);
      return !!hit && (hit === el || el.contains(hit));
    };
    // 1-based: waitForFunction waits while the value is falsy, and 0 is the first card
    const i = cards.findIndex(reachable);
    return i < 0 ? null : i + 1;
  }).then((handle) => handle.jsonValue() as Promise<number>);
  const card = page.locator('.pf-card:is(button, a)').nth(index - 1);
  if (await card.evaluate((el) => el.tagName === 'A')) {
    await card.click();
    await page.locator('a.pf-card[aria-current="page"]:visible').first().waitFor();
    return;
  }
  await card.click();
  const menu = page.locator('dialog.pf-menu[open]');
  await menu.waitFor();
  await menu.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => undefined))));
}

/** One line per finding, for a test failure message. */
export function formatFindings(findings: Finding[]): string {
  if (findings.length === 0) return 'no findings';
  return `${findings.length} phone-audit finding(s):\n` + findings.map((f) => `  [${f.check}] ${f.selector ? f.selector + ': ' : ''}${f.detail}${f.text ? ` ("${f.text}")` : ''}`).join('\n');
}
