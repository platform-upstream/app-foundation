// The signed-in person, their settings and the language (app-foundation registry module `profile`).
// Registry-owned: do not edit in an application. The backend is the Go package `profile` mounted at
// /api/me. Wrap the app in <ProfileProvider messages={…}>; use useT() for every visible string.
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Avatar as DsAvatar, Banner, Button, LookPicker, Row, SettingRow, SettingsGroup, SettingsPage } from './Design.js';
import { applyLook, lookDefault, LOOK_STEPS, LOOK_STORAGE, type LookKey } from './design-core.js';
import { useSheetHandOff, type ShellBadge } from './DesignShell.js';
import { NavBadge } from './NavBadge.js';

export type Language = 'de' | 'en';

export interface Space { kind: 'person' | 'family'; id: string }

export interface Profile {
  id: string;
  name: string;
  group: string;
  email: string;
  role: string;
  kid: boolean;
  /** App-relative photo URL, '' without one (show initials). */
  photo: string;
  actor?: { id: string; name: string; role: string };
  spaces: Space[];
  settings: Settings;
  /** When the session's Access assertion expires (RFC 3339), when the server knows it (AppInfo
   *  shows it as "Gültig bis"). */
  sessionExpires?: string;
}

export interface Settings {
  /** '' follows the browser. */
  language: '' | Language;
  /** The app's own settings. */
  extra: Record<string, unknown>;
}

/** An app's strings: one dictionary per language, same keys. English is the fallback. */
export type Messages = Record<Language, Record<string, string>>;

/** Strings of this module; the app's own messages may override them. */
const OWN: Messages = {
  en: {
    'profile.settings': 'Settings',
    'profile.language': 'Language',
    'profile.language.browser': 'Browser default',
    'profile.close': 'Close',
    'profile.save': 'Save',
    'profile.saving': 'Saving…',
    'profile.saved': 'Saved',
    'profile.actingFor': 'acting for {name}',
    'profile.signedIn': 'Signed in',
    'profile.role.owner': 'Owner',
    'profile.role.member': 'Member',
    'profile.role.viewer': 'Viewer',
    'profile.spaces': 'Your data',
    'profile.space.own': 'Your own',
    'profile.space.family': 'Shared with family {id}',
    'profile.menu': 'Menu',
    'profile.theme': 'Mode',
    'profile.appearance': 'Appearance',
    'profile.shape': 'Corners',
    'profile.shape.sharp': 'Square',
    'profile.shape.medium': 'Tight',
    'profile.shape.soft': 'Soft',
    'profile.shape.round': 'Round',
    'profile.shape.rounder': 'Very round',
    'profile.elevation': 'Shadows',
    'profile.elevation.flat': 'Off',
    'profile.elevation.raised': 'Subtle',
    'profile.elevation.medium': 'Medium',
    'profile.elevation.deep': 'Deep',
    'profile.elevation.floating': 'Float\u00ading',
    'profile.look.default': 'Default: {step}',
    'profile.theme.auto': 'Auto',
    'profile.theme.light': 'Light',
    'profile.theme.dark': 'Dark',
    'profile.back': 'Back',
    'profile.saveFailed': 'Not saved: {error}',
    'profile.lang.auto': 'Auto',
    'profile.account': 'Account',
    'profile.logout': 'Sign out',
    'profile.general': 'General',
    'profile.loadFailed': 'Your profile could not be loaded.',
    'profile.retry': 'Try again',
    'profile.loading': 'Loading the profile',
  },
  de: {
    'profile.settings': 'Einstellungen',
    'profile.language': 'Sprache',
    'profile.language.browser': 'Wie im Browser',
    'profile.close': 'Schliessen',
    'profile.save': 'Speichern',
    'profile.saving': 'Speichert…',
    'profile.saved': 'Gespeichert',
    'profile.actingFor': 'für {name}',
    'profile.signedIn': 'Angemeldet',
    'profile.role.owner': 'Besitzer',
    'profile.role.member': 'Mitglied',
    'profile.role.viewer': 'Leser',
    'profile.spaces': 'Deine Daten',
    'profile.space.own': 'Deine eigenen',
    'profile.space.family': 'Geteilt mit Familie {id}',
    'profile.menu': 'Menü',
    'profile.theme': 'Erscheinungsbild',
    'profile.appearance': 'Darstellung',
    'profile.shape': 'Rundung',
    'profile.shape.sharp': 'Eckig',
    'profile.shape.medium': 'Knapp',
    'profile.shape.soft': 'Weich',
    'profile.shape.round': 'Rund',
    'profile.shape.rounder': 'Sehr rund',
    'profile.elevation': 'Schatten',
    'profile.elevation.flat': 'Aus',
    'profile.elevation.raised': 'Leise',
    'profile.elevation.medium': 'Mittel',
    'profile.elevation.deep': 'Tief',
    'profile.elevation.floating': 'Schwe\u00adbend',
    'profile.look.default': 'Standard: {step}',
    'profile.theme.auto': 'Auto',
    'profile.theme.light': 'Hell',
    'profile.theme.dark': 'Dunkel',
    'profile.back': 'Zurück',
    'profile.saveFailed': 'Nicht gespeichert: {error}',
    'profile.lang.auto': 'Auto',
    'profile.account': 'Konto',
    'profile.logout': 'Abmelden',
    'profile.general': 'Allgemein',
    'profile.loadFailed': 'Dein Profil konnte nicht geladen werden.',
    'profile.retry': 'Erneut versuchen',
    'profile.loading': 'Profil wird geladen',
  },
};

/** The browser's language if supported, else English. */
export function browserLanguage(langs: readonly string[] = typeof navigator === 'undefined' ? [] : navigator.languages ?? [navigator.language]): Language {
  for (const l of langs) {
    const base = l.toLowerCase().split('-')[0];
    if (base === 'de' || base === 'en') return base;
  }
  return 'en';
}

