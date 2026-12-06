// React rendering of the toast store (app-foundation registry module `toast`). Registry-owned: do
// not edit in an application. Unstyled: the app gives the classes and, if it likes, the markup.
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { getToasts, subscribeToasts, toastRegion, watchTopModal, type Toast } from './toast.js';

/** The toasts on screen, oldest first. */
export function useToasts(): readonly Toast[] {
  return useSyncExternalStore(subscribeToasts, getToasts, getToasts);
}

export interface ToastRegionProps {
  /** Classes for the region, e.g. its desktop placement (toast.css puts it above the nav). */
  className?: string;
  /** Classes for each toast's element, which carries role status/alert and data-tone. */
  toastClassName?: string;
  /** The region's accessible name, the app's copy (e.g. "Notifications"); it makes the region a labelled landmark (role region). */
  label?: string;
  /** A toast's content; default: its text, the detail and the action button. */
  children?: (toast: Toast) => ReactNode;
}

/** A finite animation of a leaving toast: it goes once that has run (an app's exit style). */
function finiteAnimations(element: Element): Animation[] {
  if (typeof element.getAnimations !== 'function') return [];
  return element.getAnimations().filter((animation) => Number.isFinite(Number(animation.effect?.getComputedTiming().endTime)));
}

/**
 * Mount once, anywhere (outside <AppShell> is fine): it renders into the top layer above the nav,
 * and into the topmost open modal dialog while there is one, so its buttons stay pressable.
 */
export function ToastRegion({ className, toastClassName, label, children }: ToastRegionProps) {
  const toasts = useToasts();
  const [host, setHost] = useState<HTMLElement | null>(null);
  const region = useRef<HTMLDivElement>(null);
  // A dismissed toast stays as long as an animation the app gives `[data-leaving]` runs (a fade
  // out); without one it goes at once. It is inert and without its role meanwhile.
  const [shown, setShown] = useState(toasts);
  const [leaving, setLeaving] = useState<readonly Toast[]>([]);
  if (shown !== toasts) {
    const gone = shown.filter((old) => !toasts.some((now) => now.id === old.id));
    setShown(toasts);
    if (gone.length) setLeaving((current) => [...current, ...gone]);
  }
  useEffect(() => {
    if (!leaving.length || !region.current) return;
    let live = true;
    for (const toast of leaving) {
      const element = region.current.querySelector(`[data-toast-id="${toast.id}"]`);
      const runs = element ? finiteAnimations(element) : [];
      const drop = () => {
        if (live) setLeaving((current) => current.filter((other) => other.id !== toast.id));
      };
      if (!runs.length) drop();
      else void Promise.allSettled(runs.map((animation) => animation.finished)).then(drop);
    }
    return () => {
      live = false;
    };
  }, [leaving]);
  const all = [...toasts, ...leaving].sort((a, b) => a.id - b.id);

  useEffect(() => watchTopModal((dialog) => setHost(dialog ?? document.body)), []);
  useEffect(() => {
    const element = region.current;
    if (!element) return;
    return toastRegion(element, { followModals: false });
  }, [host]);

  if (!host) return null;
  return createPortal(
    // A name needs a role: aria-label on a plain div is prohibited (axe aria-prohibited-attr).
    <div ref={region} className={['toast-region', className].filter(Boolean).join(' ')} role={label ? 'region' : undefined} aria-label={label}>
      {all.map((toast) => {
        const gone = !toasts.includes(toast);
        return (
        <div key={toast.id} role={gone ? undefined : toast.role} aria-atomic={gone ? undefined : true} aria-hidden={gone || undefined} inert={gone || undefined}
          data-tone={toast.tone} data-toast-id={toast.id} data-leaving={gone ? '' : undefined} className={toastClassName}>
          {children ? (
            children(toast)
          ) : (
            <>
              <span>{toast.text}</span>
              {toast.detail && <small>{toast.detail}</small>}
              {toast.action && (
                <button type="button" onClick={toast.action.run}>
                  {toast.action.label}
                </button>
              )}
            </>
          )}
        </div>
        );
      })}
    </div>,
    host,
  );
}
