// "What's new" in an app (app-foundation registry module `whats-new`): the file format of
// /whats-new.json, its parser, the per-device records (seen, cards shown) and the copy (de, en). No React; the
// hook and the history page are in WhatsNew.tsx. Registry-owned: do not edit in an application.
//
// The file is written by the platform's CI (commits since the cursor → filtered → summarised by a
// model → checked without the model), one entry per week for an app that delivers every push, one
// per release for a versioned app. A person may edit an entry; `edited: true` keeps the CI off it.

export type WhatsNewLanguage = 'de' | 'en';

/** The built-in pictures (WhatsNewScenes.tsx), one per kind of feature. */
export const WHATS_NEW_SCENES = [
  'line', 'bars', 'waterfall', 'flow', 'forecast', 'parts', 'list', 'reorder', 'steps', 'search', 'filter', 'folder',
  'document', 'unlock', 'photo', 'calendar', 'notice', 'chat', 'refresh', 'colors', 'profile', 'columns', 'route',
  'slider', 'compare', 'sound', 'scan', 'meters', 'together',
] as const;
export type WhatsNewScene = (typeof WHATS_NEW_SCENES)[number];

/** One bullet of a card: an icon, one or two bold words and the words that carry on from them. */
export interface WhatsNewPoint { icon: string; lead: string; text: string }

/** One new feature: an icon of the design module's set, a noun phrase and one sentence of use. */
export interface WhatsNewFeature {
  icon: string;
  title: string;
  text: string;
  /** The picture of its card: a name of WHATS_NEW_SCENES or of the app's own `scenes`. Only a
   *  feature worth a card carries one; without it the line stands in the history alone. */
  scene?: string;
  /** Up to five short words of the app inside the picture. */
  labels?: string[];
  /** The feature in one word, under its icon on the overview ("Depot"); default the title. */
  short?: string;
  /** Three short sentences that run along with the picture: what one does, what happens, what one
   *  has from it. Without them the card takes its points, then its sentence. */
  steps?: string[];
  /** Two to four bullets: the steps of a card that has none of its own. */
  points?: WhatsNewPoint[];
  /** Short hashes of the commits the line comes from (the CI's check; not shown). They also tell a
   *  card this device has shown from a new one when the CI rewrites a week. */
  from?: string[];
}

/** One fix, one short line. */
export interface WhatsNewFix {
  text: string;
  from?: string[];
}

export interface WhatsNewEntry {
  /** Stable key of the entry: `2026-W51` (a week) or `v1.4.0` (a release). */
  id: string;
  /** Day of the last delivery in the entry, `YYYY-MM-DD`. */
  date: string;
  /** A release's version (`1.4.0`); without it the entry is a week. */
  version?: string;
  /** Raised by the CI whenever the features of the entry change (a week grows): it is new again. */
  rev?: number;
  /** The update in a few words ("Grundriss mit Möbeln und schnellere Fotos"). */
  title: string;
  features: WhatsNewFeature[];
  fixes: WhatsNewFix[];
  /** A person changed the text: the CI never rewrites the entry. */
  edited?: boolean;
  /** Full hashes of the commits behind the entry (the CI's merge of a week; not shown). */
  commits?: string[];
}

export interface WhatsNewIntro { text: string; cards: string[] }

export interface WhatsNewDoc {
  version: 1;
  /** The app's UI language; the copy around the entries follows it unless the app says otherwise. */
  language: WhatsNewLanguage;
  /** Newest first. */
  entries: WhatsNewEntry[];
  /** The sentence of the overview, written for exactly these cards (their titles); any other set of
   *  cards gets the general one. */
  intro?: WhatsNewIntro;
  /** The last commit the CI has looked at (not shown). */
  cursor?: string;
}

/** The moments of a picture, and the steps beside it. */
export const STEPS = 3;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const str = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const pointsOf = (v: unknown): WhatsNewPoint[] => (Array.isArray(v) ? v : [])
  .filter((p): p is WhatsNewPoint => !!p && typeof p === 'object' && str(p.icon) && str(p.lead) && str(p.text))
  .slice(0, 4).map(({ icon, lead, text }) => ({ icon, lead, text }));
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter(str) : []);

/**
 * Reads /whats-new.json leniently: a broken entry or line is dropped, never the whole file; null
 * when it is no such file at all (the SPA's index.html, a 404 page, another version). Entries come
 * back newest first.
 */
