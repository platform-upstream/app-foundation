// "What's new" in an app (app-foundation registry module `whats-new`): useWhatsNew (loads
// /whats-new.json, knows what this device has not seen, gives the dot for the More tab, a More
// tile or a sidebar entry), WhatsNewRow (the row at the top of the More sheet) and WhatsNewPage
// (the history). Built from the design module's parts; its few classes are in whats-new.css.
// Registry-owned: do not edit in an application.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Button, Disclosure, EmptyState, Group, Icon, IconChip, PageLayout, Row, Skeleton, SkeletonGroup, Status } from './Design.js';
import type { ShellBadge } from './DesignShell.js';
import { NavBadge } from './NavBadge.js';
import {
  badgeLabel, entryDate, entryLabel, firstVisit, fill, fixesSummary, loadSeen, markAllSeen, parseWhatsNew, saveSeen, unseenOf, whatsNewText,
  type WhatsNewDoc, type WhatsNewEntry, type WhatsNewLanguage, type WhatsNewSeen, type WhatsNewText,
} from './whats-new.js';

/** The icon of "What's new" in the More sheet, a tile or the sidebar. */
export const WHATS_NEW_ICON = 'gift';

interface StoreState {
  status: 'loading' | 'ready' | 'error';
  doc: WhatsNewDoc | null;
  seen: WhatsNewSeen | null;
}

interface Store {
  get: () => StoreState;
  subscribe: (fn: () => void) => () => void;
  load: () => void;
  markSeen: () => void;
}

const stores = new Map<string, Store>();

/** One store per app and address: the tab bar's dot and the page read the same state. */
function storeFor(app: string, url: string): Store {
  const key = `${app}\n${url}`;
  const known = stores.get(key);
  if (known) return known;
  let state: StoreState = { status: 'loading', doc: null, seen: null };
  let started = false;
  const subs = new Set<() => void>();
  const set = (next: StoreState) => { state = next; subs.forEach((fn) => fn()); };
  const store: Store = {
    get: () => state,
    subscribe: (fn) => { subs.add(fn); return () => subs.delete(fn); },
    load: () => {
      started = true;
      if (state.status !== 'loading') set({ ...state, status: state.doc ? state.status : 'loading' });
      fetch(url, { cache: 'no-store', credentials: 'same-origin', headers: { Accept: 'application/json' } })
        .then(async (res) => {
          // No file yet (404) is no error: the app simply has no entries.
          if (res.status === 404) return null;
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return parseWhatsNew(await res.json().catch(() => null));
        })
        .then((doc) => {
          const empty: WhatsNewDoc = { version: 1, language: 'de', entries: [] };
          const d = doc ?? empty;
          let seen = loadSeen(app);
          if (!seen) { seen = firstVisit(d); if (d.entries.length) saveSeen(app, seen); }
          set({ status: 'ready', doc: d, seen });
        })
        .catch(() => set({ ...state, status: state.doc ? 'ready' : 'error' }));
    },
    markSeen: () => {
      if (!state.doc) return;
      const seen = markAllSeen(state.doc);
      saveSeen(app, seen);
      set({ ...state, seen });
    },
  };
  // Started on first use, not at import: a page that never shows the dot never fetches.
  const subscribe = store.subscribe;
  store.subscribe = (fn) => { if (!started) store.load(); return subscribe(fn); };
  stores.set(key, store);
  return store;
}

export interface UseWhatsNewOptions {
  /** The app's id; the key of this device's "seen" record (`whats-new:<app>` in localStorage). */
  app: string;
  /** The app's name in "Neu in Touren". */
  name: string;
  /** Where the file is served (default `/whats-new.json`). */
  url?: string;
  /** The copy's language; default the file's `language`. An app with a language choice passes the
   *  person's language. */
  language?: WhatsNewLanguage;
  /** The app's own words for single strings. */
  text?: Partial<WhatsNewText>;
}

/** A link entry for a sheet that lists destinations (AppInfo `links`, a menu). */
export interface WhatsNewLink {
  label: string;
  icon: string;
  badge?: ShellBadge;
  onSelect: () => void;
}

