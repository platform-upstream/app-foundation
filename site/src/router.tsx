// A small router for a static site: every page is a prerendered HTML file; in the browser links
// inside the site load the next page's data and swap the content without a reload (history API).
// Hash links scroll; the back button restores the scroll position of the entry.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { BASE, loadPage, sectionTitle, type Loaded } from './data';

export interface Route { slug: string; hash: string; search: string }

export function routeOf(pathname: string, search = '', hash = ''): Route {
  let p = pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname.replace(/^\//, '');
  p = p.replace(/index\.html$/, '').replace(/\/$/, '');
  return { slug: decodeURIComponent(p), hash: hash.replace(/^#/, ''), search };
}

interface RouterValue { route: Route; loaded: Loaded; navigate: (to: string, opts?: { replace?: boolean }) => void; pending: boolean }
const RouterContext = createContext<RouterValue | null>(null);

export function useRouter(): RouterValue {
  const v = useContext(RouterContext);
  if (!v) throw new Error('useRouter outside RouterProvider');
  return v;
}

export function scrollToHash(hash: string) {
  if (!hash) return false;
  const el = document.getElementById(hash);
  if (!el) return false;
  // A target in a closed tab of the page: the page opens that tab first (DocPage listens)
  const panel = el.closest<HTMLElement>('[data-docs-panel]');
  if (panel?.hidden) flushSync(() => { panel.dispatchEvent(new CustomEvent('docs-reveal', { bubbles: true })); });
  // A target in a guide's closed part (DocPage Fold, on a phone) opens that part
  const fold = el.closest<HTMLElement>('[data-docs-fold]');
  if (fold && !fold.hasAttribute('data-open')) flushSync(() => { fold.dispatchEvent(new CustomEvent('docs-reveal')); });
  // A target in a closed disclosure (the changelog's earlier releases) opens it
  const details = el.closest('details');
  if (details && !details.open) details.open = true;
  el.scrollIntoView({ block: 'start' });
  return true;
}

/** Sent on window once a page change has set its scroll position (the top, a heading, or Back's
 * place): what follows the scroll (DocPage's section spy) updates before the frame is drawn. */
export const SCROLL_RESTORED = 'docs-scroll-restored';

let fadeTimer: ReturnType<typeof setTimeout> | undefined;
const canTransition = () => !matchMedia('(prefers-reduced-motion: reduce)').matches && document.visibilityState === 'visible';
/** WebKit (Safari, every browser on iOS): its view transitions stall the page change (snapshots). */
const webkit = () => /AppleWebKit/.test(navigator.userAgent) && !/Chrome\/|Chromium\//.test(navigator.userAgent);

/** Waits until an open sheet has slid out (at most 400 ms); its close starts in the same click. */
async function sheetsClosed() {
  if (!document.querySelector('dialog.ds-sheet[open]')) return;
  await new Promise<void>((ok) => { requestAnimationFrame(() => ok()); });
  const leaving = [...document.querySelectorAll<HTMLDialogElement>('dialog.ds-sheet[open][data-closing]')].flatMap((d) => d.getAnimations());
  if (!leaving.length) return;
  await Promise.race([Promise.allSettled(leaving.map((a) => a.finished)), new Promise((ok) => { setTimeout(ok, 400); })]);
}

export function RouterProvider({ initial, loaded: initialLoaded, children }: { initial: Route; loaded: Loaded; children: ReactNode }) {
  const [state, setState] = useState({ route: initial, loaded: initialLoaded });
  const [pending, setPending] = useState(false);
  const seq = useRef(0);

  const go = useCallback(async (url: URL, push: boolean, replace = false) => {
    const route = routeOf(url.pathname, url.search, url.hash);
    const n = ++seq.current;
    if (route.slug === state.route.slug && route.search === state.route.search) {
      if (push) history[replace ? 'replaceState' : 'pushState']({ y: 0 }, '', url);
      setState((s) => ({ ...s, route }));
      if (!scrollToHash(route.hash) && !route.hash) window.scrollTo(0, 0);
      return;
    }
    const motion = canTransition();
    const loading = loadPage(route.slug);
    // A sheet the link was in (the menu, the search) leaves first: a view transition would show it
    // sliding out under the fading page
    const transition = motion && !webkit() && 'startViewTransition' in document;
    if (transition) await sheetsClosed();
    if (n !== seq.current) return;
    setPending(true);
    const loaded = await loading;
    if (n !== seq.current) return;
    if (push) {
      history.replaceState({ ...(history.state ?? {}), y: window.scrollY }, '');
      history[replace ? 'replaceState' : 'pushState']({ y: 0 }, '', url);
    }
    const apply = () => { setState({ route, loaded }); setPending(false); };
    // A view transition between pages where the browser has one (the page cross-fades and the
    // navigation's marker glides to its new entry); without it, or with reduced motion, a swap
    const after = () => {
      const back = !push && typeof history.state?.y === 'number';
      const hashed = !back && scrollToHash(route.hash);
      if (back) window.scrollTo(0, history.state.y);
      else if (!hashed) window.scrollTo(0, 0);
      dispatchEvent(new Event(SCROLL_RESTORED));
      // Focus follows what is shown: the heading a link jumped to, else the page title; after
      // Back the main area, so the keyboard does not start over at the top of the document
      const target = hashed ? document.getElementById(route.hash) : back ? document.querySelector<HTMLElement>('main') : document.querySelector<HTMLElement>('main h1');
      if (target) {
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
    };
    const vt = (document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } }).startViewTransition;
    const root = document.documentElement;
    // Without a transition a sheet still sliding out is gone at once (its focus return comes
    // before the page's)
    if (!transition) for (const d of document.querySelectorAll<HTMLDialogElement>('dialog.ds-sheet[open][data-closing]')) for (const a of d.getAnimations()) a.finish();
    if (vt && transition) {
      root.dataset.nav = push ? 'forward' : 'back';
      // Forward, the old and the new page are two separate layers (the old one is captured under
      // another name): each stays where it is on screen, the old fades out in place, the new fades
      // in. One shared layer would slide the old page by the whole scroll distance (scroll to 0)
      if (push) root.dataset.vtOut = '';
      const t = vt.call(document, () => { delete root.dataset.vtOut; flushSync(apply); after(); });
      void t.finished.finally(() => { delete root.dataset.nav; delete root.dataset.vtOut; });
    } else if (motion && push) {
      // Safari: no view transition (it holds the page for a moment while it takes the snapshots);
      // the new page fades in (CSS, opacity only)
      flushSync(apply);
      root.dataset.nav = 'fade';
      clearTimeout(fadeTimer);
      fadeTimer = setTimeout(() => { if (root.dataset.nav === 'fade') delete root.dataset.nav; }, 400);
      requestAnimationFrame(after);
    } else if (!push) {
      // Back without a transition (Safari): the page and its place in one frame, never a frame of
      // its top before the jump to where the reader was
      flushSync(apply);
      after();
    } else { apply(); requestAnimationFrame(after); }
  }, [state.route.slug, state.route.search]);

  const navigate = useCallback((to: string, opts?: { replace?: boolean }) => { void go(new URL(to, location.href), true, opts?.replace); }, [go]);

  useEffect(() => {
    history.scrollRestoration = 'manual';
    const onPop = () => void go(new URL(location.href), false);
    addEventListener('popstate', onPop);
    return () => removeEventListener('popstate', onPop);
  }, [go]);

  useEffect(() => { document.title = titleOf(state.loaded); }, [state.loaded]);
  useEffect(() => { if (!initial.hash) return; const t = setTimeout(() => scrollToHash(initial.hash)); return () => clearTimeout(t); }, [initial.hash]);

  return <RouterContext.Provider value={{ ...state, navigate, pending }}>{children}</RouterContext.Provider>;
}

export function titleOf(loaded: Loaded): string {
  if (loaded.page) return `${loaded.page.title} · Design system`;
  if (loaded.section) return `${sectionTitle(loaded.section)} · Design system`;
  return 'Design system';
}

/** An internal link: a normal <a> (prerendered, works without JS) that the router takes over. */
export function Link({ to, children, onClick, ...rest }: { to: string; children: ReactNode } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  const router = useContext(RouterContext);
  const target = `${BASE}${to.replace(/^\//, '')}`;
  const click = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || !router || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    router.navigate(target);
  };
  return <a href={target} onClick={click} {...rest}>{children}</a>;
}

/** Internal links inside generated HTML (Markdown links): the router takes them over too. */
export function useLinkCapture(ref: React.RefObject<HTMLElement | null>) {
  const router = useContext(RouterContext);
  useEffect(() => {
    const el = ref.current;
    if (!el || !router) return;
    const on = (e: globalThis.MouseEvent) => {
      const a = (e.target as Element).closest('a');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || !url.pathname.startsWith(BASE) || /\.(md|json|txt)$/.test(url.pathname)) return;
      e.preventDefault();
      router.navigate(url.href);
    };
    el.addEventListener('click', on);
    return () => el.removeEventListener('click', on);
  }, [ref, router]);
}
