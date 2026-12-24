// The walk-through of "What's new" (app-foundation registry module `whats-new`): an overview with a
// tile per topic, then one slide per feature: a small copy of the app's screen (the app's own `scenes`,
// WhatsNewKit.tsx, or a general one, WhatsNewScenes.tsx) on a light wash of the app's colour that plays
// through in about two seconds, and a few sentences that are all there at once. Swipe, arrow keys, dots, "Zurück" and "Weiter", "Fertig" on the last. The whole screen on a phone, a dialog from the tablet on.
// Loaded on demand by WhatsNew.tsx, never with the app's start. Registry-owned: do not edit in an application.
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Button, CloseButton, Icon } from './Design.js';
import { useSheet, useSheetDrag } from './useSheet.js';
import type { Moment } from './WhatsNewKit.js';
import { WhatsNewSceneView, type WhatsNewOwnScenes } from './WhatsNewScenes.js';
import { countLabel, entryDate, fill, type WhatsNewCard, type WhatsNewLanguage, type WhatsNewText } from './whats-new.js';

export { WhatsNewSceneView };

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** The first picture starts while the slide comes to rest. */
const ARRIVAL = 240;
/** A second tap this soon after the first still means the first one. */
const TURN = 400;
/** How long a picture shows its first and second moment, rests at its last and takes to fade before it
 *  runs again: the whole story in under two seconds, a round in six (whats-new.css: --wn-beat). */
const STAGES = [480, 780, 4500, 240] as const;
/** The picture runs this often, then it rests at its end. */
const ROUNDS = 3;

/** The app's own icon from the page's head (the home screen icon). */
function appIcon(): string | undefined {
  return document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]')?.href || document.querySelector<HTMLLinkElement>('link[rel~="icon"]')?.href || undefined;
}

interface Shown { slide: number; stage: number; run: number }
interface Playing extends Shown { rounds: number; left?: Shown }

/** The picture of the slide in view: its moments 0, 1 and 2 in quick succession, a rest, a fade (stage 3), again. */
function useMoments(slide: number, ready: boolean): Playing {
  const calm = reduced();
  const start = (at: number, run: number, left?: Shown): Playing => ({ slide: at, stage: calm ? 2 : 0, run, rounds: ROUNDS, left });
  const [now, set] = useState<Playing>(() => start(slide, 0));
  // Another slide starts from its first moment, in the same render; the one left fades as it stood
  if (now.slide !== slide) set(start(slide, now.run + 1, now));
  const { stage, rounds } = now;
  useEffect(() => {
    if (!ready || calm || (stage === 2 && rounds <= 1)) return undefined;
    const id = setTimeout(() => set((s) => (s.stage < 3 ? { ...s, stage: s.stage + 1 } : { ...s, stage: 0, run: s.run + 1, rounds: s.rounds - 1 })), STAGES[stage]);
    return () => clearTimeout(id);
  }, [slide, ready, calm, stage, rounds]);
  return now;
}