export function parseWhatsNew(raw: unknown): WhatsNewDoc | null {
  if (!raw || typeof raw !== 'object') return null;
  const doc = raw as Record<string, unknown>;
  if (doc.version !== 1 || !Array.isArray(doc.entries)) return null;
  const entries: WhatsNewEntry[] = [];
  for (const e of doc.entries as unknown[]) {
    if (!e || typeof e !== 'object') continue;
    const r = e as Record<string, unknown>;
    if (!str(r.id) || !str(r.date) || !DATE.test(r.date) || !str(r.title)) continue;
    const features = (Array.isArray(r.features) ? r.features : [])
      .filter((f): f is Record<string, unknown> => !!f && typeof f === 'object')
      .filter((f) => str(f.icon) && str(f.title) && str(f.text))
      .map((f) => {
        const labels = strings(f.labels).slice(0, 5);
        const points = pointsOf(f.points);
        const from = strings(f.from);
        const steps = strings(f.steps).slice(0, STEPS);
        return {
          icon: f.icon as string, title: f.title as string, text: f.text as string,
          ...(str(f.scene) ? { scene: f.scene, ...(labels.length ? { labels } : {}), ...(points.length > 1 ? { points } : {}), ...(steps.length > 1 ? { steps } : {}), ...(str(f.short) ? { short: f.short } : {}) } : {}),
          ...(from.length ? { from } : {}),
        };
      });
    const fixes = (Array.isArray(r.fixes) ? r.fixes : [])
      .map((f) => (typeof f === 'string' ? { text: f } : f && typeof f === 'object' ? { text: (f as Record<string, unknown>).text } : null))
      .filter((f): f is WhatsNewFix => !!f && str(f.text));
    if (!features.length && !fixes.length) continue;
    entries.push({
      id: r.id,
      date: r.date,
      ...(str(r.version) ? { version: r.version } : {}),
      rev: typeof r.rev === 'number' && r.rev > 0 ? Math.floor(r.rev) : 1,
      title: r.title,
      features,
      fixes,
    });
  }
  entries.sort((a, b) => (a.date === b.date ? b.id.localeCompare(a.id) : b.date.localeCompare(a.date)));
  const intro = doc.intro && typeof doc.intro === 'object' ? doc.intro as Record<string, unknown> : {};
  return { version: 1, language: doc.language === 'en' ? 'en' : 'de', entries, ...(str(intro.text) && strings(intro.cards).length ? { intro: { text: intro.text, cards: strings(intro.cards) } } : {}) };
}

/** The record of seen entries on this device: entry id → the rev seen. */
export interface WhatsNewSeen {
  seen: Record<string, number>;
}

/** Entries at most this old count as new on a device's first visit; older ones as seen. */
export const FRESH_DAYS = 14;

const DAY = 86_400_000;
const dayOf = (date: string) => Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10));

/**
 * The record of a device that has never been here: everything older than FRESH_DAYS counts as
 * seen, so the dot shows only for a recent update, never for the whole history.
 */
export function firstVisit(doc: WhatsNewDoc, now: Date = new Date()): WhatsNewSeen {
  const seen: Record<string, number> = {};
  for (const e of doc.entries) if (now.getTime() - dayOf(e.date) > FRESH_DAYS * DAY) seen[e.id] = e.rev ?? 1;
  return { seen };
}

/** Entries with features not seen in their current rev, newest first. Fix-only entries never count. */
export function unseenOf(doc: WhatsNewDoc, record: WhatsNewSeen): WhatsNewEntry[] {
  return doc.entries.filter((e) => e.features.length > 0 && (record.seen[e.id] ?? 0) < (e.rev ?? 1));
}

/** How much a record keeps: the newest marks, far more than a file holds (90 days). */
const KEPT = 400;

/** The record with every entry of the file seen as well. What `before` knows stays: a window that
 *  still holds an older file must not make a newer entry new again. */
export function markAllSeen(doc: WhatsNewDoc, before?: WhatsNewSeen | null): WhatsNewSeen {
  const seen = { ...before?.seen };
  for (const e of doc.entries) seen[e.id] = Math.max(seen[e.id] ?? 0, e.rev ?? 1);
  return { seen: Object.fromEntries(Object.entries(seen).slice(-KEPT)) };
}

/** The localStorage key of an app's record. */
export const storageKey = (app: string) => `whats-new:${app}`;

/** Reads an app's record; null on a first visit, an unreadable value or without storage. */
export function loadSeen(app: string, storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): WhatsNewSeen | null {
  try {
    const raw = storage?.getItem(storageKey(app));
    if (!raw) return null;
    const v = JSON.parse(raw) as { seen?: unknown };
    if (!v || typeof v.seen !== 'object' || v.seen === null) return null;
    const seen: Record<string, number> = {};
    for (const [id, rev] of Object.entries(v.seen as Record<string, unknown>)) if (typeof rev === 'number') seen[id] = rev;
    return { seen };
  } catch {
    return null;
  }
}