/** Looks a key up in the language, then English, then shows the key; {name} placeholders are filled. */
export function translate(messages: Messages, lang: Language, key: string, vars?: Record<string, string | number>): string {
  let s = messages[lang]?.[key] ?? messages.en?.[key] ?? OWN[lang][key] ?? OWN.en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

const LOCAL_KEY = 'profile.language';

const THEME_KEY = 'profile.theme';

/** The person's appearance choice (settings.extra.theme); 'auto' follows the system. */
export type Theme = 'auto' | 'light' | 'dark';

function asTheme(v: unknown): Theme { return v === 'light' || v === 'dark' ? v : 'auto'; }

function systemDark(): boolean {
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches;
}

/** The app's default while the person has not chosen: <html data-theme> in index.html, which
 *  profile-theme.js keeps in data-theme-default ("system" is auto); else auto. */
function themeDefault(): Theme {
  return typeof document === 'undefined' ? 'auto' : asTheme(document.documentElement.dataset.themeDefault);
}

function storedTheme(): string | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage.getItem(THEME_KEY);
  } catch {
    return null; // storage blocked
  }
}

interface Ctx {
  profile: Profile | undefined;
  error: string;
  lang: Language;
  t: (key: string, vars?: Record<string, string | number>) => string;
  saveSettings: (s: Settings) => Promise<void>;
  /** Saves at once, shown before the server answers (reverted if it fails). */
  updateSettings: (patch: { language?: '' | Language; extra?: Record<string, unknown> }) => Promise<void>;
  /** Number and date formatting for the language (de-CH / en-GB). */
  locale: string;
  /** Where /api/me is mounted. */
  base: string;
  /** The app offers light and dark (ProfileProvider themes). */
  themes: boolean;
  theme: Theme;
  /** The app pins its language (ProfileProvider language): no language choice on /settings. */
  languageFixed: boolean;
  /** Loads /api/me again (after an error). */
  reload: () => void;
}

const ProfileContext = createContext<Ctx | null>(null);

/** Loads /api/me once and provides the profile, the language and t(). The language is the person's
 *  setting, else the browser's; it is cached locally so the first paint is already right.
 *  language: an app in one language pins it ("de"): the person's setting and the browser are not
 *  read, and /settings shows no language choice.
 *  themes: the app has a dark look; <html data-theme="light|dark"> then follows the person's choice
 *  (settings.extra.theme, else the app's default from index.html, else the system), and the
 *  settings offer it. Without themes there is no appearance choice, and a choice stored while the
 *  app still offered one is dropped (the app's <html data-theme> holds). A `?theme=` override that
 *  profile-theme.js took from the address (data-theme-forced) holds for the page.
 *  profile-theme.js sets color-scheme from data-theme. */
