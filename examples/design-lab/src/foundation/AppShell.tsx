// Shared PWA shell mechanics (app-foundation registry module `pwa-shell`). Registry-owned: do not
// edit in an application. Import ./shell.css before the application's own CSS.
import { useEffect, useLayoutEffect, useRef, type ComponentPropsWithRef, type ReactNode } from 'react';
import { useNoShellRubberBand, useVisualViewport } from './viewport.js';

export interface AppShellProps {
  /** Required. Carries the page title and pads env(safe-area-inset-top) itself. */
  topBar: ReactNode;
  /** The application's bottom nav. It paints its own background and safe-area padding, is never
   *  position:fixed, and hides itself where a sidebar takes over (e.g. `md:hidden`). */
  nav?: ReactNode;
  /** Optional bar between the scrolling <main> and the nav, e.g. a composer. It stays while the soft
   *  keyboard is open (the nav goes), so it sits on the keyboard's edge and never scrolls with the
   *  page: an input inside <main> makes the browser scroll the page on every keystroke. */
  footer?: ReactNode;
  /** Optional desktop sidebar, rendered before the column. */
  sidebar?: ReactNode;
  /** Classes for the outer element, e.g. the application's desktop row layout. */
  className?: string;
  /** Props for the scrolling <main>: id, tabIndex, ref, extra classes. */
  mainProps?: ComponentPropsWithRef<'main'>;
  children: ReactNode;
}

/**
 * Shell > sidebar + column; column = top bar, scrolling <main>, optional footer, nav as the last flex child. The
 * nav is left out while the soft keyboard is open. The nav slot's height is published as
 * --shell-nav-height on <html> (0px without a visible nav), the footer's as --shell-footer-height
 * (0px without one), for toasts and floating buttons.
 * Overlays, dialogs and skip links belong outside, as siblings of <AppShell>.
 *
 * Structure as attributes, never :has() (a :has() on the shell makes every change below it, a
 * badge in the nav, restyle the whole document): `.app-shell[data-sidebar]` with a sidebar,
 * `.app-shell-column[data-nav]` / `[data-footer]` while those slots render, and
 * `html[data-shell-statusbar]` with the apple-mobile-web-app-status-bar-style of the page.
 */
export function AppShell({ topBar, nav, footer, sidebar, className, mainProps, children }: AppShellProps) {
  const keyboardOpen = useVisualViewport();
  useNoShellRubberBand();
  const navSlot = useRef<HTMLDivElement>(null);
  const footerSlot = useRef<HTMLDivElement>(null);
  const showNav = nav != null && !keyboardOpen;
  const showFooter = footer != null;

  useEffect(() => publishHeight(navSlot.current, '--shell-nav-height'), [showNav]);
  useEffect(() => publishHeight(footerSlot.current, '--shell-footer-height'), [showFooter]);

  useLayoutEffect(markStatusBar, []);

  const { className: mainClassName, ...main } = mainProps ?? {};
  return (
    <div className={classes('app-shell', className)} data-sidebar={sidebar != null ? '' : undefined}>
      {sidebar}
      <div className="app-shell-column" data-nav={showNav ? '' : undefined} data-footer={showFooter ? '' : undefined}>
        {topBar}
        <main {...main} className={classes('app-shell-main', mainClassName)}>
          {children}
        </main>
        {showFooter && <div ref={footerSlot} className="app-shell-footer">{footer}</div>}
        {showNav && (
          <div ref={navSlot} className="app-shell-nav">
            {nav}
          </div>
        )}
      </div>
    </div>
  );
}

/** The status bar style of the page as an attribute on <html> (shell.css reads it). */
function markStatusBar(): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="apple-mobile-web-app-status-bar-style"]');
  if (meta?.content) document.documentElement.setAttribute('data-shell-statusbar', meta.content);
}

/** Keeps a slot's height on <html> as `name` (0px while the slot is not rendered). */
function publishHeight(slot: HTMLElement | null, name: string): (() => void) | undefined {
  const root = document.documentElement;
  const publish = () => root.style.setProperty(name, `${slot?.offsetHeight ?? 0}px`);
  publish();
  if (!slot || typeof ResizeObserver === 'undefined') return undefined;
  const observer = new ResizeObserver(publish);
  observer.observe(slot);
  return () => observer.disconnect();
}

function classes(...names: Array<string | undefined>): string {
  return names.filter(Boolean).join(' ');
}
