// "About this app" without React (app-foundation registry module `design`; AppInfo in
// DesignAppInfo.tsx). Registry-owned: do not edit in an application; `frontend-registry check`
// fails on any change. Reads the server's public /version (app-foundation server.Version) and the
// app's facts from the signed-in /api/version (server.AppVersion), finds out whether the build on this device is older than the server's, measures the device's storage,
// clears the app's caches and writes everything as plain text for a bug report. Pure functions
// first; the DOM helpers say so.

/** One fact the app reports to its signed-in people (server.AppVersion, /api/version): its schema version, its last
 *  successful fetch, the database's size. `kind` says how the value is written: `time` RFC 3339,
 *  `bytes` a whole number of bytes, `number` a number; empty or anything else plain text. */
export interface AppFact {
  label: string;
  value: string;
  kind?: string;
}

/** What /version answers (server.BuildInfo), and the app's facts where the answer is the signed-in
 *  route's; an unknown field is ''. */
export interface VersionInfo {
  /** The app's release ("1.58.0"). */
  version: string;
  /** The source commit (a full hash). */
  commit: string;
  /** The app-foundation version the server was built with ("v1.44.1"). */
  foundation: string;
  /** The Go toolchain ("go1.27.4"). */
  go: string;
  /** The build time (RFC 3339). */
  built: string;
  /** When the server process started: when this release went live (RFC 3339). */
  started: string;
  /** The platform's name. */
  platform: string;
  /** The source repository (https://…); a commit is `${repo}/commit/${commit}`. */
  repo: string;
  /** The URL of the app's "what's new" document, when the app has one. */
  whatsNew: string;
  /** The app's own facts (server.AppVersion, the signed-in route); [] from the public /version. */
  facts: AppFact[];
}

const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

/** The facts of a server.AppVersion body; [] when it has none or is something else. */
export function parseFacts(body: unknown): AppFact[] {
  const facts = body != null && typeof body === 'object' ? (body as { facts?: unknown }).facts : null;
  if (!Array.isArray(facts)) return [];
  return facts.flatMap((f): AppFact[] => {
    if (f == null || typeof f !== 'object') return [];
    const { label, value, kind } = f as Record<string, unknown>;
    return str(label) ? [{ label: str(label), value: str(value), kind: str(kind) || undefined }] : [];
  });
}

/** A /version body as VersionInfo; null when it is not an object with at least a version or a
 *  commit (an HTML error page, a proxy's answer). */
export function parseVersion(body: unknown): VersionInfo | null {
  if (body == null || typeof body !== 'object' || Array.isArray(body)) return null;
  const b = body as Record<string, unknown>;
  const info: VersionInfo = {
    version: str(b.version), commit: str(b.commit), foundation: str(b.foundation), go: str(b.go),
    built: str(b.built), started: str(b.started), platform: str(b.platform), repo: str(b.repo), whatsNew: str(b.whatsNew),
    facts: parseFacts(b),
  };
  return info.version || info.commit ? info : null;
}

/** Request headers the app adds to its own requests (the one that picks the demo data). */
export type VersionHeaders = Readonly<Record<string, string>>;

/** Which answer a request gets: its URL and the added headers. Answers are kept per key, so one
 *  data set's facts never stand in for another's. */
export function versionKey(endpoint: string, headers?: VersionHeaders): string {
  const added = Object.entries(headers ?? {}).map(([k, v]) => [k.toLowerCase(), v] as const).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return JSON.stringify([endpoint, added]);
}

/** Fetches a version route's JSON (no cache, same origin, with the app's headers); rejects on a
 *  network error, a refusal, a missing route or an answer that is not JSON. */
export async function fetchVersionBody(endpoint: string, headers?: VersionHeaders, signal?: AbortSignal): Promise<unknown> {
  const res = await fetch(endpoint, { cache: 'no-store', credentials: 'same-origin', headers: { ...headers, Accept: 'application/json' }, signal });
  if (!res.ok) throw new Error(`${endpoint}: ${res.status}`);
  return res.json();
}

/** Fetches /version (no cache, same origin); rejects on a network error or an answer that is not
 *  a version. */
export async function fetchVersion(endpoint = '/version', signal?: AbortSignal, headers?: VersionHeaders): Promise<VersionInfo> {
  const info = parseVersion(await fetchVersionBody(endpoint, headers, signal));
  if (!info) throw new Error(`${endpoint}: not a version`);
  return info;
}

/** A release as people read it: "1.58.0" (a leading v dropped). */
export function plainVersion(v: string): string {
  return v.replace(/^v(?=\d)/, '');
}

/** The foundation's release as it is tagged: "v1.44.1". */
export function taggedVersion(v: string): string {
  return v && /^\d/.test(v) ? `v${v}` : v;
}

/** The first seven characters of a commit hash. */
export function shortCommit(commit: string): string {
  return /^[0-9a-f]{8,}$/i.test(commit) ? commit.slice(0, 7) : commit;
}

/** The commit's page (`${repo}/commit/${commit}`) when the repository is an https URL; else ''. */
export function commitUrl(info: Pick<VersionInfo, 'repo' | 'commit'>): string {
  if (!info.commit || !/^https:\/\/[^\s]+$/.test(info.repo) || !/^[0-9a-z.-]+$/i.test(info.commit)) return '';
  return `${info.repo.replace(/\/+$/, '')}/commit/${info.commit}`;
}

