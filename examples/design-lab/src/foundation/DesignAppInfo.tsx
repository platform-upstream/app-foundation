// "About this app" of the design language (app-foundation registry module `design`).
// Registry-owned: do not edit in an application; `frontend-registry check` fails on any change.
// A quiet line at the end of the More sheet or the profile menu ("Paper 1.58.0 · Fundament
// v1.44.1") that opens the sheet "Über diese App": versions, commit, build and live time, the
// platform, whether a newer build is live, the session, push, the device's storage with "Cache
// leeren", the app's own facts, the app's links (what's new) and "Kopieren" for a bug report. The
// build comes from the public /version (server.Version), the facts only from the signed-in
// /api/version (server.AppVersion). The logic is in app-info.ts.
//
//   <MoreSheet … extra={<>…<AppInfo name="Paper" session={{ name: profile?.name }} /></>} />
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type RefObject } from 'react';
import { NavBadge } from './NavBadge.js';
import { toast } from './toast.js';
import { Banner, Button, Group, IconChip, KeyValue, Row, SectionHead, Sheet, Skeleton, TextAction, type IconLike, type KeyValueItem } from './Design.js';
import { shellBadgeTone, useSheetHost, type ShellBadge } from './DesignShell.js';
import {
  buildDiffers, clearAppCaches, commitUrl, copyText, fetchVersionBody, formatBytes, formatDateTime, formatFact, newerBuildLive,
  parseFacts, parseVersion, plainText, plainVersion, readDeviceStorage, shortCommit, taggedVersion, versionKey,
  type AppFact, type ClientBuild, type DeviceStorage, type InfoLine, type VersionHeaders, type VersionInfo,
} from './app-info.js';

export type { AppFact, ClientBuild, VersionHeaders, VersionInfo } from './app-info.js';

/** The words of AppInfo; `APP_INFO_TEXT_DE` (default) and `APP_INFO_TEXT_EN`, or the app's own
 *  through `text`. `{version}` in `updateDetail` is replaced. */
export interface AppInfoText {
  title: string;
  close: string;
  version: string;
  app: string;
  foundation: string;
  go: string;
  commit: string;
  built: string;
  started: string;
  platform: string;
  session: string;
  signedInAs: string;
  sessionUntil: string;
  push: string;
  on: string;
  off: string;
  facts: string;
  device: string;
  storage: string;
  cacheEntries: string;
  clearCache: string;
  clearTitle: string;
  clearText: string;
  clearConfirm: string;
  update: string;
  updateDetail: string;
  reload: string;
  copy: string;
  copied: string;
  copyFailed: string;
  unreachable: string;
  loading: string;
  browser: string;
  copiedAt: string;
  file: string;
  files: string;
}

export const APP_INFO_TEXT_DE: AppInfoText = {
  title: 'Über diese App', close: 'Schliessen', version: 'Version', app: 'App', foundation: 'Fundament', go: 'Go',
  commit: 'Commit', built: 'Gebaut', started: 'Live seit', platform: 'Plattform', session: 'Sitzung',
  signedInAs: 'Angemeldet als', sessionUntil: 'Gültig bis', push: 'Mitteilungen', on: 'An', off: 'Aus', facts: 'Daten',
  device: 'Dieses Gerät', storage: 'Speicher belegt', cacheEntries: 'Im Cache', clearCache: 'Cache leeren',
  clearTitle: 'Cache leeren?',
  clearText: 'Die App lädt danach neu und holt ihre Dateien frisch vom Server. Anmeldung, Einstellungen und Daten bleiben.',
  clearConfirm: 'Leeren und neu laden', update: 'Neue Version bereit',
  updateDetail: 'Auf dem Server läuft {version}, hier noch eine ältere.', reload: 'Neu laden', copy: 'Kopieren',
  copied: 'Kopiert', copyFailed: 'Kopieren ging nicht', unreachable: 'Die Versionsdaten sind gerade nicht erreichbar.',
  loading: 'Versionsdaten werden geladen', browser: 'Browser', copiedAt: 'Stand', file: 'Datei', files: 'Dateien',
};

