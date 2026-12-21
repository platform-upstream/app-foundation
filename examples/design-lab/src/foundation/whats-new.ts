// "What's new" in an app (app-foundation registry module `whats-new`): the file format of
// /whats-new.json, its parser, the per-device "seen" record and the copy (de, en). No React; the
// hook and the history page are in WhatsNew.tsx. Registry-owned: do not edit in an application.
//
// The file is written by the platform's CI (commits since the cursor → filtered → summarised by a
// model → checked without the model), one entry per week for an app that delivers every push, one
// per release for a versioned app. A person may edit an entry; `edited: true` keeps the CI off it.

export type WhatsNewLanguage = 'de' | 'en';

/** One new feature: an icon of the design module's set, a noun phrase and one sentence of use. */
export interface WhatsNewFeature {
  icon: string;
  title: string;
  text: string;
  /** Short hashes of the commits the line comes from (the CI's check; not shown). */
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

export interface WhatsNewDoc {
  version: 1;
  /** The app's UI language; the copy around the entries follows it unless the app says otherwise. */
  language: WhatsNewLanguage;
  /** Newest first. */
  entries: WhatsNewEntry[];
  /** The last commit the CI has looked at (not shown). */
  cursor?: string;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const str = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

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
      .map((f) => ({ icon: f.icon as string, title: f.title as string, text: f.text as string }));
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
  return { version: 1, language: doc.language === 'en' ? 'en' : 'de', entries };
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

/** The record with every entry of the file seen; ids no longer in the file are dropped. */
export function markAllSeen(doc: WhatsNewDoc): WhatsNewSeen {
  return { seen: Object.fromEntries(doc.entries.map((e) => [e.id, e.rev ?? 1])) };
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

/** "3 kleine Korrekturen". */
export function fixesSummary(count: number, text: WhatsNewText): string {
  return count === 1 ? text.fixesOne : fill(text.fixesMany, { n: count });
}
