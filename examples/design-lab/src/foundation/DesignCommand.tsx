// The command palette (app-foundation registry module `design`): one field that finds a page, runs
// an action and searches the app's content. Ranking, recent picks and the shortcut guard come from
// the module `palette` (palette.ts, shortcuts.ts); this file adds the sheet, the combobox and the
// rows. A file of its own, so an app that has no palette, or loads it on first use, pays nothing.
// Registry-owned: do not edit in an application; `frontend-registry check` fails on any change.
import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react';
import { BREAKPOINTS, resolveLength } from './design-core.js';
import { CloseButton, EmptyState, Icon, IconButton, IconChip, SkeletonGroup, TextAction, type ChipColor, type IconLike } from './Design.js';
import { pushRecent, rank, readRecents, score } from './palette.js';
import { openSheets } from './sheet.js';
import { createShortcutHandler, isApplePlatform } from './shortcuts.js';
import { useSheet, useSheetDrag } from './useSheet.js';

const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');

/** How long the typing rests before `search` is asked, in ms. */
export const COMMAND_SEARCH_DELAY = 160;

/** The palette's own words. German by default; pass another language, or single words, as `text`. */
export interface CommandText {
  /** The dialog's and the field's name for a screen reader. */
  title: string;
  /** The muted text in the empty field: what can be found here. */
  placeholder: string;
  close: string;
  clear: string;
  /** The heading over the last picks. */
  recent: string;
  /** Nothing matches the words. */
  noMatch: (query: string) => string;
  /** A line under it: what to try. */
  noMatchHint: string;
  /** The number of matches (spoken, and in the foot on a desktop). */
  count: (n: number) => string;
  /** While `search` or the app (`busy`) is loading. */
  searching: string;
  /** `search` failed. */
  failed: string;
  retry: string;
  /** The key hints in the foot on a desktop. */
  move: string;
  pick: string;
  dismiss: string;
  /** Read before a row's keys ("Kürzel g d"). */
  shortcut: string;
  /** Read after a link that opens a new tab. */
  newTab: string;
}

export const COMMAND_TEXT_DE: CommandText = {
  title: 'Suchen und springen',
  placeholder: 'Seite, Aktion oder Inhalt',
  close: 'Schliessen',
  clear: 'Suche leeren',
  recent: 'Zuletzt benutzt',
  noMatch: (query) => `Nichts gefunden für «${query}»`,
  noMatchHint: 'Versuche ein anderes oder kürzeres Wort.',
  count: (n) => (n === 1 ? '1 Treffer' : `${n} Treffer`),
  searching: 'Sucht …',
  failed: 'Die Suche antwortet nicht.',
  retry: 'Nochmals',
  move: 'wählen',
  pick: 'öffnen',
  dismiss: 'schliessen',
  shortcut: 'Kürzel',
  newTab: 'öffnet neuen Tab',
};

export interface CommandItem {
  /** Stable across sessions, unique in the palette ("page:/train"): the recent picks are kept by it. */
  id: string;
  /** What the row says; the words are matched against it first. */
  label: string;
  /** A muted second line (a section, a path, a date); it is searched too. */
  detail?: string;
  /** Other words the item is known by ("Rechnung" for "Belege"); searched, never shown. */
  aliases?: readonly string[];
  /** The icon at the start, in an IconChip. */
  icon?: IconLike;
  /** The icon chip's colour (default neutral). */
  color?: ChipColor;
  /** Instead of `icon`: a ready lead (an Avatar, a LogoTile, a PageLead). */
  lead?: ReactNode;
  /** A value at the row's end (an amount, a status). */
  end?: ReactNode;
  /** The keys that do the same, separated by spaces: "g d", "mod k" (mod is ⌘ on Apple, Ctrl
   *  elsewhere). Shown with a mouse only; the app binds them. */
  keys?: string;
  /** Makes the row a link: ⌘/Ctrl+click and ⌘/Ctrl+Enter open a new tab. */
  href?: string;
  /** With `href`: opens a new tab, marked with an arrow. */
  external?: boolean;
  /** An action. It runs once the palette has closed and the focus is back, so it may open a sheet
   *  or `confirmSheet`. With `href` it is called as the link is followed. */
  onSelect?: () => void;
  /** Listed only once something is typed (one row per job, tab, contract). */
  typedOnly?: boolean;
  /** `false` keeps it out of the recent picks ("Alle 42 Treffer zeigen"). */
  remember?: boolean;
}

