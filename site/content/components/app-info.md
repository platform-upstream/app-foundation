---
title: App info
group: Shell
summary: The versions line that ends the More sheet, and its sheet.
blurb: Versions line and "Über diese App".
components: [AppInfo, AppInfoSheet]
classes: [.ds-appinfo, .ds-appinfo__text, .ds-appinfo-sheet, .ds-appinfo__badge]
related: [components/shell, components/sheet, components/key-value, patterns/loading]
---

`AppInfo` (`./foundation/DesignAppInfo.js`) is the last line of every app's More sheet or profile
menu: "Paper 1.58.0 · Fundament v1.45.0", muted, a target high. A tap opens the sheet "Über diese
App" with what a bug report needs: the app's and the foundation's versions, Go, the commit (linked
to its page), when the build was made and since when it is live, the platform, whether a newer build
is live ("Neu laden"), who is signed in and until when, whether push is on, the app's own facts from
the signed-in route, the device's storage with "Cache leeren", the app's links (what's new) and "Kopieren",
which puts all of it as plain text on the clipboard.

<!-- example: app-info/more-sheet -->

<!-- example: app-info/sheet -->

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

<!-- example: app-info/loading -->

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