export const APP_INFO_TEXT_EN: AppInfoText = {
  title: 'About this app', close: 'Close', version: 'Version', app: 'App', foundation: 'Foundation', go: 'Go',
  commit: 'Commit', built: 'Built', started: 'Live since', platform: 'Platform', session: 'Session',
  signedInAs: 'Signed in as', sessionUntil: 'Valid until', push: 'Notifications', on: 'On', off: 'Off', facts: 'Data',
  device: 'This device', storage: 'Storage used', cacheEntries: 'In the cache', clearCache: 'Clear cache',
  clearTitle: 'Clear the cache?',
  clearText: 'The app reloads and fetches its files fresh from the server. Your sign-in, settings and data stay.',
  clearConfirm: 'Clear and reload', update: 'New version ready',
  updateDetail: 'The server runs {version}; this view is older.', reload: 'Reload', copy: 'Copy',
  copied: 'Copied', copyFailed: 'Could not copy', unreachable: 'The version data cannot be reached right now.',
  loading: 'Loading version data', browser: 'Browser', copiedAt: 'As of', file: 'file', files: 'files',
};

/** A row in the sheet above the details: the app's own way on (what's new, the changelog, help). */
export interface AppInfoLink {
  /** The row's words ("Was ist neu"). */
  label: string;
  /** The row's icon (default info). */
  icon?: IconLike;
  /** A count or dot at the row's end, as on a More tile (ShellBadge: a dot is accent, a count red
   *  unless `tone` is set). */
  badge?: ShellBadge;
  /** Runs on a tap, after the sheet has started to close: the app shows its page or sheet. */
  onSelect: () => void;
}

/** Who is signed in (from the profile module's `useProfile()`). */
export interface AppInfoSession {
  /** The person's name. */
  name?: string;
  /** The person's address, after the name. */
  email?: string;
  /** When the session ends (`profile.sessionExpires`, RFC 3339), when known. */
  expires?: string | number | Date | null;
}

export interface AppInfoProps {
  /** The app's name as people know it ("Paper"); first word of the line and the copied text. */
  name: string;
  /** Where the build is read (default the public `/version`, app-foundation server.Version). */
  endpoint?: string;
  /** Where the app's facts are read, once the sheet opens (default `/api/version`, behind the
   *  sign-in: app-foundation server.AppVersion). A missing or refused route hides the section;
   *  facts in the answer of another `endpoint` are never shown. `null`: the app has none, ask
   *  nothing. */
  factsEndpoint?: string | null;
  /** The headers the app adds to its own requests, sent with both reads: the one that picks the
   *  demo data (`demo ? { 'X-App-Dataset': 'demo' } : undefined`), so demo mode shows no fact of
   *  the real data. An app that picks it by a parameter puts it into `factsEndpoint`
   *  (`/api/version?demo=1`). */
  headers?: VersionHeaders;
  /** Where the app is served (default `/`): its shell is fetched there to see whether a newer
   *  build is live. */
  base?: string;
  /** The version (with its facts) given instead of fetched (docs, tests, a server-rendered page);
   *  `null` shows the loading state. */
  info?: VersionInfo | null;
  /** The build this page runs, when the app knows it (Vite `define` of its version or commit). A
   *  newer build is also found without it (the shell's entry module changed). */
  build?: ClientBuild;
  /** Decides "Neue Version bereit" instead of the checks (docs, tests): true shows it, false never;
   *  left out, the shell and `build` are compared with the server. */
  updateAvailable?: boolean;
  /** The signed-in person and the session's end (profile module). Left out: no session section. */
  session?: AppInfoSession;
  /** Whether push messages are on for this device (push module: `usePush().state === 'on'`);
   *  left out: no row. */
  push?: boolean | null;
  /** The app's own rows above the details ("Was ist neu", with a dot while something is unread). */
  links?: AppInfoLink[];
  /** The words (default German); an app with English passes `APP_INFO_TEXT_EN` or its own. */
  text?: Partial<AppInfoText>;
  /** Dates and numbers (default de-CH). */
  locale?: string;
  /** Opens the sheet at once (tests, the docs); not inside a menu or sheet (there a tap on the
   *  line closes the menu and opens the sheet on the top level). */
  defaultOpen?: boolean;
  className?: string;
}

// One read per route and headers (versionKey), shared by every AppInfo (the More sheet mounts its
// content on each opening: the line shows the last answer at once and refreshes it in the
// background). The demo's answer and the real one are two entries.
interface Answer { body: unknown; failed: boolean; at: number; pending: boolean }
const answers = new Map<string, Answer>();
const listeners = new Set<() => void>();
const FRESH_MS = 60_000;

