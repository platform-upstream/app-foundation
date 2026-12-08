// Shared PWA shell mechanics (app-foundation registry module `pwa-shell`). Registry-owned: do not
// edit in an application.
import { createElement, lazy, useState, type ComponentType, type ReactElement } from 'react';

/** A page loaded on demand that can start loading early (`preload`). `preload()` resolves once
 *  the chunk is here (never rejects; a failed load resolves too and is tried again on the next
 *  call): a router awaits it before it switches, so the first switch to a page shows the page,
 *  not the Suspense fallback that React holds for 300 ms. */
export type LazyPage<P> = ((props: P) => ReactElement) & { preload: () => Promise<void> };

type PropsOf<C> = C extends ComponentType<infer P> ? P : never;

/** A chunk loader; one that knows its module once loaded (`loaded()`) lets a page preloaded
 *  elsewhere render at once too. */
export type PageLoader<M> = (() => Promise<M>) & { loaded?: () => M | undefined };

/**
 * A page from its own chunk: `lazyPage(() => import('./Month.js'), 'Month')`. Once the chunk is
 * here (preloaded, or opened before) the page renders at once: `lazy()` would suspend for a tick
 * even then, and React holds a Suspense boundary that showed its fallback back for up to 300 ms
 * before it reveals the page (a tab switch of 12 ms took 410 ms at 4x CPU). The loader is shared,
 * so `lazy()` and `preload` make one request; a failed load is tried again next time.
 */
export function lazyPage<M, K extends keyof M>(load: PageLoader<M>, name: K): LazyPage<PropsOf<M[K]>> {
  let pending: Promise<M> | undefined;
  let loaded: M | undefined;
  const get = () =>
    (pending ??= load().then(
      (m) => (loaded = m),
      (e: unknown) => {
        pending = undefined;
        throw e;
      },
    ));
  const Lazy = lazy(() => get().then((m) => ({ default: m[name] as ComponentType<object> })));
  function Page(props: object) {
    // Chosen once per mount: switching from Lazy to the page later would mount the page again.
    const [Shown] = useState<ComponentType<object>>(() => {
      const m = loaded ?? load.loaded?.();
      return m ? (m[name] as ComponentType<object>) : Lazy;
    });
    return createElement(Shown, props);
  }
  return Object.assign(Page as unknown as (props: PropsOf<M[K]>) => ReactElement, { preload: () => get().then(() => undefined, () => undefined) });
}