export interface WhatsNewState {
  /** loading until the file has come (or turned out missing); error only when nothing came. */
  status: 'loading' | 'ready' | 'error';
  /** Every entry, newest first. */
  entries: WhatsNewEntry[];
  /** Entries with features this device has not seen, newest first. */
  unseen: WhatsNewEntry[];
  hasNew: boolean;
  /** The dot for TabBar `more.badge` or a MoreTile `badge`: accent, undefined when nothing is new. */
  badge: ShellBadge | undefined;
  /** The dot for a SidebarItem `dot`. */
  dot: { label: string; tone: 'accent' } | undefined;
  /** The app's name as passed. */
  name: string;
  language: WhatsNewLanguage;
  text: WhatsNewText;
  /** Every entry counts as seen on this device (WhatsNewPage calls it once it shows them). */
  markSeen: () => void;
  /** Fetches the file again (the error state's button). */
  reload: () => void;
  /** The entry for a list of destinations (AppInfo's `links`): label, icon, dot, action. */
  link: (onSelect: () => void) => WhatsNewLink;
}

/**
 * What is new in the app: the file, what this device has not seen, the dot. Call it once in the
 * shell (TabBar `more.badge`, MoreSheet `top`, the sidebar) and pass the result to WhatsNewRow and
 * WhatsNewPage. The file is fetched once per page load; the dot shows only for entries with
 * features, and on a device's first visit only for entries of the last 14 days.
 */
export function useWhatsNew({ app, name, url = '/whats-new.json', language, text: own }: UseWhatsNewOptions): WhatsNewState {
  const store = storeFor(app, url);
  const s = useSyncExternalStore(store.subscribe, store.get, store.get);
  const lang = language ?? s.doc?.language ?? 'de';
  const text = whatsNewText(lang, own);
  const entries = s.doc?.entries ?? [];
  const unseen = s.doc && s.seen ? unseenOf(s.doc, s.seen) : [];
  const label = unseen.length ? badgeLabel(unseen.length, text) : '';
  const badge: ShellBadge | undefined = unseen.length ? { count: unseen.length, label, dot: true, tone: 'accent' } : undefined;
  return {
    status: s.status,
    entries,
    unseen,
    hasNew: unseen.length > 0,
    badge,
    dot: unseen.length ? { label, tone: 'accent' } : undefined,
    name,
    language: lang,
    text,
    markSeen: store.markSeen,
    reload: store.load,
    link: (onSelect) => ({ label: text.title, icon: WHATS_NEW_ICON, ...(badge ? { badge } : {}), onSelect }),
  };
}

export interface WhatsNewRowProps {
  /** useWhatsNew's result. */
  state: WhatsNewState;
  /** Opens the history page (and closes the sheet). */
  onOpen: () => void;
}

/**
 * The row at the top of the More sheet (MoreSheet `top`), in a group of its own: "Neu in Touren"
 * with the newest unseen title, bold with the accent dot at its icon's top end corner (where a More
 * tile carries it, inside the row) while something is new; otherwise "Neuigkeiten"
 * with the date of the last update. Two lines or more in every state (the new title wraps instead
 * of being cut), so the row never jumps to one line while the sheet is open.
 */
export function WhatsNewRow({ state, onOpen }: WhatsNewRowProps) {
  const { text } = state;
  const newest = state.unseen[0] ?? state.entries[0];
  const lead = <IconChip icon={WHATS_NEW_ICON} color="accent" />;
  if (state.status === 'loading') {
    return <Group label={text.title}><Row title={text.title} subtitle={<Skeleton width="9rem" />} lead={lead} chevron onClick={onOpen} /></Group>;
  }
  if (state.hasNew) {
    return (
      <Group label={text.title}>
        <Row className="wn-row wn-row--new" title={fill(text.newIn, { app: state.name })} subtitle={state.unseen[0]!.title} subtitleWrap chevron onClick={onOpen}
          lead={<span className="nav-badge-anchor">{lead}{state.badge && <NavBadge count={state.badge.count} label={state.badge.label} dot tone="accent" />}</span>} />
      </Group>
    );
  }
  const sub = state.status === 'error' ? text.errorTitle : newest ? `${entryLabel(newest, text)} · ${entryDate(newest.date, state.language)}` : text.emptyTitle;
  return <Group label={text.title}><Row title={text.title} subtitle={sub} lead={lead} chevron onClick={onOpen} /></Group>;
}

export interface WhatsNewPageProps {
  /** useWhatsNew's result. */
  state: WhatsNewState;
  /** How many entries are shown (default all in the file; the CI keeps 90 days). */
  limit?: number;
}

