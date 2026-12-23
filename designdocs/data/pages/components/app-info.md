# App info

> The versions line that ends the More sheet, and its sheet.

Source: https://platform-upstream.github.io/app-foundation/components/app-info/

Status: Stable · since v1.46.0 · last changed v1.50.1 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { AppInfo, AppInfoSheet } from './foundation/DesignAppInfo.js';
```

`AppInfo` (`./foundation/DesignAppInfo.js`) is the last line of every app's More sheet or profile
menu: "Paper 1.58.0 · Fundament v1.45.0", muted, a target high. A tap opens the sheet "Über diese
App" with what a bug report needs: the app's and the foundation's versions, Go, the commit (linked
to its page), when the build was made and since when it is live, the platform, whether a newer build
is live ("Neu laden"), who is signed in and until when, whether push is on, the app's own facts from
the signed-in route, the device's storage with "Cache leeren", the app's links (what's new) and "Kopieren",
which puts all of it as plain text on the clipboard.

**Example: The versions line at the end of the More sheet.** AppInfo is the last thing in the More sheet's extra: one quiet line "Paper 1.58.0 · Fundament v1.45.0", a target high. A tap opens "Über diese App". In an app it reads /version itself; here the version is given.

```tsx
import { useState } from 'react';
import { Button, Group, Initials, Row, SectionHead } from './foundation/Design.js';
import { MoreSheet } from './foundation/DesignShell.js';
import { AppInfo } from './foundation/DesignAppInfo.js';

const VERSION = {
  version: '1.58.0', commit: '4f2c9e1b7d3a5c8e0f6b2a9d1c7e3f5a8b0d2c4e', foundation: 'v1.45.0', go: 'go1.27.4',
  built: '2026-12-19T16:42:00Z', started: '2026-12-20T07:15:00Z', platform: 'Acme', repo: 'https://github.com/acme/paper', whatsNew: '', facts: [],
};

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <div className="ds-actions--row">
      <Button icon="grid" onClick={() => setOpen(true)}>Mehr</Button>
      <MoreSheet open={open} onClose={() => setOpen(false)} title="Mehr" closeLabel="Schliessen"
        tiles={[{ id: 'belege', label: 'Belege', icon: 'receipt' }, { id: 'archiv', label: 'Archiv', icon: 'archive' }, { id: 'einstellungen', label: 'Einstellungen', icon: 'settings' }]}
        extra={(
          <>
            <SectionHead title="Personen" />
            <Group><Row title="Anna Muster" lead={<Initials name="Anna Muster" />} /></Group>
            <AppInfo name="Paper" info={VERSION} updateAvailable={false} session={{ name: 'Anna Muster' }} push />
          </>
        )} />
    </div>
  );
}
```

**Example: "Über diese App".** Versions, the commit linked to its page, build and live time, the platform, the session and push, the app's own facts from the signed-in route, the device's storage with "Cache leeren", the app's links (what's new, with a dot) and "Kopieren" for a bug report. A newer build on the server shows "Neue Version bereit" with "Neu laden" on top.

```tsx
import { useState } from 'react';
import { Button } from './foundation/Design.js';
import { AppInfoSheet } from './foundation/DesignAppInfo.js';