export interface CommandGroup {
  /** The heading over the rows. */
  title?: string;
  /** The rows, in their order while nothing is typed. */
  items: readonly CommandItem[];
  /** At most so many rows once something is typed (the count still names them all). */
  limit?: number;
  /** `false`: the app has filtered and ordered the items for the words itself; they show as given.
   *  Default: the palette ranks them (exact, start, word start, alias …; ä = ae, ß = ss). */
  ranked?: boolean;
}

export interface CommandSheetProps {
  /** Shown or not; the app owns the state (or `useCommandSheet`). */
  open: boolean;
  /** Called on a pick, ×, Escape, a tap on the scrim or a drag down; set `open` to false there. */
  onClose: () => void;
  /** What the app knows at once: pages, actions, loaded content. Groups without a match are left out. */
  groups: readonly CommandGroup[];
  /** Asks the server for the words. Called once the typing rests; the last result stays until the
   *  next is there, an answer that comes too late is dropped (and its `signal` aborted). Its groups
   *  come after `groups`, in the server's order. */
  search?: (query: string, signal: AbortSignal) => Promise<readonly CommandGroup[]>;
  /** From how many letters `search` is asked (default 2). */
  searchMin?: number;
  /** The app is still loading what belongs in `groups` (its own query): the field shows it, and
   *  "Nichts gefunden" waits. Not needed with `search`. */
  busy?: boolean;
  /** Called with every change of the words, for groups the app builds from them. */
  onQueryChange?: (query: string) => void;
  /** The words the palette opens with. */
  defaultQuery?: string;
  /** `best`: the group with the best match first (default: the given order). Results of `search`
   *  always come last, so they never push away the row about to be picked. */
  order?: 'given' | 'best';
  /** Keeps the last picks in this browser under this localStorage key and lists them first while
   *  nothing is typed. Without it nothing is kept. */
  recentKey?: string;
  /** How many picks are kept (default 5). */
  recentMax?: number;
  /** A kept id that is in no group (a result of `search`): its row, or undefined to leave it out. */
  resolveRecent?: (id: string) => CommandItem | undefined;
  /** The router's way to an address inside the app; without it links load like any link. */
  onNavigate?: (href: string, item: CommandItem) => void;
  /** Words in another language or of the app's own; the rest stays German. */
  text?: Partial<CommandText>;
  className?: string;
}

interface Section { key: string; title?: string; items: readonly CommandItem[] }
interface Entry { key: string; item: CommandItem }

/** What the list shows for these words, and how many match in all. */
function arrange(words: string, recent: readonly CommandItem[], recentTitle: string, { groups, order }: Pick<CommandSheetProps, 'groups' | 'order'>, found: readonly CommandGroup[]): { sections: Section[]; total: number } {
  const section = (g: CommandGroup, key: string, items: readonly CommandItem[]): Section => ({ key, title: g.title, items });
  let sections: Section[];
  let total = 0;
  if (!words) {
    const taken = new Set(recent.map((i) => i.id));
    sections = [{ key: 'recent', title: recentTitle, items: recent }, ...groups.map((g, i) => section(g, `g${i}`, g.items.filter((it) => !it.typedOnly && !taken.has(it.id))))];
  } else {
    const cut = (g: CommandGroup, items: readonly CommandItem[]) => { total += items.length; return g.limit != null ? items.slice(0, g.limit) : items; };
    sections = groups.map((g, i) => section(g, `g${i}`, cut(g, g.ranked === false ? g.items : rank(g.items, words))));
    if (order === 'best') {
      const best = new Map(sections.map((s) => [s, s.items[0] ? score(s.items[0], words) : 0]));
      sections.sort((a, b) => Math.floor(best.get(b) ?? 0) - Math.floor(best.get(a) ?? 0));
    }
    sections.push(...found.map((g, i) => section(g, `s${i}`, cut(g, g.ranked === true ? rank(g.items, words) : g.items))));
  }
  return { sections: sections.filter((s) => s.items.length > 0), total };
}