export function ProfileProvider({ messages, children, base = '/api/me', themes = false, language }: { messages: Messages; children: ReactNode; base?: string; themes?: boolean; language?: Language }) {
  const [profile, setProfile] = useState<Profile>();
  const [error, setError] = useState('');
  const [stored, setStored] = useState<'' | Language>(() => {
    const v = typeof localStorage === 'undefined' ? '' : localStorage.getItem(LOCAL_KEY);
    return v === 'de' || v === 'en' ? v : '';
  });

  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => { setError(''); setAttempt((n) => n + 1); }, []);
  useEffect(() => {
    let live = true;
    fetch(base, { credentials: 'same-origin', redirect: 'manual', headers: { Accept: 'application/json' } })
      .then(async (r) => {
        if (r.type === 'opaqueredirect') { location.reload(); return; }
        if (!r.ok) throw new Error(`profile ${r.status}`);
        const p = (await r.json()) as Profile;
        if (!live) return;
        p.settings ??= { language: '', extra: {} };
        p.settings.extra ??= {};
        setProfile(p);
        setStored(p.settings.language);
        localStorage.setItem(LOCAL_KEY, p.settings.language);
      })
      .catch((e: unknown) => live && setError(e instanceof Error ? e.message : String(e)));
    return () => { live = false; };
  }, [base, attempt]);

  const lang = language ?? (stored || browserLanguage());
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  // The person's choice (stored locally for profile-theme.js, the server's settings win once
  // loaded); without one the app's default, and nothing is stored, so the next first paint uses
  // the default again. color-scheme is profile-theme.js's: it follows data-theme.
  const [chosen, setChosen] = useState(() => storedTheme() !== null);
  const [theme, setTheme] = useState<Theme>(() => { const s = storedTheme(); return s === null ? themeDefault() : asTheme(s); });
  useEffect(() => {
    if (!profile) return;
    const v = profile.settings.extra.theme;
    setChosen(v !== undefined);
    setTheme(v === undefined ? themeDefault() : asTheme(v));
  }, [profile]);
  useEffect(() => {
    const root = document.documentElement;
    if (!themes) {
      // No appearance choice: a choice stored while the app offered one goes, the app's default
      // (index.html) comes back
      if (storedTheme() === null) return;
      try { localStorage.removeItem(THEME_KEY); } catch { /* storage blocked */ }
      const preset = root.dataset.themeDefault;
      if (preset && !root.dataset.themeForced) root.dataset.theme = preset;
      return;
    }
    try {
      if (chosen) localStorage.setItem(THEME_KEY, theme);
      else localStorage.removeItem(THEME_KEY);
    } catch {
      // storage blocked: the choice lasts for this page
    }
    // A ?theme= override from the address (profile-theme.js) holds for this page: previews and
    // screenshots show what they ask for
    const forced = root.dataset.themeForced;
    const shown: Theme = forced === 'light' || forced === 'dark' ? forced : forced ? 'auto' : theme;
    const apply = () => {
      const dark = shown === 'dark' || (shown === 'auto' && systemDark());
      root.dataset.theme = dark ? 'dark' : 'light';
    };
    apply();
    if (shown !== 'auto' || typeof matchMedia === 'undefined') return;
    const mq = matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [themes, theme, chosen]);

  const saveSettings = useCallback(async (s: Settings) => {
    const r = await fetch(`${base}/settings`, {
      method: 'PUT', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(s),
    });
    if (!r.ok) {
      const body = (await r.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || `settings ${r.status}`);
    }
    const saved = (await r.json()) as Settings;
    setStored(saved.language);
    localStorage.setItem(LOCAL_KEY, saved.language);
    setProfile((p) => (p ? { ...p, settings: saved } : p));
  }, [base]);

  const updateSettings = useCallback(async (patch: { language?: '' | Language; extra?: Record<string, unknown> }) => {
    const before = profile;
    if (!before) return;
    const next: Settings = {
      language: patch.language ?? before.settings.language,
      extra: { ...before.settings.extra, ...patch.extra },
    };
    setProfile({ ...before, settings: next });
    if (patch.language !== undefined) setStored(patch.language);
    try {
      await saveSettings(next);
    } catch (e) {
      setProfile(before);
      setStored(before.settings.language);
      throw e;
    }
  }, [profile, saveSettings]);

  const value = useMemo<Ctx>(() => ({
    profile, error, lang, saveSettings, updateSettings, base, themes, theme, languageFixed: language != null, locale: lang === 'de' ? 'de-CH' : 'en-GB', reload,
    t: (key, vars) => translate(messages, lang, key, vars),
  }), [profile, error, lang, saveSettings, updateSettings, base, themes, theme, language, messages, reload]);
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

function useCtx(): Ctx {
  const c = useContext(ProfileContext);
  if (!c) throw new Error('profile: wrap the app in <ProfileProvider>');
  return c;
}

/** t() for the current language. */
export function useT() { return useCtx().t; }
export function useLanguage() { const c = useCtx(); return { lang: c.lang, locale: c.locale }; }
export function useProfile() { const c = useCtx(); return { profile: c.profile, error: c.error, saveSettings: c.saveSettings, updateSettings: c.updateSettings, reload: c.reload }; }
/** The app's own setting key (settings.extra), with a fallback until the profile has loaded. */
export function useSetting<T>(key: string, fallback: T): T {
  const v = useCtx().profile?.settings.extra[key];
  return v === undefined ? fallback : (v as T);
}
export function useTheme() { const c = useCtx(); return { theme: c.theme, enabled: c.themes }; }

type LookSteps = { [K in LookKey]: (typeof LOOK_STEPS)[K][number] };

function storedLook<K extends LookKey>(key: K): LookSteps[K] | null {
  try {
    const v = typeof localStorage === 'undefined' ? null : localStorage.getItem(LOOK_STORAGE[key]);
    return v != null && (LOOK_STEPS[key] as readonly string[]).includes(v) ? (v as LookSteps[K]) : null;
  } catch {
    return null; // storage blocked
  }
}

/** The person's radii and shadow on this device (F164): what the page shows (`look`), the app's
 *  own steps (`defaults`: the brand's preset, else the module's) and `choose`, which applies a step
 *  at once and keeps it in localStorage (profile.shape, profile.elevation: per origin, so per app
 *  and device) for profile-theme.js, which sets it before the first paint. Choosing the app's own
 *  step removes the choice: the person follows the app again. Without the profile provider. */
export function useLook() {
  const [chosen, setChosen] = useState<{ [K in LookKey]: LookSteps[K] | null }>(() => ({ shape: storedLook('shape'), elevation: storedLook('elevation') }));
  const defaults = useMemo(() => ({
    shape: (typeof document === 'undefined' ? LOOK_STEPS.shape[1] : lookDefault('shape')) as LookSteps['shape'],
    elevation: (typeof document === 'undefined' ? LOOK_STEPS.elevation[0] : lookDefault('elevation')) as LookSteps['elevation'],
  }), []);
  const choose = useCallback(<K extends LookKey>(key: K, value: LookSteps[K]) => {
    const own = value === defaults[key] ? null : value;
    try {
      if (own) localStorage.setItem(LOOK_STORAGE[key], own);
      else localStorage.removeItem(LOOK_STORAGE[key]);
    } catch {
      // storage blocked: the choice lasts for this page
    }
    applyLook({ [key]: own ?? undefined });
    setChosen((c) => ({ ...c, [key]: own }));
  }, [defaults]);
  const look = { shape: chosen.shape ?? defaults.shape, elevation: chosen.elevation ?? defaults.elevation };
  return { look, defaults, choose };
}

/** The settings entries of "Darstellung" for radii and shadow (F164): the steps side by side as
 *  pictures, the app's own step named in the head. ProfileSettings shows them; an app that builds
 *  its own settings page puts this into a SettingsGroup. */
export function LookSettings() {
  const { t } = useCtx();
  const { look, defaults, choose } = useLook();
  const keys: LookKey[] = ['shape', 'elevation'];
  return (
    <>
      {keys.map((key) => (
        <LookPicker key={key} kind={key} label={t(`profile.${key}`)} value={look[key]}
          options={(LOOK_STEPS[key] as readonly string[]).map((v) => ({ value: v, label: t(`profile.${key}.${v}`) }))}
          onChange={(v) => choose(key, v as never)}
          action={<span className="pf-look-default">{t('profile.look.default', { step: t(`profile.${key}.${defaults[key]}`) })}</span>} />
      ))}
    </>
  );
}

export function initials(name: string): string {
  const w = name.trim().split(/\s+/).filter(Boolean);
  return ((w.length > 1 ? w[0]![0]! + w[w.length - 1]![0]! : (w[0] ?? '?').slice(0, 2))).toUpperCase();
}

export function Avatar({ name, photo, size = 36 }: { name: string; photo: string; size?: number }) {
  const [broken, setBroken] = useState(false);
  if (photo && !broken) {
    return <img className="pf-avatar" src={photo} alt="" width={size} height={size} style={{ width: size, height: size }} onError={() => setBroken(true)} />;
  }
  return <span className="pf-avatar pf-initials" style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }} aria-hidden="true">{initials(name)}</span>;
}