const VERSION = {
  version: '1.59.0', commit: '4f2c9e1b7d3a5c8e0f6b2a9d1c7e3f5a8b0d2c4e', foundation: 'v1.45.0', go: 'go1.27.4',
  built: '2026-12-19T16:42:00Z', started: '2026-12-20T07:15:00Z', platform: 'Acme', repo: 'https://github.com/acme/paper', whatsNew: '/whats-new.json',
  facts: [
    { label: 'Schema', value: '42', kind: 'number' },
    { label: 'Datenbank', value: '48213504', kind: 'bytes' },
    { label: 'Letzter Abruf', value: '2026-12-20T13:05:00Z', kind: 'time' },
  ],
};

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <div className="ds-actions--row">
      <Button icon="info" onClick={() => setOpen(true)}>Über diese App</Button>
      <AppInfoSheet open={open} onClose={() => setOpen(false)} name="Paper" info={VERSION} updateAvailable
        session={{ name: 'Anna Muster', email: 'anna@example.org', expires: '2026-12-21T07:15:00Z' }} push
        links={[{ label: 'Was ist neu', icon: 'gift', badge: { count: 1, label: 'Neues seit dem letzten Besuch', dot: true }, onSelect: () => setOpen(false) }]} />
    </div>
  );
}
```

## Setup

### What belongs on which route

`/version` answers without a sign-in, to anyone on the internet. It carries the build and nothing
else. What the app says about its own data is on a second route behind the sign-in.

| Route | Who can read it | What it carries |
|---|---|---|
| `GET /version` (`server.Version`, registered by `server.Probes`) | anyone, no sign-in | version, commit, foundation, Go, build time, process start, platform, repository, `whatsNew` |
| `GET /api/version` (`server.AppVersion`, mounted by the app) | signed-in people | the same, plus the app's facts: schema, database size, last fetch, counts |

The build comes from `vcs.time` or `APP_BUILT`, `APP_PLATFORM` (else `PLATFORM_BRAND`) and
`APP_REPO` (else a github.com module path). The app mounts the second route on its API, behind the
access check every other API route has:

```go
api.Handle("GET /api/version", server.AppVersion(
    sqlite.SchemaFact(db.DB, "Schema"),
    func(ctx context.Context) []server.Fact {
        return []server.Fact{{Label: "Letzter Abruf", Value: lastFetch.Format(time.RFC3339), Kind: server.FactTime}}
    },
))
server.VersionWhatsNew("/whats-new.json") // or APP_WHATS_NEW; reported as "whatsNew" on both
```

`server.AppVersion` needs the verified caller that `access`'s middleware puts into the request; without one it
answers 401 and reads no fact, so a route mounted in front of the sign-in by mistake publishes
nothing. `server.VersionFacts` from v1.46 serves nothing any more. An app without the second route
works: the sheet leaves the section "Daten" out.

In the More sheet (or `ProfileMenu foot`), last:

```tsx
import { AppInfo } from './foundation/DesignAppInfo.js';
import { useProfile } from './foundation/profile.js';
import { usePush } from './foundation/push.js';

const { profile } = useProfile();
const push = usePush();

<MoreSheet … extra={<>
  {/* the app's sections */}
  <AppInfo name="Paper" session={{ name: profile?.name, email: profile?.email, expires: profile?.sessionExpires }}
    push={push.state === 'on'} links={[{ label: 'Was ist neu', icon: 'gift', onSelect: openWhatsNew }]} />
</>} />
```

- The build is read from `/version` (`endpoint`), the facts from `/api/version` (`factsEndpoint`) when
  the sheet opens. A missing or refused facts route hides the section "Daten"; facts in the answer of
  `/version` are never shown. An app that has none passes `factsEndpoint={null}` and nothing is asked.
- An app with a demo mode passes the header its other requests carry, and the sheet shows the demo's
  facts, never those of the real data: `headers={demo ? { 'X-App-Dataset': 'demo' } : undefined}`.
  With a parameter instead of a header: `factsEndpoint={demo ? '/api/version?demo=1' : '/api/version'}`.
  On the server each data set has its own `server.AppVersion` with its own facts.
- `/version` is read once per page and shared: the More sheet mounts its content on each opening and
  the line shows the last answer at once (refreshed at most once a minute).
- A newer build is found the way the pwa module finds it: the app's shell (`base`, default `/`) is
  fetched and its entry module compared with the page's. An app that knows its own build (a Vite
  `define` of the version or commit) passes `build` as well.
- "Cache leeren" asks first, then empties Cache Storage, unregisters the service worker and reloads;
  the sign-in, settings and local data stay.
- `text` takes other words (`APP_INFO_TEXT_EN`), `locale` the number and date format (de-CH).
- In the More sheet or the profile menu a tap closes the sheet or menu first and opens "Über diese
  App" on the top level (never a dialog inside the menu); ×, Escape, the scrim or a drag close it
  and the focus goes back to the More tab or the profile button.

## When to use

- In every app, once, at the end of the More sheet or the profile menu.
- `AppInfoSheet` alone where an app opens it from a row of its own (a settings page's "Über diese
  App").

## When not to use

- A version in a page's footer or the sidebar's brand: the line in the menu is the one place.
- Release notes: the app's own page or sheet, reached through `links` ("Was ist neu").

**Example: While /version loads.** The line keeps its height and place (the name and a skeleton), so the rows above it never move; once the answer is there the versions take the skeleton's place. On an error the line shows the name alone and the sheet says the version cannot be reached.

```tsx
import { AppInfo } from './foundation/DesignAppInfo.js';

