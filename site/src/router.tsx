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
  el.scrollIntoView({ block: 'start' });
  return true;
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
    setPending(true);
    const loaded = await loadPage(route.slug);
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
      // Focus follows what is shown: the heading a link jumped to, else the page title; after
      // Back the main area, so the keyboard does not start over at the top of the document
      const target = hashed ? document.getElementById(route.hash) : back ? document.querySelector<HTMLElement>('main') : document.querySelector<HTMLElement>('main h1');
      if (target) {
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
    };
    const vt = (document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } }).startViewTransition;
    if (vt && !matchMedia('(prefers-reduced-motion: reduce)').matches && document.visibilityState === 'visible') {
      document.documentElement.dataset.nav = push ? 'forward' : 'back';
      const t = vt.call(document, () => { flushSync(apply); after(); });
      void t.finished.finally(() => { delete document.documentElement.dataset.nav; });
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