/**
 * The accessible name of the profile button. The full card names itself through its visible text
 * (name and role, after a visually hidden `what`), so it needs no label. The compact one shows
 * only the photo or the initials: its label is `what: name`, plus the initials when they are what
 * is on screen, since an accessible name must contain the visible text (WCAG 2.5.3, axe
 * label-content-name-mismatch).
 */
export function profileButtonLabel(what: string, person: { name: string; photo: string }, compact: boolean, badge?: Pick<ShellBadge, 'count' | 'label'>): string | undefined {
  if (!compact) return undefined;
  // The badge's words after the name (the label replaces the content, so its own name is not read)
  const mark = badge && badge.count > 0 ? `, ${badge.label}` : '';
  return `${what}: ${person.name}${person.photo ? '' : `, ${initials(person.name)}`}${mark}`;
}

/** Bottom left of the sidebar (desktop) and the top bar (phones, compact): photo, name, role. A
 *  click opens the settings. */
export function ProfileCard({ compact = false, onOpen }: { compact?: boolean; onOpen: () => void }) {
  const { profile } = useProfile();
  const t = useT();
  // While the profile loads the card keeps its room (compact too: the head does not shift)
  if (!profile) return <div className={`pf-card pf-loading${compact ? ' pf-compact' : ''}`} aria-hidden="true" />;
  const sub = profile.actor ? t('profile.actingFor', { name: profile.name }) : t(`profile.role.${profile.role}`);
  const shown = profile.actor ? { name: profile.actor.name, photo: '' } : profile;
  return (
    <button type="button" className={`pf-card${compact ? ' pf-compact' : ''}`} onClick={onOpen} aria-label={profileButtonLabel(t('profile.settings'), shown, compact)}>
      <Avatar name={shown.name} photo={shown.photo} size={compact ? 32 : 36} />
      {!compact && (
        <span className="pf-text">
          <span className="pf-sr">{t('profile.settings')}: </span>
          <b>{shown.name}</b>
          <span>{sub}</span>
        </span>
      )}
      {!compact && <svg className="pf-gear" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>}
    </button>
  );
}

/** The settings dialog: the profile from directory, the language, and the app's own fields
 *  (children get the draft of extra and a setter). */
export function SettingsSheet({ open, onClose, children }: {
  open: boolean;
  onClose: () => void;
  children?: (extra: Record<string, unknown>, set: (key: string, value: unknown) => void) => ReactNode;
}) {
  const { profile, saveSettings } = useProfile();
  const t = useT();
  const [draft, setDraft] = useState<Settings>({ language: '', extra: {} });
  const [state, setState] = useState<'' | 'saving' | 'saved' | string>('');
  useEffect(() => { if (open && profile) { setDraft(structuredClone(profile.settings)); setState(''); } }, [open, profile]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open || !profile) return null;
  const save = async () => {
    setState('saving');
    try { await saveSettings(draft); setState('saved'); setTimeout(onClose, 400); } catch (e) { setState(e instanceof Error ? e.message : String(e)); }
  };
  const langs: { id: '' | Language; label: string }[] = [
    { id: '', label: t('profile.language.browser') }, { id: 'de', label: 'Deutsch' }, { id: 'en', label: 'English' },
  ];
  return (
    <div className="pf-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="pf-sheet" role="dialog" aria-modal="true" aria-labelledby="pf-title">
        <div className="pf-head">
          <Avatar name={profile.name} photo={profile.photo} size={56} />
          <div className="pf-who">
            <h2 id="pf-title">{profile.name}</h2>
            <span>{profile.email || t(`profile.role.${profile.role}`)}</span>
          </div>
          <button type="button" className="pf-x" onClick={onClose} aria-label={t('profile.close')}>×</button>
        </div>
        <fieldset className="pf-field">
          <legend>{t('profile.language')}</legend>
          <div className="pf-seg" role="radiogroup" aria-label={t('profile.language')}>
            {langs.map((l) => (
              <button key={l.id || 'browser'} type="button" role="radio" aria-checked={draft.language === l.id}
                className={draft.language === l.id ? 'on' : ''} onClick={() => setDraft({ ...draft, language: l.id })}>{l.label}</button>
            ))}
          </div>
        </fieldset>
        {children?.(draft.extra, (key, value) => setDraft((d) => ({ ...d, extra: { ...d.extra, [key]: value } })))}
        {profile.spaces.length > 1 && (
          <div className="pf-field">
            <span className="pf-label">{t('profile.spaces')}</span>
            <ul className="pf-spaces">
              {profile.spaces.map((s) => <li key={s.kind + s.id}>{s.kind === 'person' ? t('profile.space.own') : t('profile.space.family', { id: s.id })}</li>)}
            </ul>
          </div>
        )}
        <div className="pf-actions">
          {state && state !== 'saving' && state !== 'saved' && <span className="pf-error" role="alert">{state}</span>}
          <button type="button" className="pf-btn" onClick={onClose}>{t('profile.close')}</button>
          <button type="button" className="pf-btn pf-pri" disabled={state === 'saving'} onClick={() => void save()}>
            {state === 'saving' ? t('profile.saving') : state === 'saved' ? t('profile.saved') : t('profile.save')}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// The menu: the person, at most two quick switches, the way to the settings page and the account.
// Language, appearance and the app's own settings live on the settings page (ProfileSettings).

export type MenuItem =
  /** A switch stored in settings.extra[key]. */
  | { kind: 'toggle'; key: string; label: string; hint?: string; default?: boolean }
  /** One of a few values, stored in settings.extra[key]. */
  | { kind: 'choice'; key: string; label: string; options: { value: string; label: string }[]; default?: string }
  /** Runs something in the app; the menu closes unless keepOpen. */
  | { kind: 'action'; label: string; hint?: string; icon?: ReactNode; onSelect: () => void; disabled?: boolean; keepOpen?: boolean }
  /** Opens a page (in the app, or elsewhere with external). `onFollow` runs (awaited) before the
   *  browser follows it (the module's sign-out entry uses it for `onLogout`). */
  | { kind: 'link'; label: string; href: string; hint?: string; icon?: ReactNode; external?: boolean; onFollow?: () => void | Promise<void> }
  /** A fact about the person in this app. */
  | { kind: 'info'; label: string; value: ReactNode; icon?: ReactNode };

export interface MenuSection { title?: string; items: MenuItem[] }

function Glyph({ d, size = 18 }: { d: ReactNode; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;
}
const GEAR = <><circle cx="12" cy="12" r="3" /><path d="M9.67 4.14a2.34 2.34 0 0 1 4.66 0 2.34 2.34 0 0 0 3.32 1.91 2.34 2.34 0 0 1 2.33 4.04 2.34 2.34 0 0 0 0 3.82 2.34 2.34 0 0 1-2.33 4.04 2.34 2.34 0 0 0-3.32 1.91 2.34 2.34 0 0 1-4.66 0 2.34 2.34 0 0 0-3.32-1.91 2.34 2.34 0 0 1-2.33-4.04 2.34 2.34 0 0 0 0-3.82 2.34 2.34 0 0 1 2.33-4.04 2.34 2.34 0 0 0 3.32-1.91" /></>;

function Segmented<V extends string>({ label, value, options, onChange }: { label: string; value: V; options: { value: V; label: string }[]; onChange: (v: V) => void }) {
  return (
    <div className="pf-row pf-row-stack">
      <span className="pf-row-label">{label}</span>
      <div className="pf-seg" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button key={o.value || 'auto'} type="button" role="radio" aria-checked={value === o.value}
            className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>{o.label}</button>
        ))}
      </div>
    </div>
  );
}