/** A date and time in the locale: "20.12.2026, 14:58" (de-CH); '' for an empty or bad value. */
export function formatDateTime(value: string | number | Date | null | undefined, locale = 'de-CH'): string {
  if (value == null || value === '') return '';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d);
}

/** Bytes in the largest unit below 1000 ("12.3 MB", "840 KB"), with the locale's numbers. */
export function formatBytes(bytes: number, locale = 'de-CH'): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let n = bytes;
  let u = 0;
  while (n >= 1000 && u < units.length - 1) { n /= 1000; u++; }
  const digits = u === 0 || n >= 100 ? 0 : 1;
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(n)} ${units[u]}`;
}

/** A fact's value as shown: times and bytes formatted, numbers grouped, text as it came. */
export function formatFact(fact: AppFact, locale = 'de-CH'): string {
  if (fact.kind === 'time') return formatDateTime(fact.value, locale) || fact.value;
  if (fact.kind === 'bytes') return formatBytes(Number(fact.value), locale) || fact.value;
  if (fact.kind === 'number' && fact.value !== '' && Number.isFinite(Number(fact.value))) return new Intl.NumberFormat(locale).format(Number(fact.value));
  return fact.value;
}

/** The build this page runs, when the app knows it (Vite `define`, an env variable). */
export interface ClientBuild {
  version?: string;
  commit?: string;
}

/** Whether the server runs another build than this page, by what the page knows of itself: its
 *  commit (a prefix of the server's or the other way round counts as the same) or its version. */
export function buildDiffers(build: ClientBuild | undefined, server: Pick<VersionInfo, 'version' | 'commit'>): boolean {
  if (!build) return false;
  const a = build.commit?.trim().toLowerCase() ?? '';
  const b = server.commit.toLowerCase();
  if (a && b) return !(a.startsWith(b) || b.startsWith(a));
  const v = build.version?.trim() ?? '';
  if (v && server.version) return plainVersion(v) !== plainVersion(server.version);
  return false;
}

/** The entry module of an HTML document (`<script type="module" src>`), resolved against `base`;
 *  '' without one. */
export function entryOf(doc: Pick<Document, 'querySelector'>, base: string): string {
  const src = doc.querySelector<HTMLScriptElement>('script[type="module"][src]')?.getAttribute('src');
  if (!src) return '';
  try {
    return new URL(src, base).href;
  } catch {
    return '';
  }
}

/** DOM: whether the app's shell on the server loads another entry module than this page did (a
 *  new build is live; the same check as the pwa module's registerServiceWorker). `base` is where
 *  the app is served (default '/'). False when either is unknown or the fetch fails. */
export async function newerBuildLive(base = '/'): Promise<boolean> {
  try {
    const root = new URL(base, location.href);
    const running = entryOf(document, location.href);
    if (!running) return false;
    const res = await fetch(root, { cache: 'no-store', credentials: 'same-origin' });
    if (!res.ok || res.redirected) return false;
    const live = entryOf(new DOMParser().parseFromString(await res.text(), 'text/html'), root.href);
    return live !== '' && live !== running;
  } catch {
    return false;
  }
}

/** What this device holds for the app: the origin's use and quota (StorageManager) and the
 *  entries in Cache Storage. A part the browser does not tell is null. */
export interface DeviceStorage {
  usage: number | null;
  quota: number | null;
  /** Entries over all caches of this origin. */
  cacheEntries: number | null;
}

/** DOM: measures DeviceStorage. */
export async function readDeviceStorage(): Promise<DeviceStorage> {
  const out: DeviceStorage = { usage: null, quota: null, cacheEntries: null };
  try {
    const est = await navigator.storage?.estimate?.();
    if (est) { out.usage = est.usage ?? null; out.quota = est.quota ?? null; }
  } catch { /* not told */ }
  try {
    if (typeof caches !== 'undefined') {
      let n = 0;
      for (const name of await caches.keys()) n += (await (await caches.open(name)).keys()).length;
      out.cacheEntries = n;
    }
  } catch { /* not told */ }
  return out;
}

/** DOM: empties the app's caches: every Cache Storage cache of this origin, and the service
 *  worker is unregistered (the next load registers the current one). The caller reloads after
 *  it. Stored settings, the sign-in and local data are kept. */
export async function clearAppCaches(): Promise<void> {
  try {
    if (typeof caches !== 'undefined') await Promise.all((await caches.keys()).map((name) => caches.delete(name)));
  } catch { /* nothing to clear */ }
  try {
    const regs = await navigator.serviceWorker?.getRegistrations?.();
    await Promise.all((regs ?? []).map((r) => r.unregister()));
  } catch { /* no worker */ }
}

/** A label and its value, one line of the plain text. */
export type InfoLine = readonly [label: string, value: string];

/** The lines as plain text for a bug report: "Label: value" per line, empty values left out. */
export function plainText(title: string, lines: readonly InfoLine[]): string {
  return [title, ...lines.filter(([, v]) => v !== '').map(([l, v]) => `${l}: ${v}`)].join('\n');
}

/** DOM: copies text to the clipboard (the Clipboard API, else a hidden text area); resolves to
 *  whether it worked. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