/** Stores an app's record (private mode, a full quota: the dot simply comes back next time). */
export function saveSeen(app: string, record: WhatsNewSeen, storage: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage): void {
  try {
    storage?.setItem(storageKey(app), JSON.stringify(record));
  } catch {
    /* not stored */
  }
}

// ---------------------------------------------------------------- cards

/** One card of the overlay: a feature with a picture, and its entry. */
export interface WhatsNewCard { entry: WhatsNewEntry; feature: WhatsNewFeature }

/** At most this many cards open by themselves; the rest is in the history. */
export const MAX_CARDS = 5;

/** The features of these entries that have a card, in their order. */
export function cardsOf(entries: WhatsNewEntry[]): WhatsNewCard[] {
  return entries.flatMap((entry) => entry.features.filter((f) => f.scene).map((feature) => ({ entry, feature })));
}

/** The sentences that run along with a card's picture: its own steps, else its points, else its one
 *  sentence. */
export function stepsOf(feature: WhatsNewFeature): string[] {
  if (feature.steps?.length) return feature.steps;
  if (feature.points?.length) return feature.points.slice(0, STEPS).map((p) => `${p.lead} ${p.text}`);
  return [feature.text];
}

/** The overview's own sentence when it was written for exactly these cards. */
export function introFor(cards: WhatsNewCard[], intro: WhatsNewIntro | undefined): string | undefined {
  const titles = new Set(cards.map((c) => c.feature.title));
  return intro && intro.cards.length === titles.size && intro.cards.every((t) => titles.has(t)) ? intro.text : undefined;
}

/** What this device has shown by itself: the cards' keys and the day of the last time. */
export interface WhatsNewShown { keys: string[]; day?: string }

/** The keys of a card: its commits, or entry and title for a line written by hand. A week the CI
 *  writes again keeps its commits, so a card shown on Monday does not come again on Wednesday. */
export function cardKeys({ entry, feature }: WhatsNewCard): string[] {
  return feature.from?.length ? feature.from : [`${entry.id}/${feature.title}`];
}

/** The local day as `YYYY-MM-DD`. */
export const localDay = (now: Date = new Date()): string => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

/**
 * The cards that may open by themselves now: of entries this device has not seen, none it has
 * shown before, nothing a second time on the same day. A device that has never shown a card gets
 * the newest ones whatever their age: the first time introduces what the app has learnt lately.
 */
export function dueCards(doc: WhatsNewDoc, seen: WhatsNewSeen, shown: WhatsNewShown, now: Date = new Date()): WhatsNewCard[] {
  if (shown.day === localDay(now)) return [];
  const known = new Set(shown.keys);
  const first = !shown.day && !shown.keys.length;
  return cardsOf(first ? doc.entries : unseenOf(doc, seen)).filter((c) => !cardKeys(c).some((k) => known.has(k))).slice(0, MAX_CARDS);
}

/** The record once these cards have been shown (or the history read); `day` only when they opened
 *  by themselves. */
export function markShown(cards: WhatsNewCard[], shown: WhatsNewShown, day = shown.day): WhatsNewShown {
  return { keys: [...new Set([...shown.keys, ...cards.flatMap(cardKeys)])].slice(-KEPT), ...(day ? { day } : {}) };
}

/** The localStorage key of the cards this device has shown. Named after the walk-through with steps:
 *  a device that knew only the plain cards of before (`whats-new-cards:`) sees the newest ones once more. */
export const cardsKey = (app: string) => `whats-new-steps:${app}`;

export function loadShown(app: string, storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): WhatsNewShown {
  try {
    const v = JSON.parse(storage?.getItem(cardsKey(app)) ?? 'null') as { keys?: unknown; day?: unknown } | null;
    return { keys: strings(v?.keys), ...(str(v?.day) ? { day: v.day } : {}) };
  } catch {
    return { keys: [] };
  }
}