type Patch = { language?: '' | Language; extra?: Record<string, unknown> };

/** Whether the page shown is `href` (a path, or a hash route "#/settings"): re-read on Back and
 *  Forward, hash changes, the Navigation API's entry changes and every render. */
function useAt(href: string): boolean {
  const [, bump] = useState(0);
  useEffect(() => {
    const again = () => bump((n) => n + 1);
    addEventListener('popstate', again);
    addEventListener('hashchange', again);
    const nav = (globalThis as { navigation?: EventTarget }).navigation;
    nav?.addEventListener('currententrychange', again);
    return () => { removeEventListener('popstate', again); removeEventListener('hashchange', again); nav?.removeEventListener('currententrychange', again); };
  }, []);
  if (typeof location === 'undefined') return false;
  try {
    const want = new URL(href, location.href);
    const path = (p: string) => p.replace(/\/+$/, '') || '/';
    if (want.hash) return want.hash === location.hash && path(want.pathname) === path(location.pathname);
    return path(want.pathname) === path(location.pathname) && (!want.search || want.search === location.search);
  } catch {
    return false;
  }
}

/** Follows the sign-out link after the app's own clean-up (onLogout: clear a query cache, local
 *  storage, the worker's shell cache); a failing clean-up does not keep the person signed in. */
function logoutClick(href: string, onLogout?: () => void | Promise<void>) {
  return (e: { preventDefault: () => void }) => {
    if (!onLogout) return;
    e.preventDefault();
    void Promise.resolve().then(onLogout).catch(() => undefined).then(() => { location.assign(href); });
  };
}

export interface ProfileMenuProps {
  /** The app's settings page (default `/settings`): language, appearance and the app's own
   *  settings live there (ProfileSettings). */
  settings?: string;
  /** Opens the settings page with the app's router (the link's default is then prevented). */
  onSettings?: () => void;
  /** Up to two switches or choices that are changed often (more are left out). Without them the
   *  profile button goes straight to the settings page (no menu). */
  quick?: MenuItem[];
  /** The account: the directory profile and other entries; sign out comes from `logoutHref`. */
  account?: MenuItem[];
  /** "Sign out" at the end of the account entries (default `/cdn-cgi/access/logout`, the access
   *  proxy's logout); left out when `account` already links there or has an entry of that name,
   *  `false` for none. With it the
   *  card always opens the menu (Settings and Sign out). */
  logoutHref?: string | false;
  /** Runs before the sign-out link is followed (async: awaited): the app clears what the browser
   *  keeps of the person (query cache, local storage, the worker's caches). */
  onLogout?: () => void | Promise<void>;
  /** Gone: the menu shows no sections. They go to `ProfileSettings sections` (or SettingRows) on
   *  /settings; passing them here is a type error and logs one, so no setting disappears unseen. */
  sections?: never;
  compact?: boolean;
  /** @deprecated The other-apps launcher is gone; ignored. */
  apps?: boolean;
  /** Opens with the menu shown (tests, the lab). */
  defaultOpen?: boolean;
  /** At the menu's end, under the account: the app's versions line (`<AppInfo name="…" />` from
   *  the design module). A tap there closes the menu and opens "Über diese App" on the top level
   *  (the design module's useSheetHost); closing it returns the focus to the profile button. */
  foot?: ReactNode;
  /** A dot or count on the photo, as on a tab or a head button (ShellBadge, the same NavBadge):
   *  for an app without a More tab, what is new or waits in the menu ("Neuigkeiten"). Its tone is
   *  accent unless `tone` says otherwise (danger for an error or a warning); `label` is spoken
   *  with the button's name. Nothing shows at count 0.
   *
   *    <ProfileMenu compact foot={…} badge={whatsNew.badge} />
   */
  badge?: ShellBadge;
}

/** The photo with the badge at its top end corner (ShellBadge; accent unless it sets a tone). */
function BadgedAvatar({ name, photo, size, badge }: { name: string; photo: string; size: number; badge?: ShellBadge }) {
  if (!badge || !(badge.count > 0)) return <Avatar name={name} photo={photo} size={size} />;
  return (
    <span className="nav-badge-anchor pf-badge-anchor">
      <Avatar name={name} photo={photo} size={size} />
      <NavBadge count={badge.count} label={badge.label} dot={badge.dot} tone={badge.tone ?? 'accent'} />
    </span>
  );
}