export interface WhatsNewOverlayProps {
  cards: WhatsNewCard[];
  /** The card it opens at (a preview tapped in the history); default the overview. */
  start?: number;
  /** The overview's sentence for exactly these cards; default a general one. */
  intro?: string;
  language?: WhatsNewLanguage;
  /** Opened from the history: no hint where to find it again. */
  again?: boolean;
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

export default function WhatsNewOverlay({ cards, start: card, intro, language = 'de', again, name, text, icon, scenes, onShown, onClosed }: WhatsNewOverlayProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const pager = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(true);
  // One card needs no overview
  const lead = cards.length > 1 ? 1 : 0;
  const total = cards.length + lead;
  const start = card === undefined ? 0 : card + lead;
  const [at, setAt] = useState(start);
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
  const playing = useMoments(at, arrived && open);
  const show = useRef(onShown);
  show.current = onShown;
  useEffect(() => { const c = cards[at - lead]; if (arrived && c) show.current?.(c); }, [arrived, at, cards, lead]);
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

  const last = at >= total - 1;
  const go = (n: number) => {
    const el = pager.current;
    if (el && n >= 0 && n < total) el.scrollTo({ left: n * el.clientWidth, behavior: reduced() ? 'auto' : 'smooth' });
  };
  // "Weiter" turns into "Fertig" half way to the last slide: a double tap must not close it unseen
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
  const place = (n: number) => (total > 1 ? fill(text.position, { n: n + 1, total }) : '');
  const over = (c: WhatsNewCard, n: number) => <p className="wn-card__over">{[entryDate(c.entry.date, language), place(n)].filter(Boolean).join(' · ')}</p>;
  return (
    <dialog ref={ref} className="wn-cards" data-sheet="" aria-label={title} onKeyDown={onKey}>
      <div className="wn-cards__sky" aria-hidden="true" />
      <header className="wn-cards__head" data-sheet-handle="">
        <span className="wn-cards__app">{icon ?? (src ? <img src={src} alt="" /> : <Icon name="gift" />)}<span>{title}</span></span>
        <CloseButton label={text.close} onClick={close} />
      </header>
      <div ref={pager} className="wn-cards__pager" tabIndex={-1} data-quiet-focus="" data-sheet-no-drag="" onScroll={(e) => {
        const el = e.currentTarget;
        const n = Math.min(total - 1, Math.max(0, Math.round(el.scrollLeft / (el.clientWidth || 1))));
        if (n !== at) setAt(n);
      }}>
        {lead > 0 && (
          <article className="wn-card wn-card--all" inert={at !== 0}>
            <div className="wn-scene"><div className="wn-stage"><ul className="wn-tiles" data-count={cards.length}>
              {cards.map(({ entry, feature }, n) => (
                <li key={`${entry.id}/${feature.title}`}><button type="button" className="wn-tile" onClick={() => go(n + lead)}><Icon name={feature.icon} /><span>{feature.short ?? feature.title}</span></button></li>
              ))}
            </ul></div></div>
            <div className="wn-card__text">
              {over(cards[0]!, 0)}
              <h2>{countLabel(cards.length, text)}</h2>
              <p>{intro ?? text.intro}</p>
            </div>
          </article>
        )}
        {cards.map((c, k) => {
          const { entry, feature } = c;
          const n = k + lead;
          const on = n === at;
          const seen = on ? playing : playing.left?.slide === n ? playing.left : undefined;
          return (
            <article key={`${entry.id}/${feature.title}`} className="wn-card" inert={!on}>
              <WhatsNewSceneView scene={feature.scene!} labels={feature.labels} icon={feature.icon} scenes={scenes} p={seen ? Math.min(seen.stage, 2) as Moment : reduced() ? 2 : 0} run={seen ? seen.run : -1} wait={!on || !arrived || playing.stage > 2} />
              <div className="wn-card__text">
                {over(c, n)}
                <h2>{feature.title}</h2>
                <p>{feature.text}{feature.more ? ` ${feature.more}` : ''}</p>
              </div>
            </article>
          );
        })}
      </div>
      <footer className="wn-cards__foot">
        {total > 1 && (
          <div className="wn-cards__dots">
            {Array.from({ length: total }, (_, n) => <button key={n} type="button" aria-label={fill(text.slide, { n: n + 1 })} aria-current={n === at ? 'true' : undefined} onClick={() => go(n)} />)}
          </div>
        )}
        {at > 0 && <Button className="wn-back" onClick={() => go(at - 1)}>{text.back}</Button>}
        <Button variant="ink" className="wn-go" onClick={next}>{last ? text.done : text.next}</Button>
        {!again && <p className="wn-cards__later">{text.later}</p>}
        <p className="ds-sr" aria-live="polite">{total > 1 ? `${place(at)}: ${at < lead ? countLabel(cards.length, text) : cards[at - lead]!.feature.title}` : ''}</p>
      </footer>
    </dialog>
  );
}