/**
 * The history: one section per update (label and date, a title, up to four features with an
 * icon chip and one sentence, the fixes folded), newest first; entries new to this device carry
 * "Neu" until the page is mounted anew (a reload; an app that keeps its pages alive keeps the mark
 * for the session). Opening the page counts every entry as seen. The page's title is
 * the app's large title ("Neuigkeiten", `state.text.title`); a phone shows no timeline rail. The
 * page takes the shell's width and centring (PageLayout); an entry of fixes only lists them under
 * its title, an entry with features folds them (a neutral chip).
 */
export function WhatsNewPage({ state, limit }: WhatsNewPageProps) {
  const { text, status, markSeen } = state;
  // What was new when the page opened keeps its mark until the page is left.
  const fresh = useRef<Set<string> | null>(null);
  if (fresh.current === null && status === 'ready') fresh.current = new Set(state.unseen.map((e) => e.id));
  useEffect(() => { if (status === 'ready') markSeen(); }, [status, markSeen]);

  if (status === 'loading') {
    return (
      <PageLayout main={(
        <div className="wn-page" aria-busy="true">
          <div className="wn-entry">
            <div className="wn-entry__rail" aria-hidden="true"><span className="wn-entry__dot" /></div>
            <div className="wn-entry__body">
              <p className="wn-entry__over"><Skeleton width="8rem" /></p>
              <Skeleton variant="hero" width="70%" />
              <SkeletonGroup rows={3} label={text.loading} />
            </div>
          </div>
        </div>
      )} />
    );
  }
  if (status === 'error') {
    return <EmptyState icon="alert" title={text.errorTitle} text={text.errorText} action={<Button icon="refresh" onClick={state.reload}>{text.retry}</Button>} />;
  }
  if (!state.entries.length) return <EmptyState icon={WHATS_NEW_ICON} title={text.emptyTitle} text={text.emptyText} />;
  const shown = limit ? state.entries.slice(0, limit) : state.entries;
  // The page's width and centring are the shell's, as on every other page (PageLayout)
  return (
    <PageLayout main={(
      <div className="wn-page">
        {shown.map((e) => <WhatsNewEntryView key={e.id} entry={e} fresh={fresh.current?.has(e.id) ?? false} state={state} />)}
        {!limit && <p className="wn-page__end">{text.end}</p>}
      </div>
    )} />
  );
}

function WhatsNewEntryView({ entry, fresh, state }: { entry: WhatsNewEntry; fresh: boolean; state: WhatsNewState }) {
  const { text } = state;
  const id = `wn-${entry.id.replace(/[^\w-]/g, '')}`;
  return (
    <section className="wn-entry" aria-labelledby={id}>
      <div className="wn-entry__rail" aria-hidden="true"><span className="wn-entry__dot" data-fresh={fresh ? '' : undefined} /></div>
      <div className="wn-entry__body">
        <p className="wn-entry__over">
          <span>{entryLabel(entry, text)} · {entryDate(entry.date, state.language)}</span>
          {fresh && <Status tone="accent" pill>{text.fresh}</Status>}
        </p>
        <h2 id={id} className="wn-entry__title">{entry.title}</h2>
        {entry.features.length > 0 && (
          <Group label={text.features} className="wn-features">
            {entry.features.map((f) => (
              <Row key={f.title} title={f.title} subtitle={f.text} subtitleWrap wrap leadAlign="start" lead={<IconChip icon={f.icon} color="accent" />} />
            ))}
          </Group>
        )}
        {entry.fixes.length > 0 && <Fixes entry={entry} text={text} />}
      </div>
    </section>
  );
}

function Fixes({ entry, text }: { entry: WhatsNewEntry; text: WhatsNewText }) {
  const [open, setOpen] = useState(false);
  const toggle = useCallback((v: boolean) => setOpen(v), []);
  const list = <ul className="wn-fixes" aria-label={text.fixes}>{entry.fixes.map((f) => <li key={f.text}><Icon name="check" />{f.text}</li>)}</ul>;
  // A week of fixes only: the title already says so ("Kleine Korrekturen"), the list follows it
  // directly, without a second "Kleine Korrekturen" to open
  if (entry.features.length === 0) return list;
  // Beside features, folded; the chip neutral (red would mean an error)
  return (
    <Disclosure title={fixesSummary(entry.fixes.length, text)} icon={<IconChip icon="check" color="neutral" />} open={open} onToggle={toggle}>
      {list}
    </Disclosure>
  );
}
