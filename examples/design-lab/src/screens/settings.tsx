// Settings on one page (/settings) and the slim profile menu: the person, two quick switches, one
// entry to the settings page and the account. Made-up person; the profile module talks to a
// stand-in for /api/me in this file (the lab has no server).
import { useState } from 'react';
import { toast } from '../foundation/toast.js';
import { SettingsGroup, SettingRow } from '../foundation/Design.js';
import { AppInfo } from '../foundation/DesignAppInfo.js';
import { labVersionRoutes } from '../version-routes.js';
import type { ShellBadge } from '../foundation/DesignShell.js';
import { ProfileProvider, ProfileMenu, ProfileSettings, type Messages } from '../foundation/profile.js';

const BASE = '/lab-api/me';
// A drawn portrait instead of a photo (no real person); the profile module shows it like one
const PHOTO = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#c9d8e6"/><circle cx="32" cy="26" r="12" fill="#8a6f5a"/><path d="M10 64c2-14 11-20 22-20s20 6 22 20z" fill="#3c6fd1"/></svg>')}`;
let stored = { language: 'de' as '' | 'de' | 'en', extra: { compact: false, sound: true } as Record<string, unknown> };

/** Answers the profile module's requests (GET the person, PUT the settings) in the lab. */
function installStandIn() {
  const w = window as typeof window & { __labProfile?: boolean };
  if (w.__labProfile) return;
  w.__labProfile = true;
  const real = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (!url.startsWith(BASE)) return real(input, init);
    // ?me=fail: the person does not load (the settings page shows its error with a retry)
    if (new URLSearchParams(location.search).get('me') === 'fail' && !init?.method) return new Response('{}', { status: 503 });
    if (url.endsWith('/settings') && init?.method === 'PUT') stored = JSON.parse(String(init.body));
    const body = url.endsWith('/settings') ? stored : {
      id: 'demo', name: 'Sam Lee', group: 'demo', // a long address: the person row keeps it beside the photo (cut, never over it)
      email: 'samantha.lee-vandenberg.haushalt@familie-vandenberg.example.org', role: 'owner', kid: false,
      photo: new URLSearchParams(location.search).get('photo') === 'none' ? '' : PHOTO, spaces: [{ kind: 'person', id: 'demo' }], settings: stored,
    };
    return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });
  };
}
installStandIn();

const MESSAGES: Messages = { de: {}, en: {} };

/** The settings page (ProfileSettings: person, general, then the app's groups, the account) and
 *  above it the profile button as the app's head shows it: the slim menu with two quick switches,
 *  or straight here with ?profile=direct; ?menu=open shows the menu (the audit's profile route). */
export function SettingsScreen({ onSettings }: { onSettings: () => void }) {
  const [start, setStart] = useState('today');
  const q = new URLSearchParams(location.search);
  const direct = q.get('profile') === 'direct';
  const here = `${location.pathname}${location.search}`;
  const account = [{ kind: 'action' as const, label: 'Abmelden', onSelect: () => toast('Abgemeldet') }];
  // ?pbadge=dot|count|danger: a badge on the profile button (an app without a More tab shows what
  // is new there)
  const pbadge = q.get('pbadge');
  const badge: ShellBadge | undefined = pbadge === 'dot' ? { count: 1, label: 'Neues seit dem letzten Besuch', dot: true }
    : pbadge === 'count' ? { count: 3, label: '3 Neuigkeiten' }
    : pbadge === 'danger' ? { count: 1, label: 'Anmeldung läuft ab', dot: true, tone: 'danger' } : undefined;
  const brand = q.get('brand') ?? 'paper';
  const name = brand.charAt(0).toUpperCase() + brand.slice(1);
  return (
    // ?lang=de: an app in one language pins it (no language choice); ?themes=off: no dark look
    <ProfileProvider base={BASE} messages={MESSAGES} themes={q.get('themes') !== 'off'} language={q.get('lang') === 'de' ? 'de' : undefined}>
      <div className="lab-profile-preview">
        <ProfileMenu compact settings={here} onSettings={onSettings} defaultOpen={q.get('menu') === 'open'}
          quick={direct ? [] : [
            { kind: 'toggle', key: 'compact', label: 'Kompakte Listen' },
            { kind: 'toggle', key: 'sound', label: 'Töne bei neuen Einträgen', default: true },
          ]}
          logoutHref={direct ? false : '#abgemeldet'} badge={badge}
          // Last in the menu: the versions line; a tap closes the menu and opens "Über diese App"
          foot={direct ? undefined : <AppInfo name={name} {...labVersionRoutes()} base="./" session={{ name: 'Sam Lee', email: 'sam@example.org' }}
            links={[{ label: 'Was ist neu', icon: 'gift', badge, onSelect: () => toast('Was ist neu') }]} />} />
      </div>
      <ProfileSettings directory="https://directory.example.org/me" account={account}
        sections={[{ title: 'Benachrichtigungen', items: [
          { kind: 'toggle', key: 'compact', label: 'Kompakte Listen', hint: 'Mehr Zeilen auf einen Blick' },
          { kind: 'toggle', key: 'sound', label: 'Töne bei neuen Einträgen', default: true },
        ] }]}>
        <SettingsGroup title="App" id="set-app">
          <SettingRow kind="choice" label="Startseite" value={start} onChange={setStart} closeLabel="Schliessen"
            options={[{ value: 'today', label: 'Heute' }, { value: 'mail', label: 'Mail' }, { value: 'plan', label: 'Woche' }, { value: 'people', label: 'Personenliste' }]} />
        </SettingsGroup>
        <SettingsGroup title="Verbindungen" id="set-links">
          <SettingRow kind="link" icon="mail" label="Postfach" value="verbunden" onClick={() => toast('Postfach')} />
          <SettingRow kind="link" icon="calendar" label="Kalender" value="2" onClick={() => toast('Kalender')} />
        </SettingsGroup>
        <SettingsGroup title="Mehr" id="set-pages">
          <SettingRow kind="link" icon="clock" label="Tage und Momente" onClick={() => toast('Tage und Momente')} />
          <SettingRow kind="link" icon="database" label="Daten und Import" onClick={() => toast('Daten und Import')} />
        </SettingsGroup>
      </ProfileSettings>
    </ProfileProvider>
  );
}

// The menu shows no sections any more: passing them is a type error (they belong on /settings)
// @ts-expect-error ProfileMenu sections moved to ProfileSettings
export const _sectionsGone = () => <ProfileMenu sections={[{ items: [] }]} />;