const KEY_SIGNS: Record<string, string> = { up: '↑', down: '↓', enter: '↵', esc: 'Esc', shift: '⇧' };

/** Keys as small caps: "g d", "mod k". */
function Keys({ keys }: { keys: string }) {
  const sign = (k: string) => (k === 'mod' ? (isApplePlatform() ? '⌘' : 'Ctrl') : KEY_SIGNS[k] ?? (k.length === 1 ? k.toUpperCase() : k));
  return <>{keys.split(' ').filter(Boolean).map((k, i) => <kbd key={i} className="ds-kbd">{sign(k)}</kbd>)}</>;
}

function CommandOption({ id, item, active, t, onPick, onPoint }: { id: string; item: CommandItem; active: boolean; t: CommandText; onPick: (e: ReactMouseEvent) => void; onPoint: (e: ReactMouseEvent) => void }) {
  const lead = item.lead ?? (item.icon != null ? <IconChip icon={item.icon} color={item.color ?? 'neutral'} /> : null);
  const shared = {
    id, role: 'option', 'aria-selected': active, className: 'ds-command__option', onClick: onPick, onMouseMove: onPoint,
    // The field keeps the focus (and a phone its keyboard) while a row is pressed
    onMouseDown: (e: ReactMouseEvent) => e.preventDefault(),
  } as const;
  const inner = (
    <>
      {lead != null && <span className="ds-command__lead" aria-hidden="true">{lead}</span>}
      <span className="ds-command__text">
        <span className="ds-command__label">{item.label}</span>
        {item.detail && <span className="ds-command__detail">{item.detail}</span>}
      </span>
      {item.end != null && <span className="ds-command__end">{item.end}</span>}
      {item.external && item.href != null && <Icon name="arrowUpRight" size="sm" label={t.newTab} className="ds-command__out" />}
      {item.keys && <span className="ds-command__keys"><span className="ds-sr">{t.shortcut} </span><Keys keys={item.keys} /></span>}
    </>
  );
  return item.href != null
    ? <a {...shared} href={item.href} tabIndex={-1} draggable={false} target={item.external ? '_blank' : undefined} rel={item.external ? 'noopener noreferrer' : undefined}>{inner}</a>
    : <div {...shared}>{inner}</div>;
}

type BodyProps = Omit<CommandSheetProps, 'open' | 'className'> & { /** Runs once the dialog has closed. */ afterClose: (run: () => void) => void };