function setAnswer(key: string, answer: Answer) {
  answers.set(key, answer);
  for (const l of listeners) l();
}

/** Reads a route unless its last answer is under a minute old or on its way. */
function ask(endpoint: string, headers: VersionHeaders | undefined) {
  const key = versionKey(endpoint, headers);
  const seen = answers.get(key);
  if (seen && (seen.pending || Date.now() - seen.at < FRESH_MS)) return;
  setAnswer(key, { body: seen?.body ?? null, failed: seen?.failed ?? false, at: seen?.at ?? 0, pending: true });
  fetchVersionBody(endpoint, headers).then((body) => {
    if (body == null || typeof body !== 'object') throw new Error(`${endpoint}: not a version`);
    setAnswer(key, { body, failed: false, at: Date.now(), pending: false });
  }).catch(() => setAnswer(key, { body: seen?.body ?? null, failed: true, at: Date.now(), pending: false }));
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** The last answer of a route for these headers; asks for it (again) while `active`. */
function useAnswer(endpoint: string | null, headers: VersionHeaders | undefined, active: boolean): Answer | undefined {
  const key = endpoint == null ? '' : versionKey(endpoint, headers);
  const answer = useSyncExternalStore(subscribe, () => answers.get(key), () => undefined);
  useEffect(() => {
    if (active && endpoint != null) ask(endpoint, headers);
    // key stands for endpoint and headers
  }, [key, active]);
  return answer;
}

/** The server's build: the last answer at once, then a fresh one (at most once a minute). */
function useVersion(endpoint: string, headers: VersionHeaders | undefined, given: VersionInfo | null | undefined): { info: VersionInfo | null; failed: boolean } {
  const answer = useAnswer(endpoint, headers, given === undefined);
  const info = useMemo(() => parseVersion(answer?.body), [answer?.body]);
  if (given !== undefined) return { info: given, failed: false };
  return { info, failed: answer != null && (answer.failed || (!answer.pending && !info)) };
}

/** The app's facts from the signed-in route, read while `active`; none when the route is missing
 *  or refused, also when it answered before (the session ended). */
function useFacts(endpoint: string | null, headers: VersionHeaders | undefined, active: boolean): AppFact[] {
  const answer = useAnswer(endpoint, headers, active);
  return useMemo(() => (answer && !answer.failed ? parseFacts(answer.body) : []), [answer]);
}

/** The quiet line "<App> 1.58.0 · Fundament v1.44.1" that opens the sheet "Über diese App". Put it
 *  last in the More sheet (`extra`) or the profile menu (`foot`): there a tap closes the sheet or
 *  menu first and opens "Über diese App" on the top level; closing it returns the focus to the
 *  More tab or the profile button. It keeps its height while the
 *  version loads (a skeleton in the line), so nothing under or above it moves. */
export function AppInfo(props: AppInfoProps) {
  const { name, endpoint = '/version', factsEndpoint = '/api/version', headers, info: given, text: own, defaultOpen = false, className, ...rest } = props;
  const t = useMemo(() => ({ ...APP_INFO_TEXT_DE, ...own }), [own]);
  const { info, failed } = useVersion(endpoint, headers, given);
  const [open, setOpen] = useState(defaultOpen);
  // In a menu or sheet (ProfileMenu foot, MoreSheet extra) the menu closes first and the sheet
  // opens on the top level, never inside it (useSheetHost)
  const host = useSheetHost();
  const routes = { endpoint, factsEndpoint, headers };
  const show = () => {
    // Asked for with the tap, so the facts are there when the sheet has come in
    if (given === undefined && factsEndpoint != null) ask(factsEndpoint, headers);
    if (!host) { setOpen(true); return; }
    host.handOff((returnFocus) => <HandedAppInfo {...rest} {...routes} name={name} info={given} text={own} returnFocus={returnFocus} />);
  };
  const line = info ? [
    `${name} ${plainVersion(info.version) || shortCommit(info.commit)}`.trim(),
    info.foundation ? `${t.foundation} ${taggedVersion(info.foundation)}` : '',
  ].filter(Boolean).join(' · ') : name;
  return (
    <>
      <button type="button" className={['ds-appinfo', className].filter(Boolean).join(' ')} aria-haspopup="dialog"
        aria-label={`${t.title}: ${line}`} data-loading={!info && !failed ? '' : undefined} onClick={show}>
        {info || failed ? <span className="ds-appinfo__text">{line}</span> : <><span className="ds-appinfo__text ds-appinfo__name">{name}</span><Skeleton width="9rem" /></>}
      </button>
      {!host && <AppInfoSheet {...rest} {...routes} name={name} text={own} info={given} open={open} onClose={() => setOpen(false)} />}
    </>
  );
}

/** The sheet handed to the top level by a menu: opens on mount, stays mounted (closed) after. */
function HandedAppInfo(props: Omit<AppInfoSheetProps, 'open' | 'onClose'>) {
  const [open, setOpen] = useState(true);
  return <AppInfoSheet {...props} open={open} onClose={() => setOpen(false)} />;
}

export interface AppInfoSheetProps extends Omit<AppInfoProps, 'defaultOpen'> {
  /** Shown or not; the app owns the state. */
  open: boolean;
  /** Called on ×, Escape, a tap on the scrim or a drag down. */
  onClose: () => void;
  /** The version could not be read (the sheet says so; facts of the device still show). */
  failed?: boolean;
  /** Where the focus goes when the sheet closes (default: what had it when the sheet opened). */
  returnFocus?: RefObject<HTMLElement | null>;
}

/** The sheet "Über diese App" on its own, for an app that opens it from a row of its own (a
 *  settings page). AppInfo renders it with its line. */
export function AppInfoSheet({ open, onClose, name, endpoint = '/version', factsEndpoint = '/api/version', headers, base = '/', info: given, failed: givenFailed, build, updateAvailable, session, push, links = [], text: own, locale = 'de-CH', className, returnFocus }: AppInfoSheetProps) {
  const t = useMemo(() => ({ ...APP_INFO_TEXT_DE, ...own }), [own]);
  const loaded = useVersion(endpoint, headers, given);
  const info = loaded.info;
  // Never the facts of the build's answer: only the signed-in route's (or the ones given)
  const read = useFacts(factsEndpoint, headers, open && given === undefined);
  const facts = given === undefined ? read : given?.facts ?? [];
  const failed = givenFailed ?? loaded.failed;
  const [newer, setNewer] = useState(false);
  const [storage, setStorage] = useState<DeviceStorage | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [clearing, setClearing] = useState(false);
  // On each opening: is a newer build live, what does the device hold
  useEffect(() => {
    if (!open) return undefined;
    let alive = true;
    if (updateAvailable === undefined) void newerBuildLive(base).then((n) => { if (alive) setNewer(n); });
    void readDeviceStorage().then((s) => { if (alive) setStorage(s); });
    return () => { alive = false; };
  }, [open, base, updateAvailable]);
  const update = updateAvailable ?? (newer || (info != null && buildDiffers(build, info)));
  const fmt = useCallback((v: string) => formatDateTime(v, locale), [locale]);
  const wait = <Skeleton width="5rem" />;
  const shown = (v: string | null | undefined) => (info ? v || '–' : failed ? '–' : wait);
  const url = info ? commitUrl(info) : '';

  const versionItems: KeyValueItem[] = [
    { label: t.app, value: shown(info && plainVersion(info.version)) },
    { label: t.foundation, value: shown(info && taggedVersion(info.foundation)) },
    { label: t.go, value: shown(info?.go) },
    { label: t.commit, value: info && url ? <TextAction href={url} external inline>{shortCommit(info.commit)}</TextAction> : shown(info && shortCommit(info.commit)) },
    { label: t.built, value: shown(info && fmt(info.built)) },
    { label: t.started, value: shown(info && fmt(info.started)) },
    ...(info?.platform || !info ? [{ label: t.platform, value: shown(info?.platform) }] : []),
  ];
  const sessionItems: KeyValueItem[] = [
    ...(session?.name || session?.email ? [{ label: t.signedInAs, value: [session.name, session.email].filter(Boolean).join(', ') }] : []),
    ...(session?.expires ? [{ label: t.sessionUntil, value: formatDateTime(session.expires, locale) || '–' }] : []),
    ...(push != null ? [{ label: t.push, value: push ? t.on : t.off }] : []),
  ];
  const factItems: KeyValueItem[] = facts.map((f) => ({ label: f.label, value: formatFact(f, locale) || '–' }));
  const deviceItems: KeyValueItem[] = [
    { label: t.storage, value: storage ? (storage.usage != null ? formatBytes(storage.usage, locale) : '–') : wait },
    { label: t.cacheEntries, value: storage ? (storage.cacheEntries != null ? `${new Intl.NumberFormat(locale).format(storage.cacheEntries)} ${storage.cacheEntries === 1 ? t.file : t.files}` : '–') : wait },
  ];

  const copy = async () => {
    const lines: InfoLine[] = [
      [t.app, info ? plainVersion(info.version) : ''], [t.foundation, info ? taggedVersion(info.foundation) : ''], [t.go, info?.go ?? ''],
      [t.commit, info?.commit ?? ''], [t.built, info ? fmt(info.built) : ''], [t.started, info ? fmt(info.started) : ''],
      [t.platform, info?.platform ?? ''],
      ...(update ? [[t.update, info ? plainVersion(info.version) : ''] as InfoLine] : []),
      ...facts.map((f): InfoLine => [f.label, formatFact(f, locale)]),
      ...sessionItems.map((it): InfoLine => [String(it.label), String(it.value)]),
      [t.storage, storage?.usage != null ? formatBytes(storage.usage, locale) : ''],
      [t.cacheEntries, storage?.cacheEntries != null ? String(storage.cacheEntries) : ''],
      [t.browser, typeof navigator === 'undefined' ? '' : navigator.userAgent],
      [t.copiedAt, fmt(new Date().toISOString())],
    ];
    const ok = await copyText(plainText(`${t.title}: ${name}`, lines));
    toast(ok ? t.copied : t.copyFailed, ok ? { tone: 'success' } : { tone: 'error' });
  };
  const clear = async () => {
    setClearing(true);
    await clearAppCaches();
    location.reload();
  };

  return (
    <>
      <Sheet open={open} onClose={onClose} title={t.title} closeLabel={t.close} returnFocus={returnFocus} className={['ds-appinfo-sheet', className].filter(Boolean).join(' ')}
        foot={<Button variant="secondary" icon="copy" block onClick={() => { void copy(); }}>{t.copy}</Button>}>
        <div className="ds-appinfo__body">
          {update && (
            <Banner tone="accent" icon="refresh" action={<TextAction onClick={() => location.reload()}>{t.reload}</TextAction>}>
              <b>{t.update}</b> {info?.version ? t.updateDetail.replace('{version}', plainVersion(info.version)) : null}
            </Banner>
          )}
          {failed && !info && <Banner tone="warning">{t.unreachable}</Banner>}
          {links.length > 0 && (
            <Group>
              {links.map((l) => (
                <Row key={l.label} title={l.label} lead={<IconChip icon={l.icon ?? 'info'} />} chevron onClick={() => { onClose(); l.onSelect(); }}
                  end={l.badge ? <span className="ds-appinfo__end"><NavBadge className="ds-appinfo__badge" count={l.badge.count} label={l.badge.label} dot={l.badge.dot} tone={shellBadgeTone(l.badge)} /></span> : undefined} />
              ))}
            </Group>
          )}
          <section aria-label={t.version} aria-busy={!info && !failed ? true : undefined}>
            <SectionHead title={t.version} />
            <KeyValue items={versionItems} dense />
          </section>
          {sessionItems.length > 0 && (
            <section aria-label={t.session}>
              <SectionHead title={t.session} />
              <KeyValue items={sessionItems} dense />
            </section>
          )}
          {factItems.length > 0 && (
            <section aria-label={t.facts}>
              <SectionHead title={t.facts} />
              <KeyValue items={factItems} dense />
            </section>
          )}
          <section aria-label={t.device}>
            <SectionHead title={t.device} action={<TextAction icon="refresh" onClick={() => setConfirm(true)}>{t.clearCache}</TextAction>} />
            <KeyValue items={deviceItems} dense />
          </section>
        </div>
      </Sheet>
      <Sheet open={confirm} onClose={() => setConfirm(false)} title={t.clearTitle} closeLabel={t.close}
        foot={<Button variant="danger" block busy={clearing} onClick={() => { void clear(); }}>{t.clearConfirm}</Button>}>
        <p>{t.clearText}</p>
      </Sheet>
    </>
  );
}