const LOGOUT_GLYPH = <><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" /><path d="M10 16l-4-4 4-4M6 12h10" /></>;

/** The account entries with "Sign out" at the end (unless an entry already links there or has
 *  that name, or logoutHref is false). */
function withLogout(own: MenuItem[], logoutHref: string | false | undefined, onLogout: (() => void | Promise<void>) | undefined, label: string): MenuItem[] {
  if (logoutHref === false || logoutHref == null || own.some((it) => (it.kind === 'link' && it.href === logoutHref) || it.label === label)) return own;
  return [...own, { kind: 'link', label, href: logoutHref, icon: <Glyph d={LOGOUT_GLYPH} />, onFollow: onLogout }];
}

/** The profile card: bottom left in the sidebar (photo, name, role), compact (the photo alone) in
 *  the phone's top bar. A click opens the slim menu (the person, quick switches, Settings, the
 *  account); a second click closes it. Under 700px the menu is a bottom sheet, above it 360 wide
 *  beside the card. Sign out is always there (`logoutHref`), so the card opens the menu; only
 *  with `logoutHref={false}` and no other entries does it link to the settings page directly. It shows the directory photo, the initials only without one. */
export function ProfileMenu({ settings = '/settings', onSettings, quick = [], account: own = [], logoutHref = '/cdn-cgi/access/logout', onLogout, compact = false, defaultOpen = false, foot, badge, ...rest }: ProfileMenuProps) {
  const c = useCtx();
  const account = withLogout(own, logoutHref, onLogout, c.t('profile.logout'));
  const legacy = (rest as { sections?: unknown[] }).sections;
  useEffect(() => {
    if (legacy?.length) console.error('profile: ProfileMenu sections are not shown any more; move them to ProfileSettings sections on the settings page');
  }, [legacy]);
  const here = useAt(settings);
  const { profile, updateSettings, t } = c;
  const [open, setOpen] = useState(defaultOpen);
  const [err, setErr] = useState('');
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDialogElement>(null);
  const [place, setPlace] = useState<CSSProperties>({});
  const openedBy = useRef<'key' | 'pointer'>('pointer');

  // The panel is a modal <dialog> (top layer: nothing of the shell lies over it, the page behind
  // is inert) in <body> (no sidebar overflow or header stacking clips it); on wide screens
  // it is placed beside the card: above it from the sidebar, below it from the top bar.
  useLayoutEffect(() => {
    if (!open) return;
    const at = () => {
      const r = trigger.current?.getBoundingClientRect();
      if (!r || innerWidth < 700) { setPlace({}); return; }
      const width = Math.min(360, innerWidth - 16);
      const left = Math.max(8, Math.min(compact ? r.right - width : r.left, innerWidth - width - 8));
      setPlace(compact ? { left, top: r.bottom + 8, width } : { left, bottom: innerHeight - r.top + 8, width });
    };
    at();
    addEventListener('resize', at);
    return () => removeEventListener('resize', at);
  }, [open, compact]);

  const close = useCallback((focus = true) => {
    setOpen(false);
    if (focus) trigger.current?.focus();
  }, []);
  // A sheet opened from the menu (AppInfo in `foot`) closes it and opens on the top level; the
  // focus returns to the profile button when that sheet closes
  const closeQuiet = useCallback(() => close(false), [close]);
  const { provide, layer } = useSheetHandOff(closeQuiet, trigger);
  useEffect(() => {
    const dialog = panel.current;
    if (!open || !dialog) return;
    setErr('');
    // jsdom has no showModal: the dialog is opened by its attribute (tests see the same menu)
    if (!dialog.open) { if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', ''); }
    // Opened by a keyboard: the first entry takes the focus (and shows its ring). Opened by a tap
    // or a click: the menu itself takes it, without a ring, and Tab goes on to the first entry.
    const first = dialog.querySelector<HTMLElement>('button, a[href]');
    if (openedBy.current === 'key' && first) first.focus({ preventScroll: true });
    else dialog.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
    // Escape closes; a click outside the panel (on the backdrop, also where the card is: a second
    // click on the card) closes
    const onCancel = (e: Event) => { e.preventDefault(); close(); };
    const onClick = (e: MouseEvent) => {
      const r = dialog.getBoundingClientRect();
      if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) close(false);
    };
    dialog.addEventListener('cancel', onCancel);
    dialog.addEventListener('click', onClick);
    return () => { dialog.removeEventListener('cancel', onCancel); dialog.removeEventListener('click', onClick); if (dialog.open) { if (typeof dialog.close === 'function') dialog.close(); else dialog.removeAttribute('open'); } };
  }, [open, close, profile]);

  // While the profile loads the card keeps its room (compact too: the head does not shift)
  if (!profile) return <div className={`pf-card pf-loading${compact ? ' pf-compact' : ''}`} aria-hidden="true" />;
  const save = (patch: Patch) => {
    setErr('');
    updateSettings(patch).catch((e: unknown) => setErr(t('profile.saveFailed', { error: e instanceof Error ? e.message : String(e) })));
  };
  const shown = profile.actor ? { name: profile.actor.name, photo: '' } : profile;
  const sub = profile.actor ? t('profile.actingFor', { name: profile.name }) : t(`profile.role.${profile.role}`);
  const extra = profile.settings.extra;
  const toSettings = (e: { preventDefault: () => void }) => {
    if (!onSettings) return;
    e.preventDefault();
    onSettings();
  };

  // Nothing to switch quickly and no account entries (logoutHref={false}): the card is the way to
  // the settings page
  if (quick.length === 0 && account.length === 0) {
    return (
      <div className={`pf-menu-wrap${compact ? ' pf-compact-wrap' : ''}`}>
        <a href={settings} className={`pf-card${compact ? ' pf-compact' : ''}`} onClick={(e) => { toSettings(e); }} aria-label={profileButtonLabel(t('profile.settings'), shown, compact, badge)} aria-current={here ? 'page' : undefined}>
          <BadgedAvatar name={shown.name} photo={shown.photo} size={compact ? 32 : 36} badge={badge} />
          {!compact && <span className="pf-text"><span className="pf-sr">{t('profile.settings')}: </span><b>{shown.name}</b><span>{sub}</span></span>}
          {!compact && <span className="pf-chev" aria-hidden="true"><Glyph d={<path d="M9 6l6 6-6 6" />} size={16} /></span>}
        </a>
      </div>
    );
  }

  return (
    <div ref={wrap} className={`pf-menu-wrap${compact ? ' pf-compact-wrap' : ''}`}>
      <button ref={trigger} type="button" className={`pf-card${compact ? ' pf-compact' : ''}${open ? ' pf-open' : ''}`}
        aria-haspopup="dialog" aria-expanded={open} aria-label={profileButtonLabel(t('profile.menu'), shown, compact, badge)} onClick={(e) => { openedBy.current = e.detail === 0 ? 'key' : 'pointer'; setOpen((o) => !o); }}>
        <BadgedAvatar name={shown.name} photo={shown.photo} size={compact ? 32 : 36} badge={badge} />
        {!compact && <span className="pf-text"><span className="pf-sr">{t('profile.menu')}: </span><b>{shown.name}</b><span>{sub}</span></span>}
        {!compact && <span className="pf-chev" aria-hidden="true"><Glyph d={<path d="M8 10l4-4 4 4M8 14l4 4 4-4" />} size={16} /></span>}
      </button>
      {open && createPortal(
        <>
          <dialog ref={panel} className={`pf-menu ${compact ? 'pf-down' : 'pf-up'}`} style={place} aria-label={t('profile.menu')} tabIndex={-1}>
            <div className="pf-grab" aria-hidden="true" />
            <div className="pf-menu-head">
              <Avatar name={shown.name} photo={shown.photo} size={48} />
              <div className="pf-who">
                <b>{shown.name}</b>
                <span>{sub}</span>
                {!profile.actor && profile.email && <span>{profile.email}</span>}
              </div>
            </div>
            {quick.length > 0 && (
              <div className="pf-group">
                {quick.slice(0, 2).map((it, j) => <Item key={j} item={it} extra={extra} save={save} close={close} />)}
              </div>
            )}
            <div className="pf-group">
              <a className="pf-item" href={settings} onClick={(e) => { toSettings(e); close(false); }}>
                <span className="pf-item-ic"><Glyph d={GEAR} /></span>
                <span className="pf-item-text"><span>{t('profile.settings')}</span></span>
                <span className="pf-item-end"><Glyph d={<path d="M9 6l6 6-6 6" />} size={16} /></span>
              </a>
              {account.map((it, j) => <Item key={j} item={it} extra={extra} save={save} close={close} />)}
            </div>
            {err && <div className="pf-error" role="alert">{err}</div>}
            {foot != null && <div className="pf-foot">{provide(foot)}</div>}
          </dialog>
        </>,
        document.body,
      )}
      {layer}
    </div>
  );
}