/** Stores it; false without storage: then nothing opens by itself, or it would on every visit. */
export function saveShown(app: string, shown: WhatsNewShown, storage: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage): boolean {
  try {
    if (!storage) return false;
    storage.setItem(cardsKey(app), JSON.stringify(shown));
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------- copy

const DE = {
  title: 'Neuigkeiten',
  newIn: 'Neu in {app}',
  fresh: 'Neu',
  features: 'Neuerungen',
  fixes: 'Korrekturen',
  fixesOne: '1 kleine Korrektur',
  fixesMany: '{n} kleine Korrekturen',
  week: 'Woche {n}',
  version: 'Version {v}',
  badgeOne: '1 Update mit Neuerungen',
  badgeMany: '{n} Updates mit Neuerungen',
  loading: 'Neuigkeiten werden geladen',
  errorTitle: 'Konnte nicht laden',
  errorText: 'Die Neuigkeiten kommen gerade nicht an.',
  retry: 'Erneut versuchen',
  emptyTitle: 'Noch keine Neuigkeiten',
  emptyText: 'Nach dem nächsten Update steht hier, was neu ist.',
  end: 'Neuigkeiten der letzten 90 Tage',
  next: 'Weiter',
  back: 'Zurück',
  done: 'Fertig',
  close: 'Schliessen',
  again: 'Nochmal ansehen',
  position: '{n} von {total}',
  slide: 'Folie {n}',
  count: '{n} Dinge sind neu',
  counts: '|Eine Sache ist neu|Zwei Dinge sind neu|Drei Dinge sind neu|Vier Dinge sind neu|Fünf Dinge sind neu',
  intro: 'Tippe auf ein Thema oder geh mit „Weiter“ eins nach dem anderen durch.',
  later: 'Jederzeit wieder unter „Neuigkeiten“.',
};

export type WhatsNewText = typeof DE;

const EN: WhatsNewText = {
  title: "What's new",
  newIn: 'New in {app}',
  fresh: 'New',
  features: 'New features',
  fixes: 'Fixes',
  fixesOne: '1 small fix',
  fixesMany: '{n} small fixes',
  week: 'Week {n}',
  version: 'Version {v}',
  badgeOne: '1 update with new features',
  badgeMany: '{n} updates with new features',
  loading: "Loading what's new",
  errorTitle: 'Could not load',
  errorText: "What's new is not coming through right now.",
  retry: 'Try again',
  emptyTitle: 'Nothing new yet',
  emptyText: 'After the next update, this page shows what is new.',
  end: 'Updates of the last 90 days',
  next: 'Next',
  back: 'Back',
  done: 'Done',
  close: 'Close',
  again: 'Watch again',
  position: '{n} of {total}',
  slide: 'Slide {n}',
  count: '{n} things are new',
  counts: '|One thing is new|Two things are new|Three things are new|Four things are new|Five things are new',
  intro: 'Tap a topic, or go through them one by one with “Next”.',
  later: 'Here again any time under “What\'s new”.',
};

/** The two languages' copy, for tests. */
export const whatsNewLanguages: Record<WhatsNewLanguage, WhatsNewText> = { de: DE, en: EN };

/** The module's copy in a language, with the app's overrides. */
export function whatsNewText(lang: WhatsNewLanguage = 'de', overrides: Partial<WhatsNewText> = {}): WhatsNewText {
  return { ...(lang === 'en' ? EN : DE), ...overrides };
}

/** Fills {name}-style placeholders. */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (all, key: string) => (key in vars ? String(vars[key]) : all));
}

/** ISO week number of a `YYYY-MM-DD` day. */
export function isoWeek(date: string): number {
  const d = new Date(dayOf(date));
  d.setUTCDate(d.getUTCDate() + 3 - ((d.getUTCDay() + 6) % 7)); // the Thursday of its week
  const jan1 = Date.UTC(d.getUTCFullYear(), 0, 1);
  return Math.ceil(((d.getTime() - jan1) / DAY + 1) / 7);
}

/** "Version 1.4" (a release; a .0 patch is left out) or "Woche 51" (a week). */
export function entryLabel(entry: Pick<WhatsNewEntry, 'version' | 'date' | 'id'>, text: WhatsNewText): string {
  if (entry.version) return fill(text.version, { v: entry.version.replace(/^v/, '').replace(/^(\d+\.\d+)\.0$/, '$1') });
  const m = /-W(\d{1,2})/.exec(entry.id);
  return fill(text.week, { n: m ? Number(m[1]) : isoWeek(entry.date) });
}

/** "18. Dezember" (Swiss German) or "18 December"; with the year when it is not this year's. */
export function entryDate(date: string, lang: WhatsNewLanguage, now: Date = new Date()): string {
  const d = new Date(dayOf(date));
  const year = d.getUTCFullYear() !== now.getFullYear();
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'de-CH', { day: 'numeric', month: 'long', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC' }).format(d);
}

/** The spoken text of the dot ("2 Updates mit Neuerungen"). */
export function badgeLabel(count: number, text: WhatsNewText): string {
  return count === 1 ? text.badgeOne : fill(text.badgeMany, { n: count });
}

/** "Drei Dinge sind neu". */
export function countLabel(count: number, text: WhatsNewText): string {
  return text.counts.split('|')[count] || fill(text.count, { n: count });
}

/** "3 kleine Korrekturen". */
export function fixesSummary(count: number, text: WhatsNewText): string {
  return count === 1 ? text.fixesOne : fill(text.fixesMany, { n: count });
}
