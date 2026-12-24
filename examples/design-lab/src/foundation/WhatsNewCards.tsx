// The cards of "What's new" (app-foundation registry module `whats-new`): one feature per card, a
// small animated picture (WhatsNewScenes.tsx), a title and two to four bullets; swipe, arrow keys or
// "Weiter", "Fertig" on the last. Loaded on demand by WhatsNew.tsx, never with the app's start.
// Registry-owned: do not edit in an application.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Button, CloseButton, Icon } from './Design.js';
import { useSheet, useSheetDrag } from './useSheet.js';
import { WhatsNewSceneView, whatsNewTones, type WhatsNewOwnScenes } from './WhatsNewScenes.js';
import { fill, type WhatsNewCard, type WhatsNewText } from './whats-new.js';

export { WhatsNewSceneView, whatsNewTones };

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** The first picture starts while the card comes to rest. */
const ARRIVAL = 240;
/** A second tap this soon after the first still means the first one. */
const TURN = 400;

/** The app's own icon from the page's head (the home screen icon). */
function appIcon(): string | undefined {
  return document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]')?.href || document.querySelector<HTMLLinkElement>('link[rel~="icon"]')?.href || undefined;
}

export interface WhatsNewOverlayProps {
  cards: WhatsNewCard[];
  /** The card it opens at (a preview tapped in the history). */
  start?: number;
  /** The app's name. */
  name: string;
  text: WhatsNewText;
  /** The app's icon; default the one of the page's head. */
  icon?: ReactNode;
  scenes?: WhatsNewOwnScenes;
  /** A card's picture has started. */
  onShown?: (card: WhatsNewCard) => void;
  /** The overlay has closed (its way out included). */
  onClosed: () => void;
}

export default function WhatsNewOverlay({ cards, start = 0, name, text, icon, scenes, onShown, onClosed }: WhatsNewOverlayProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const pager = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(true);
  const [at, setAt] = useState(start);
  // The cards whose picture has started: it runs once and keeps its last moment when swiped back to
  const [played, setPlayed] = useState<ReadonlySet<number>>(() => new Set());
  const [arrived, setArrived] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  useSheet(ref, open, close, { initialFocus: '.wn-cards__pager' });
  useSheetDrag(ref, { onClose: close, below: 744 });

  const closed = useRef(onClosed);
  closed.current = onClosed;
  useEffect(() => {
    const dialog = ref.current;
    if (open || !dialog) return undefined;
    if (!dialog.open) { closed.current(); return undefined; }
    const done = () => closed.current();
    dialog.addEventListener('close', done, { once: true });
    return () => dialog.removeEventListener('close', done);
  }, [open]);

  // After useSheet has shown the dialog (effects run in order): only then the pager has a width
  useEffect(() => {
    const el = pager.current;
    if (el && start) el.scrollLeft = start * el.clientWidth;
    const id = setTimeout(() => setArrived(true), reduced() ? 0 : ARRIVAL);
    return () => clearTimeout(id);
  }, [start]);
  useLayoutEffect(() => { if (arrived) setPlayed((p) => (p.has(at) ? p : new Set(p).add(at))); }, [arrived, at]);
  const show = useRef(onShown);
  show.current = onShown;
  useEffect(() => { if (arrived) show.current?.(cards[at]!); }, [arrived, at, cards]);
  // A turned device keeps the card
  const now = useRef(at);
  now.current = at;
  useEffect(() => {
    const el = pager.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    let width = el.clientWidth;
    const ro = new ResizeObserver(() => { if (el.clientWidth !== width) { width = el.clientWidth; el.scrollLeft = now.current * width; } });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const tones = whatsNewTones(cards.map((c) => c.feature.scene));
  const last = at >= cards.length - 1;
  const go = (n: number) => {
    const el = pager.current;
    if (el && n >= 0 && n < cards.length) el.scrollTo({ left: n * el.clientWidth, behavior: reduced() ? 'auto' : 'smooth' });
  };
  // "Weiter" turns into "Fertig" half way to the last card: a double tap must not close it unseen
  const turned = useRef(0);
  const next = () => {
    const el = pager.current;
    if (Date.now() - turned.current < TURN || (el && Math.abs(el.scrollLeft - at * el.clientWidth) > el.clientWidth / 12)) return;
    turned.current = Date.now();
    if (last) close(); else go(at + 1);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); }
    if (e.key === 'Enter' && !(e.target as Element).closest('button')) { e.preventDefault(); next(); }
  };
  const src = icon === undefined ? appIcon() : undefined;
  const title = fill(text.newIn, { app: name });
  return (
    <dialog ref={ref} className="wn-cards" data-sheet="" aria-label={title} onKeyDown={onKey}>
      <header className="wn-cards__head" data-sheet-handle="">
        <span className="wn-cards__app">{icon ?? (src ? <img src={src} alt="" /> : <Icon name="gift" />)}<span>{title}</span></span>
        <CloseButton label={text.close} onClick={close} />
      </header>
      <div ref={pager} className="wn-cards__pager" tabIndex={-1} data-quiet-focus="" data-sheet-no-drag="" onScroll={(e) => {
        const el = e.currentTarget;
        const n = Math.min(cards.length - 1, Math.max(0, Math.round(el.scrollLeft / (el.clientWidth || 1))));
        if (n !== at) setAt(n);
      }}>
        {cards.map(({ entry, feature }, n) => (
          <article key={`${entry.id}/${feature.title}`} className="wn-card" data-tone={tones[n]} data-play={played.has(n) ? 'run' : 'wait'} aria-hidden={n === at ? undefined : true}>
            <WhatsNewSceneView scene={feature.scene!} labels={feature.labels} icon={feature.icon} play={played.has(n)} tone={tones[n]} scenes={scenes} />
            <div className="wn-card__text">
              <h2>{feature.title}</h2>
              {feature.points
                ? <ul>{feature.points.map((p) => <li key={p.lead}><Icon name={p.icon} /><span><b>{p.lead}</b> {p.text}</span></li>)}</ul>
                : <p>{feature.text}</p>}
            </div>
          </article>
        ))}
      </div>
      <footer className="wn-cards__foot">
        {cards.length > 1 && <div className="wn-cards__dots" aria-hidden="true">{cards.map(({ entry, feature }, n) => <i key={`${entry.id}/${feature.title}`} data-on={n === at ? '' : undefined} />)}</div>}
        <Button variant="primary" block className="wn-go" onClick={next}>{last ? text.done : text.next}</Button>
        <p className="ds-sr" aria-live="polite">{cards.length > 1 ? `${fill(text.position, { n: at + 1, total: cards.length })}: ${cards[at]!.feature.title}` : ''}</p>
      </footer>
    </dialog>
  );
}