export default function Example() {
  return (
    <div className="ds-stack">
      <AppInfo name="Paper" info={null} updateAvailable={false} />
      <AppInfo name="Paper" updateAvailable={false} info={{ version: '1.58.0', commit: '4f2c9e1b7d3a', foundation: 'v1.45.0', go: 'go1.27.4', built: '', started: '', platform: '', repo: '', whatsNew: '', facts: [] }} />
    </div>
  );
}
```

## Rules

- MUST `appinfo.last` Every app shows `AppInfo` at the end of its More sheet (`extra`) or profile menu (`ProfileMenu foot`); nothing comes after it.
- NEVER `appinfo.version-public` No fact of the app on `/version`: it is public, in front of authentication, and carries the build only.
- MUST `appinfo.facts-signed-in` The app's facts go on `GET /api/version` (`server.AppVersion`) behind the app's access check; they hold no secret and no person's data.
- MUST `appinfo.demo` An app with a demo mode gives `AppInfo` the demo header or parameter of its other requests (`headers`, `factsEndpoint`).
- SHOULD `appinfo.session` Pass `session` from the profile module (name, `sessionExpires`) and `push` from the push module where the app has them.
- SHOULD `appinfo.whats-new` "Was ist neu" and other ways on go in `links` (with a dot while something is unread), never as a second line beside AppInfo.
- NEVER `appinfo.own-version` No version text of the app's own (a footer, a settings row with the build): AppInfo is the one place.

## Accessibility

- The line is a button named "Über diese App: Paper 1.58.0, …" that opens a dialog (`aria-haspopup`).
- While the version loads, the line keeps its height (a skeleton) and the version section is `aria-busy`.
- The commit link opens in a new tab and says so (the arrow after it).
- "Kopieren" reports the result in a toast (polite on success, an alert when it failed).

## Keyboard

| Key | Action |
|---|---|
| Tab | Reaches the line, then in the sheet the links, the commit, "Cache leeren" and "Kopieren" |
| Enter, Space | Opens the sheet; presses the focused control |
| Escape | Closes the topmost sheet (the confirmation, then "Über diese App") |

## Content

- `name` is the app's name as people know it ("Paper"), the same as in the sidebar's brand.
- Facts are short nouns ("Schema", "Letzter Abruf", "Datenbank"); the value's `kind` formats it
  (`time`, `bytes`, `number`).
- Link labels are what the row opens ("Was ist neu", "Hilfe").

## Props

### AppInfo

The quiet line "<App> 1.58.0 · Fundament v1.44.1" that opens the sheet "Über diese App". Put it last in the More sheet (`extra`) or the profile menu (`foot`): there a tap closes the sheet or menu first and opens "Über diese App" on the top level; closing it returns the focus to the More tab or the profile button. It keeps its height while the version loads (a skeleton in the line), so nothing under or above it moves.

German search terms: Version, Versionsnummer, Über diese App, App-Info, Build, Commit, Fundament, Fehlerbericht, Cache leeren, Update, neu laden.

| Prop | Type | Default | Description |
|---|---|---|---|
| `name` (required) | `string` |  | The app's name as people know it ("Paper"); first word of the line and the copied text. |
| `endpoint` | `string` | `'/version'` | Where the build is read (default the public `/version`, app-foundation server.Version). |
| `factsEndpoint` | `string \| null` | `'/api/version'` | Where the app's facts are read, once the sheet opens (default `/api/version`, behind the sign-in: app-foundation server.AppVersion). A missing or refused route hides the section; facts in the answer of another `endpoint` are never shown. `null`: the app has none, ask nothing. |
| `headers` | `VersionHeaders` |  | The headers the app adds to its own requests, sent with both reads: the one that picks the demo data (`demo ? { 'X-App-Dataset': 'demo' } : undefined`), so demo mode shows no fact of the real data. An app that picks it by a parameter puts it into `factsEndpoint` (`/api/version?demo=1`). |
| `base` | `string` |  | Where the app is served (default `/`): its shell is fetched there to see whether a newer build is live. |
| `info` | `VersionInfo \| null` |  | The version (with its facts) given instead of fetched (docs, tests, a server-rendered page); `null` shows the loading state. |
| `build` | `ClientBuild` |  | The build this page runs, when the app knows it (Vite `define` of its version or commit). A newer build is also found without it (the shell's entry module changed). |
| `updateAvailable` | `boolean` |  | Decides "Neue Version bereit" instead of the checks (docs, tests): true shows it, false never; left out, the shell and `build` are compared with the server. |
| `session` | `AppInfoSession` |  | The signed-in person and the session's end (profile module). Left out: no session section. |
| `push` | `boolean \| null` |  | Whether push messages are on for this device (push module: `usePush().state === 'on'`); left out: no row. |
| `links` | `AppInfoLink[]` |  | The app's own rows above the details ("Was ist neu", with a dot while something is unread). |
| `text` | `Partial<AppInfoText>` |  | The words (default German); an app with English passes `APP_INFO_TEXT_EN` or its own. |
| `locale` | `string` |  | Dates and numbers (default de-CH). |
| `defaultOpen` | `boolean` | `false` | Opens the sheet at once (tests, the docs); not inside a menu or sheet (there a tap on the line closes the menu and opens the sheet on the top level). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### AppInfoSheet

The sheet "Über diese App" on its own, for an app that opens it from a row of its own (a settings page). AppInfo renders it with its line.

German search terms: Über diese App, Version, Build, Commit, Sitzung, Speicher, Cache, kopieren, Fehlerbericht.

| Prop | Type | Default | Description |
|---|---|---|---|
| `open` (required) | `boolean` |  | Shown or not; the app owns the state. |
| `onClose` (required) | `() => void` |  | Called on ×, Escape, a tap on the scrim or a drag down. |
| `name` (required) | `string` |  | The app's name as people know it ("Paper"); first word of the line and the copied text. |
| `failed` | `boolean` |  | The version could not be read (the sheet says so; facts of the device still show). |
| `returnFocus` | `RefObject<HTMLElement \| null>` |  | Where the focus goes when the sheet closes (default: what had it when the sheet opened). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |
| `info` | `VersionInfo \| null` |  | The version (with its facts) given instead of fetched (docs, tests, a server-rendered page); `null` shows the loading state. |
| `endpoint` | `string` | `'/version'` | Where the build is read (default the public `/version`, app-foundation server.Version). |
| `factsEndpoint` | `string \| null` | `'/api/version'` | Where the app's facts are read, once the sheet opens (default `/api/version`, behind the sign-in: app-foundation server.AppVersion). A missing or refused route hides the section; facts in the answer of another `endpoint` are never shown. `null`: the app has none, ask nothing. |
| `headers` | `VersionHeaders` |  | The headers the app adds to its own requests, sent with both reads: the one that picks the demo data (`demo ? { 'X-App-Dataset': 'demo' } : undefined`), so demo mode shows no fact of the real data. An app that picks it by a parameter puts it into `factsEndpoint` (`/api/version?demo=1`). |
| `base` | `string` | `'/'` | Where the app is served (default `/`): its shell is fetched there to see whether a newer build is live. |
| `build` | `ClientBuild` |  | The build this page runs, when the app knows it (Vite `define` of its version or commit). A newer build is also found without it (the shell's entry module changed). |
| `updateAvailable` | `boolean` |  | Decides "Neue Version bereit" instead of the checks (docs, tests): true shows it, false never; left out, the shell and `build` are compared with the server. |
| `session` | `AppInfoSession` |  | The signed-in person and the session's end (profile module). Left out: no session section. |
| `push` | `boolean \| null` |  | Whether push messages are on for this device (push module: `usePush().state === 'on'`); left out: no row. |
| `links` | `AppInfoLink[]` | `[]` | The app's own rows above the details ("Was ist neu", with a dot while something is unread). |
| `text` | `Partial<AppInfoText>` |  | The words (default German); an app with English passes `APP_INFO_TEXT_EN` or its own. |
| `locale` | `string` | `'de-CH'` | Dates and numbers (default de-CH). |

## Changes

- v1.50.1: `AppInfo`, `AppInfoSheet`: a tap on one of `links` closes the sheet, then runs `onSelect`.
- v1.48.0: `AppInfo`, `AppInfoSheet`: the build comes from `endpoint` (`/version`), the facts from the new `factsEndpoint` (default `/api/version`), asked for when the sheet opens.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [App shell](https://platform-upstream.github.io/app-foundation/components/shell.md)
- [Sheet](https://platform-upstream.github.io/app-foundation/components/sheet.md)
- [Key-value](https://platform-upstream.github.io/app-foundation/components/key-value.md)
- [Loading](https://platform-upstream.github.io/app-foundation/patterns/loading.md)