function CommandBody({ onClose, groups, search, searchMin = 2, busy, onQueryChange, defaultQuery = '', order = 'given', recentKey, recentMax = 5, resolveRecent, onNavigate, text, afterClose }: BodyProps) {
  const t: CommandText = { ...COMMAND_TEXT_DE, ...text };
  const uid = useId();
  const [query, setQuery] = useState(defaultQuery);
  const words = query.trim();
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement | null>(null);

  // The app's groups may depend on the words: tell it what the palette opened with
  const tell = useRef(onQueryChange);
  tell.current = onQueryChange;
  useEffect(() => { tell.current?.(defaultQuery); }, [defaultQuery]);

  // ---- Results from the server: the last ones stay until the next are there
  const ask = useRef(search);
  ask.current = search;
  const [found, setFound] = useState<readonly CommandGroup[]>([]);
  /** The words the shown results (or the failure) belong to. */
  const [answered, setAnswered] = useState('');
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const asks = search != null && words.length >= searchMin;
  useEffect(() => {
    setFailed(false);
    if (!asks) { setFound([]); setAnswered(''); setLoading(false); return undefined; }
    const control = new AbortController();
    const settle = (next: readonly CommandGroup[], bad: boolean) => {
      if (control.signal.aborted) return; // an older question: dropped
      setFound(next); setFailed(bad); setAnswered(words); setLoading(false);
    };
    const timer = setTimeout(() => {
      setLoading(true);
      new Promise<readonly CommandGroup[]>((resolve) => resolve(ask.current?.(words, control.signal) ?? [])).then((next) => settle(next, false), () => settle([], true));
    }, COMMAND_SEARCH_DELAY);
    return () => { clearTimeout(timer); control.abort(); };
  }, [words, asks, attempt]);
  const waiting = Boolean(busy) || (asks && answered !== words);
  const spinning = Boolean(busy) || (asks && loading);

  // ---- What the list shows
  const [recents] = useState(() => (recentKey ? readRecents(recentKey, { max: recentMax }) : []));
  const { sections, total } = useMemo(() => {
    const known = new Map(groups.flatMap((g) => g.items).map((i) => [i.id, i]));
    const recent = words ? [] : recents.map((id) => known.get(id) ?? resolveRecent?.(id)).filter((i): i is CommandItem => i != null);
    return arrange(words, recent, t.recent, { groups, order }, asks ? found : []);
  }, [words, recents, groups, order, asks, found, resolveRecent, t.recent]);
  const entries = useMemo<Entry[]>(() => sections.flatMap((s) => s.items.map((item) => ({ key: `${s.key}:${item.id}`, item }))), [sections]);

  // ---- The active row, by key: results that arrive never move the choice to another row. Without
  // a choice the first row is active (Enter takes it); with a finger only once something is typed.
  const [touch] = useState(() => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
  const [chosen, setChosen] = useState<string | null>(null);
  const at = entries.findIndex((e) => e.key === chosen);
  const active = at >= 0 ? at : entries.length && !(touch && !words) ? 0 : -1;
  const optionId = (i: number) => `${uid}-o${i}`;
  const byKeys = useRef(false);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    if (!byKeys.current || !list.current) return;
    if (active <= 0) list.current.scrollTop = 0; // the first heading too
    else list.current.querySelector('[role="option"][aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const change = (next: string) => {
    setQuery(next);
    setChosen(null);
    if (list.current) list.current.scrollTop = 0;
    onQueryChange?.(next);
  };

  const pick = (item: CommandItem, e: ReactMouseEvent) => {
    if (recentKey && item.remember !== false) pushRecent(recentKey, item.id, { max: recentMax });
    if (item.href == null) {
      if (item.onSelect) afterClose(item.onSelect);
      onClose();
      return;
    }
    item.onSelect?.();
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; // a new tab or window: the palette stays
    onClose();
    if (!item.external && onNavigate) { e.preventDefault(); onNavigate(item.href, item); }
  };

  const keys = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return; // Enter and arrows belong to the IME
    const last = entries.length - 1;
    if (e.altKey) return;
    let next: number;
    if (e.key === 'ArrowDown') next = active >= last ? 0 : active + 1;
    else if (e.key === 'ArrowUp') next = active <= 0 ? last : active - 1;
    else if (e.key === 'Home' && !query) next = 0;
    else if (e.key === 'End' && !query) next = last;
    else if (e.key === 'Enter') {
      e.preventDefault();
      // Results still shown for the words before: Enter takes one only if it was chosen
      if (asks && answered !== words && at < 0 && entries[active]?.key.startsWith('s')) return;
      // A real click on the row, so a link behaves like a link (⌘/Ctrl+Enter: a new tab)
      const row = active >= 0 ? document.getElementById(optionId(active)) : null;
      row?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, metaKey: e.metaKey, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey }));
      return;
    } else return;
    e.preventDefault();
    const entry = entries[next];
    if (!entry) return;
    byKeys.current = true;
    setChosen(entry.key);
  };

  /** Only a pointer that really moves takes the choice, not rows that scroll under a resting one. */
  const point = (key: string, e: ReactMouseEvent) => {
    const was = pointer.current;
    pointer.current = { x: e.clientX, y: e.clientY };
    if (!was || (was.x === e.clientX && was.y === e.clientY)) return;
    byKeys.current = false;
    if (entries[active]?.key !== key) setChosen(key);
  };

  // `autofocus` as an attribute (React's autoFocus sets none): showModal focuses the field itself,
  // within the tap, so a phone brings up the keyboard
  const field = useCallback((el: HTMLInputElement | null) => { input.current = el; el?.setAttribute('autofocus', ''); }, []);

  const none = entries.length === 0;
  const status = spinning ? t.searching : words && !waiting ? (none && !failed ? t.noMatch(words) : t.count(total)) : '';
  let index = -1;
  return (
    <>
      <div className="ds-command__head">
        <label className="ds-command__field">
          <Icon name={spinning ? 'loader' : 'search'} className={cx('ds-command__glyph', spinning && 'ds-command__glyph--busy')} />
          <input ref={field} type="text" role="combobox" aria-label={t.title} aria-expanded={!none} aria-controls={none ? undefined : `${uid}-list`} aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? optionId(active) : undefined} placeholder={t.placeholder} value={query}
            enterKeyHint="go" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false}
            onChange={(e) => change(e.target.value)} onKeyDown={keys} />
        </label>
        <IconButton icon="xCircle" label={t.clear} size="sm" className="ds-command__clear" data-empty={query === '' ? '' : undefined} onClick={() => { change(''); input.current?.focus(); }} />
        <CloseButton label={t.close} onClick={onClose} />
      </div>
      <div className="ds-command__body">
        {failed && <p className="ds-command__failed" role="alert"><Icon name="alert" size="sm" /><span>{t.failed}</span><TextAction inline onClick={() => { setAnswered(''); setAttempt((n) => n + 1); input.current?.focus(); }}>{t.retry}</TextAction></p>}
        {none && (waiting ? <div className="ds-command__wait" aria-hidden="true"><SkeletonGroup rows={4} label={t.searching} /></div> : !failed && words !== '' && <EmptyState icon="search" title={t.noMatch(words)} text={t.noMatchHint} />)}
        <div ref={list} id={`${uid}-list`} role="listbox" aria-label={t.title} className="ds-command__list" hidden={none}>
          {sections.map((s) => (
            <div key={s.key} role="group" aria-labelledby={s.title != null ? `${uid}-${s.key}` : undefined} className="ds-command__section">
              {s.title != null && <div id={`${uid}-${s.key}`} role="presentation" className="ds-command__title">{s.title}</div>}
              <div role="presentation" className="ds-command__box">
                {s.items.map((item) => {
                  const i = ++index;
                  const key = `${s.key}:${item.id}`;
                  return <CommandOption key={key} id={optionId(i)} item={item} active={i === active} t={t} onPick={(e) => pick(item, e)} onPoint={(e) => point(key, e)} />;
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="ds-command__foot" aria-hidden="true">
        <span>{status}</span>
        <span className="ds-command__hint"><Keys keys="up down" />{t.move}</span>
        <span className="ds-command__hint"><Keys keys="enter" />{t.pick}</span>
        <span className="ds-command__hint"><Keys keys="esc" />{t.dismiss}</span>
      </div>
      <div className="ds-sr" role="status">{status}</div>
    </>
  );
}

/**
 * The command palette: one field for every page, action and content of the app. A tall sheet with
 * the field on top on a phone, a dialog of one fixed height from 744, so nothing jumps while the
 * matches change. The field is a combobox over a grouped list box: ↓ ↑ move (and wrap), Enter
 * picks, Escape closes, and a screen reader hears the active row. Open it with `useCommandSheet`.
 */
export function CommandSheet({ open, onClose, className, ...body }: CommandSheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const t: CommandText = { ...COMMAND_TEXT_DE, ...body.text };
  // The content lives while the palette is open and until the <dialog> has closed; every opening
  // starts afresh (its key)
  const [life, setLife] = useState({ open: false, live: false, n: 0 });
  if (open !== life.open) setLife({ open, live: true, n: life.n + (open ? 1 : 0) });
  const after = useRef<(() => void) | null>(null);
  const flush = () => { const run = after.current; after.current = null; run?.(); };
  const below = useState(() => (typeof document === 'undefined' ? undefined : resolveLength('--ds-bp-tablet') || BREAKPOINTS.tablet))[0];
  useSheet(ref, open, onClose);
  useSheetDrag(ref, { onClose, below });
  useEffect(() => {
    const dialog = ref.current;
    if (open || !dialog) return undefined;
    // useSheet has closed the dialog by now, or it slides out and says so; the focus is back then
    const closed = () => { setLife((l) => (l.open || !l.live ? l : { ...l, live: false })); flush(); };
    if (!dialog.open) { closed(); return undefined; }
    dialog.addEventListener('close', closed, { once: true });
    return () => dialog.removeEventListener('close', closed);
  }, [open]);
  // An app that unmounts the palette as it closes: the picked action still runs
  useEffect(() => flush, []);
  return (
    <dialog ref={ref} className={cx('ds-sheet ds-sheet--tall ds-command', className)} data-sheet="" aria-label={t.title}>
      <div className="ds-sheet__grab" data-sheet-handle="" aria-hidden="true"><span /></div>
      {life.live && <CommandBody key={life.n} {...body} onClose={onClose} afterClose={(run) => { after.current = run; }} />}
    </dialog>
  );
}

export interface UseCommandSheetOptions {
  /** `/` opens it too, outside a text field (default false). */
  slash?: boolean;
  /** `false`: no keys here; the app's own shortcut list opens it (default true). */
  shortcut?: boolean;
}

/**
 * The palette's open state and its keys: ⌘K (Ctrl+K elsewhere) opens and closes it, also while
 * typing in a field, never during IME input and never over another open sheet.
 *
 *   const palette = useCommandSheet({ slash: true });
 *   <HeadButton label="Suchen" icon="search" onClick={() => palette.show()} />
 *   <CommandSheet {...palette.sheet} groups={groups} onNavigate={navigate} />
 */
export function useCommandSheet({ slash = false, shortcut = true }: UseCommandSheetOptions = {}): { open: boolean; show: (query?: string) => void; close: () => void; sheet: Pick<CommandSheetProps, 'open' | 'onClose' | 'defaultQuery'> } {
  const [state, setState] = useState({ open: false, query: '' });
  const now = useRef(state.open);
  now.current = state.open;
  const show = useCallback((query = '') => setState({ open: true, query }), []);
  const close = useCallback(() => setState((s) => ({ ...s, open: false })), []);
  useEffect(() => {
    if (!shortcut) return undefined;
    let held = false;
    const handle = createShortcutHandler({
      primaryInDialog: true,
      primary: {
        k: () => {
          if (held) return true; // the key held down: taken, but no flicker
          if (now.current) { close(); return true; }
          if (openSheets().length > 0 || document.querySelector('[aria-modal="true"]')) return false;
          show();
          return true;
        },
      },
      keys: slash ? { '/': () => show() } : {},
    });
    const down = (e: KeyboardEvent) => { held = e.repeat; if (handle(e)) e.preventDefault(); };
    addEventListener('keydown', down);
    return () => removeEventListener('keydown', down);
  }, [shortcut, slash, show, close]);
  return { open: state.open, show, close, sheet: { open: state.open, onClose: close, defaultQuery: state.query } };
}