/** The settings page's own groups (route /settings; the app wraps them in its page head):
 *  Person (photo, name, role, address), General (language, appearance), then the app's groups
 *  (`children`: SettingsGroup with SettingRow) and the old menu `sections`, and the account. */
export function ProfileSettings({ sections = [], account: own = [], children, directory, general, logoutHref, onLogout, look = true }: {
  /** The app's settings as menu sections (the former ProfileMenu `sections`). */
  sections?: MenuSection[];
  /** Sign out, the directory profile: the last group. */
  account?: MenuItem[];
  /** The app's own groups (SettingsGroup, SettingRow) after General. */
  children?: ReactNode;
  /** A link to the person's directory profile (the photo and the name are kept there). */
  directory?: string;
  /** The app's general rows (SettingRow): they join language and appearance in the first group,
   *  "Allgemein", which every app's settings page starts with. */
  general?: ReactNode;
  /** "Sign out" at the end of the account group (the menu's `logoutHref`); none by default. */
  logoutHref?: string | false;
  /** Runs (awaited) before the sign-out link is followed (as ProfileMenu `onLogout`). */
  onLogout?: () => void | Promise<void>;
  /** Radii and shadow in "Darstellung" (F164); off for an app whose look is not the person's to
   *  change (a kids' game). Light and dark (ProfileProvider `themes`) stay. */
  look?: boolean;
}) {
  const { profile, error, reload, updateSettings, themes, theme, languageFixed, t } = useCtx();
  const [err, setErr] = useState('');
  const account = withLogout(own, logoutHref, onLogout, t('profile.logout'));
  // Loading and failing never leave an empty page or shift it: the page is built as it will be
  // (General with its switches at their defaults, the app's groups, the account), only the person
  // row waits (a loading row of the same height) or shows the error with a retry; no save meanwhile.
  const save = (patch: Patch) => {
    if (!profile) return;
    setErr('');
    updateSettings(patch).catch((e: unknown) => setErr(t('profile.saveFailed', { error: e instanceof Error ? e.message : String(e) })));
  };
  const extra = profile?.settings.extra ?? {};
  const row = (it: MenuItem, key: number) => {
    switch (it.kind) {
      case 'toggle': return <SettingRow key={key} kind="switch" label={it.label} hint={it.hint} checked={(extra[it.key] ?? it.default ?? false) === true} onChange={(v) => save({ extra: { [it.key]: v } })} />;
      case 'choice': {
        const v = String(extra[it.key] ?? it.default ?? it.options[0]?.value ?? '');
        return it.options.length <= 3
          ? <SettingRow key={key} kind="segment" label={it.label} segmentLabel={it.label} value={v} options={it.options} onChange={(x) => save({ extra: { [it.key]: x } })} />
          : <SettingRow key={key} kind="choice" label={it.label} closeLabel={t('profile.close')} value={v} options={it.options} onChange={(x) => save({ extra: { [it.key]: x } })} />;
      }
      case 'action': return <SettingRow key={key} kind="link" label={it.label} hint={it.hint} onClick={it.disabled ? undefined : it.onSelect} />;
      case 'link': return it.onFollow ? <AccountRow key={key} item={it} /> : <SettingRow key={key} kind="link" label={it.label} hint={it.hint} href={it.href} external={it.external} />;
      default: return <SettingRow key={key} kind="link" label={it.label} value={it.value} />;
    }
  };
  const person = profile ? (() => {
    const shown = profile.actor ? { name: profile.actor.name, photo: '' } : profile;
    const sub = profile.actor ? t('profile.actingFor', { name: profile.name }) : t(`profile.role.${profile.role}`);
    return <Row title={<b>{shown.name}</b>} subtitle={[sub, profile.actor ? '' : profile.email]} lead={<DsAvatar name={shown.name} photo={shown.photo || undefined} large />} href={directory} external={directory != null && /^https?:/.test(directory)} className="pf-person-row" />;
  })() : error ? null : (
    <Row title={<span className="pf-skel" />} subtitle={[<span className="pf-skel pf-skel--short" />, <span className="pf-skel" />]} lead={<span className="ds-avatar ds-avatar--lg pf-skel-avatar" />} className="pf-person-row" />
  );
  return (
    <SettingsPage label={t('profile.settings')}>
      {person ? <SettingsGroup>{person}</SettingsGroup> : (
        <Banner tone="negative" icon="alert" action={<Button size="small" onClick={reload}>{t('profile.retry')}</Button>}>{t('profile.loadFailed')}</Banner>
      )}
      {!profile && !error && <span className="ds-sr" role="status">{t('profile.loading')}</span>}
      {(!languageFixed || general != null) && (
        <SettingsGroup title={t('profile.general')}>
          {!languageFixed && (
            <SettingRow kind="segment" label={t('profile.language')} segmentLabel={t('profile.language')} value={profile?.settings.language || 'auto'}
              options={[{ value: 'auto', label: t('profile.lang.auto') }, { value: 'de', label: 'DE' }, { value: 'en', label: 'EN' }]}
              onChange={(v) => save({ language: v === 'auto' ? '' : (v as Language) })} />
          )}
          {general}
        </SettingsGroup>
      )}
      {(themes || look) && (
        <SettingsGroup title={t('profile.appearance')}>
          {themes && (
            <SettingRow kind="segment" label={t('profile.theme')} segmentLabel={t('profile.theme')} value={theme}
              options={(['auto', 'light', 'dark'] as const).map((v) => ({ value: v, label: t(`profile.theme.${v}`) }))}
              onChange={(v) => save({ extra: { theme: v } })} />
          )}
          {look && <LookSettings />}
        </SettingsGroup>
      )}
      {children}
      {sections.filter((sec) => sec.items.length).map((sec, i) => (
        <SettingsGroup key={sec.title ?? i} title={sec.title}>{sec.items.map(row)}</SettingsGroup>
      ))}
      {account.length > 0 && <SettingsGroup title={t('profile.account')}>{account.map(row)}</SettingsGroup>}
      {err && <p className="pf-error" role="alert">{err}</p>}
    </SettingsPage>
  );
}

/** An account entry on the settings page that is a plain link, or the sign-out with the app's
 *  clean-up before it. */
function AccountRow({ item }: { item: MenuItem }) {
  if (item.kind !== 'link') return <SettingRow kind="link" label={item.label} />;
  return <Row title={item.label} subtitle={item.hint} href={item.href} external={item.external} link={item.onFollow ? ({ href, className, children }) => <a href={href} className={className} onClick={logoutClick(href, item.onFollow)}>{children}</a> : undefined} wrap />;
}

function Item({ item, extra, save, close }: {
  item: MenuItem; extra: Record<string, unknown>; save: (p: Patch) => void; close: (focus?: boolean) => void;
}) {
  switch (item.kind) {
    case 'toggle': {
      const on = (extra[item.key] ?? item.default ?? false) === true;
      return (
        <button type="button" className="pf-item" role="switch" aria-checked={on} onClick={() => save({ extra: { [item.key]: !on } })}>
          <span className="pf-item-text"><span>{item.label}</span>{item.hint && <small>{item.hint}</small>}</span>
          <span className={`pf-switch${on ? ' on' : ''}`} aria-hidden="true"><i /></span>
        </button>
      );
    }
    case 'choice': {
      const v = String(extra[item.key] ?? item.default ?? item.options[0]?.value ?? '');
      return <Segmented label={item.label} value={v} options={item.options} onChange={(x) => save({ extra: { [item.key]: x } })} />;
    }
    case 'action':
      return (
        <button type="button" className="pf-item" disabled={item.disabled} onClick={() => { item.onSelect(); if (!item.keepOpen) close(false); }}>
          {item.icon && <span className="pf-item-ic">{item.icon}</span>}
          <span className="pf-item-text"><span>{item.label}</span>{item.hint && <small>{item.hint}</small>}</span>
        </button>
      );
    case 'link':
      return (
        <a className="pf-item" href={item.href} {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} onClick={(e) => { logoutClick(item.href, item.onFollow)(e); close(false); }}>
          {item.icon && <span className="pf-item-ic">{item.icon}</span>}
          <span className="pf-item-text"><span>{item.label}</span>{item.hint && <small>{item.hint}</small>}</span>
          <span className="pf-item-end"><Glyph d={item.external ? <><path d="M14 5h5v5" /><path d="M19 5l-8 8" /><path d="M18 14v5H5V6h5" /></> : <path d="M9 6l6 6-6 6" />} size={16} /></span>
        </a>
      );
    default:
      return (
        <div className="pf-item pf-info">
          {item.icon && <span className="pf-item-ic">{item.icon}</span>}
          <span className="pf-item-text"><span>{item.label}</span></span>
          <span className="pf-item-val">{item.value}</span>
        </div>
      );
  }
}
