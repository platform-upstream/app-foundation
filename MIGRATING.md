# Migrating to v1.58.0

## Apps open at once: the start page comes from the cache

Copy the new `public/sw.js` (a template file, `sync` leaves it alone). Nothing else to change.

- The start page (`/`, with any query) opens from the service worker's cache, together with the scripts and styles its
  `<head>` names, and is fetched again behind it. Measured with Finance on a phone profile: first paint 376 → 216 ms at
  60 ms of latency, 580 → 272 ms at 150 ms.
- A reload, whoever asks for it, always reaches the network: an `onAuthRequired: () => location.reload()` still ends at
  the sign-in. When the background request meets an expired Cloudflare Access session, the worker drops the shell and
  sends the window to the sign-in itself.
- After a release the first start may show the old build for a moment, until `registerServiceWorker` reloads into the
  new one; its files are in the cache by then.
- `registerServiceWorker`'s check for a newer build costs no request of its own any more on a start.
- A release that breaks before `registerServiceWorker` runs stays for one start longer: the fix comes with the second.
- HTML that differs per person, and pages of your own beside the app (shared links, mail views), must carry
  `Cache-Control: private` (as before).
- Signing out (`/cdn-cgi/access/logout`) drops the shell, so the next start begins at the sign-in.

# Migrating to v1.57.1

## The phone audit takes about half the time

Nothing to change; run `go tool frontend-registry sync` after the pin bump.

- `phone-audit`: `layout-shift` and `sideways-pan` no longer sit out their whole window on a page that has nothing left
  to do. They end once no request is under way, no timer falls due in the window, no finite animation runs and the page
  stands still; otherwise they wait as long as before. A shift or a navigation that comes late is found as before.
- The audit mostly waits, so it gains from more browsers at a time: Finance's 544 checks took 9:42 min with 4 workers and
  3:44 with 8, on 3 cores and about 3 GB.

# Migrating to v1.57.0

## SQLite keeps prepared queries

Nothing to change; the pin bump is enough.

- `sqlite`: every connection keeps its latest 128 reading queries (`SELECT`, `WITH`) prepared, so a query that comes again
  skips SQLite's parser and planner. A short query takes about a fifth of the time; the tests of an app with many
  queries ran a fifth faster. Writes and PRAGMAs are prepared each time as before, a schema change is noticed.
- `sql.Conn.Raw` now hands out the foundation's connection. It has `NewBackup`, `NewRestore`, `Serialize` and
  `Deserialize`; other methods of the driver's own connection are not there.
- SQL that puts values into the text instead of `?` gains nothing: each text is a query of its own.

# Migrating to v1.54.0

## Sheets: one after another without a flash, and none that changes on its way out

Nothing breaks; run `go tool frontend-registry sync` after the pin bump.

- A sheet that opens in the moment another one closes (a list hands over to a detail) takes its place: a short fade, the
  scrim stands still. Before, both slid and the page flashed up between them. Your own CSS or a wrapper against that
  can go. A look of your own for `sheet` without `design` reads `data-swap` on the new `<dialog>`.
- `Sheet` keeps title, body and foot while it slides out, so an app may clear the entry at once.

## Back, then a tab at once

- `pwa-shell`: Back restores the old scroll position for up to a second. A tab tapped within that second no longer opens
  in the middle of its page.
- A page opened in the very frame of a scroll no longer loses the position Back returns to, and a slow device gets more
  than a second to build the page before the position is given up.

## Lists, chips and small parts

- `Disclosure flush`: the rows of a `Group` stand directly in the box that folds (no box in a box).
- `Group glide`: rows that change their place glide there (a checked task goes to the end). Off by default.
- `ChipRow equal`: one line of equal columns, for the days of the week.
- `HeadButton filled`: the accent ground for the page's one main action. `Avatar color`: the person's own colour.
- `EmptyState art`: the app's own picture in place of the icon.
- `CropSheet` (`DesignFile.tsx`): the person chooses the square part of a picture (drag, pinch, slider).
- `TabBar filled`: a soft fill in the active tab's icon. `Toasts icons`: a mark before the message. Both off by default.
- `Row endAction`: a button of the app's own is no longer covered by the row (a press went nowhere).
- `PullIndicator` shows what `usePullToRefresh` returns, and the class `ds-busybar` places `BusyBar` at the top of the
  screen. An app that drew its own ring or line can drop it.

# Migrating to v1.53.0

## What's new: the picture plays through at once, sentences instead of steps

- A slide's picture pops in and tells its story in under two seconds, rests, and repeats every six seconds, three times
  in all. Before it moved in step with three numbered lines, which took four seconds and asked to be read along.
- `/whats-new.json`: `more` (one or two sentences after `text`) replaces `steps` and `points`. Both are now ignored: an
  old file stays valid and shows its `text`. Write `more` for the slides that should say more than one sentence.
- Pictures of an app (`whats-new-scenes.tsx`) stay as they are. Run `go tool frontend-registry sync` after the pin bump.

# Migrating to v1.52.0

## What's new: a walk-through with steps, and the app's own pictures

Nothing breaks for an app that passes no `scenes`; run `go tool frontend-registry sync` after the pin bump.

- The cards after an update are now a walk-through: an overview with a tile per topic, then a slide per new
  function with a picture on a light wash of the app's colour and three numbered steps that run along with it.
  The whole screen on a phone, a dialog from the tablet on.
- `/whats-new.json`: beside `scene` a feature may carry `short` (its word on the tile) and `steps` (three short
  sentences, one line each on a phone, about 42 characters); the file may carry `intro: { "text", "cards" }`, the
  overview's sentence for exactly these titles. Old files stay valid: without `steps` a slide shows its `points`, then its `text`.
- An app draws its own pictures from the new file `WhatsNewKit.tsx`, three moments each, in a file of its own that
  loads with the cards only. `scenes` of `WhatsNewCards` and `WhatsNewPage` is now a function that loads it (before: the
  pictures themselves, as SVG); pass the same constant to both:

```tsx
const newsScenes = () => import('./whats-new-scenes.js');   // default export: WhatsNewOwnScenes
<WhatsNewCards state={wn} scenes={newsScenes} />
<WhatsNewPage state={wn} scenes={newsScenes} />
```

- The general pictures stand on a white card in the app's colour; the five fixed colours (`whatsNewTones`) are gone.
- Every device sees the newest slides once more: what it has shown is now kept under `whats-new-steps:<app>`.

# Migrating to v1.51.1

## What's new: the history no longer blocks Chromium; the cards compile under `noImplicitOverride`

Take this version instead of v1.51.0: pin bump and `go tool frontend-registry sync`, nothing else.

- `whats-new.css`: with previews on the page, one layout of the history took seconds in Chromium (a
  pressed button, a resize). The preview's picture now lies out of the flow; it looks the same.
- `WhatsNewScenes.tsx` did not compile in an app whose tsconfig sets `noImplicitOverride`.

# Migrating to v1.51.0

## What's new: cards after an update

Nothing breaks; run `go tool frontend-registry sync` after the pin bump. An app with `whats-new` adds
one line to its shell:

```tsx
<WhatsNewCards state={wn} />   // from './foundation/WhatsNew.js', beside the More sheet
```

- After an update a card per real new function opens by itself, with a small animated picture (a white
  window on one of five colours, the same in every app), a title and two to four bullets; at most five, once a day, never over an open sheet, a field in use or a person who has
  begun. `hold` keeps them back where they would disturb (a child's area, a camera)
  and takes open ones away.
- `/whats-new.json`: a feature may carry `scene` (a name of `WHATS_NEW_SCENES`, or of the app's own
  `scenes`) and `labels` (up to five words in the picture). Without a scene nothing opens; old files stay
  valid; a name the app's copy does not know shows the feature's icon. An update a device has already seen
  counts as new again when its `rev` goes up; a card it has shown by itself does not come again.
- `points` beside `scene`: two to four bullets `{ "icon", "lead", "text" }`, the lead bold, together about
  38 characters (one line on a phone); without them the card shows the feature's `text`.
- The first time a device opens the app with the cards, they introduce its newest features of any age.
- `WhatsNewPage` shows those features as previews, with "Nochmal ansehen".
- A browser driven by a test never opens the cards (`navigator.webdriver`); set `auto` to test them.
- The module has two more files, `WhatsNewCards.tsx` and `WhatsNewScenes.tsx`: a lazy chunk of their own.
- `sheet`: a dialog closed and shown again at once stays open and keeps its lock (the late `close` event of
  the first showing cleared the second).

# Migrating to v1.50.2

## The service worker answers before it has stored a file

Copy the new `public/sw.js` (a template file, `sync` leaves it alone).

- Files under `/assets/` and the shell reach the page as they arrive; storing them runs beside it.
  Before, `fetch()` answered only once the whole file was in the cache: a progress bar stood still
  and a time limit between chunks cut off large files on a slow line.
- A failed write to the cache (full disk) no longer turns a good answer into "offline".

# Migrating to v1.50.1

## A link in "Über diese App" closes the sheet

Nothing to do; run `go tool frontend-registry sync` after the pin bump.

- `AppInfo`, `AppInfoSheet`: a tap on one of `links` closes the sheet, then runs `onSelect`. Opened
  from a menu the sheet lies on the top level, where the app could not close it: it stayed in front of
  the page the link had opened. A `key` or state that an app used to close the sheet can go.

# Migrating to v1.50.0

## Work of the AI: plan, approval, many changes; extreme values and layers that turn round

Nothing breaks; run `go tool frontend-registry sync` after the pin bump.

New, in `DesignAi.tsx` (loaded only by pages that use it):

- `WorkPlan`: a plan with all its steps before the start; the same card then shows how far it is, what
  failed and the outcome, and folds away once it is done. `detail` of a step takes facts, a diff or a
  button of its own; `status` replaces the state's words.
- `ApprovalCard`: why, exactly what, until when. An approval that ran out (`expired`) is checked again
  before it can be given.
- `ChangeList` with `sureChanges(changes)`: many proposed values grouped by the new value; the unsure
  ones stand apart at the end and are not chosen.
- They show what the app hands them; the run, its clock and the words of another language (`text`) are
  the app's. An app with an own list of steps can replace it: its states map to `open`, `running`,
  `done`, `failed`, `skipped`.

Seen at once, without a change in the app:

- Toast, calendar and combobox list turn round where they are when they are closed while they open.
  They move by transitions: a test that waits for the keyframes `ds-toast-in` or `ds-toast-out`
  waits for the transition of `opacity` instead.
- A word longer than its column breaks inside it in `Hero`, `SectionHead`, `SuggestCard` and
  `EmptyState`; a wrapping chip is cut with an ellipsis. Such a word used to widen the page.
- A change of light, dark or brand holds every colour transition for one frame (`data-recolor` on
  `<html>`, set by `profile-theme.js`): nothing fades behind a page that has already changed.

# Migrating to v1.49.0

## Rows, forms, gestures and page changes

Nothing breaks; run `go tool frontend-registry sync` after the pin bump. Old props and classes stay.

Seen at once, without a change in the app (refresh your picture tests):

- `Row`: a figure beside title and subtitle sits on the title's line, with or without a `meta`; it
  was in the middle without one. `--ds-row-figure-align: center` brings the middle back. No width is
  reserved for a figure any more (`--ds-row-value-min`, was 7ch): titles get more room.
  A subtitle's last part steps aside when it would end as "·…".
- `Hero`: less room between its lines and under it; `tags` and a plain `sub` share one line.
- `Sheet` from 744 px on is as high as its content (it always took 80 % of the window). `tall` keeps
  one height, for a sheet whose content changes while it is open. The sheet's title starts at 16,
  on the edge of its fields.
- `PageLayout`: on a tablet the sections of `aside` stand two and two under the main column if every
  child of `aside` is a `<section>`; `extra` stands beside the facts. As a third column it gets 320.
- `ActionBar`: from 744 px on its buttons end on the edge of the content, not of the window.
- `ViewSwitch` shows a view's `count` on a phone too: the button's name is then "Alle 2".
- `color-scheme` is `light only` in light (no browser darkens the page by force): a test that
  expects exactly `light` changes.
- Text size large: titles and subtitles of rows wrap instead of being cut.
- `SuggestCard` is neutral: white on the page, the page tone in a box. Its icon and main button keep
  the brand colour.
- `LineChart` and `Spark` with `area`: the area fades out towards the bottom.
- More contrast draws boxes with a clear line; Windows contrast themes keep the shape of controls.

Behaviour that was wrong:

- `Form`: errors in `errors` (from the server) no longer block the next submit; they show until the
  field changes, and again when the server answers with a new object. An error whose name has no
  field reaches `onInvalid` (and warns in dev). `NumberField`, `SelectField`, `Slider` and
  `ChoiceCards` take `name` and show their error. (`SelectField` and `ChoiceCards` are buttons and
  send no `change`: their server error stays until the next submit or a new `errors` object.)
- `Row link`: a router's link gets `id`, `onClick`, `aria-current`, `target` and `rel` too. An app
  that set them itself can stop.
- Swipe actions: a swipe the system breaks off (a call, the notification centre) runs nothing; a
  short flick opens the actions, a flick back closes them.
- Sheet: pushed back up at the end of a drag it stays; the scrim fades with the drag; closed while
  it still opens it leaves from where it is. `ds-sheet-out` of your own? Start it at
  `var(--sheet-from, none)`.
- A finger beside an open `ContextMenu` or `InfoTip` only closes it (the row below opened too).
- `Table onRow` does not fire for a click on a link, button or label inside the row.
- `SwitchButton`: a passed `onClick` runs beside `onChange`; it replaced it.

New, each worth a look in every app:

- `confirmSheet` instead of `window.confirm`: one line per place, the host is in `<Toasts />`.

  ```tsx
  if (!(await confirmSheet({ title: '„Strom“ löschen?', text: 'Der Beleg ist danach weg.', confirm: 'Löschen', danger: true }))) return;
  ```

- `usePageFocus(path, title)` once beside `<AppShell>`: after a page change the focus goes to the
  heading, after Back to the row it came from; `title` becomes the document's title. `<SkipLink />`
  before `<AppShell>` (the main needs `id="main-content"` and `tabIndex={-1}`).
- `toast(text, { group: { key, text: (n) => … }, undo })`: several of a kind become one message
  ("3 archiviert") with one undo. A finger swipes toasts away.
- `Hero value` (the page's figure, 28), `Row done` (`true` or `'strike'`), `Table foot`,
  `Icon size` (sm, md, lg, xl), `ListSheet` typed by its options.
- `design-check` warns about raw controls, `confirm()` and `<Field type="date">`, without failing.
  Freeze what is there and fail on anything new: `node scripts/design-check.mjs --write-baseline
  --baseline design-baseline.json`, then `"designCheck": { "baseline": "design-baseline.json" }` in `package.json`.
- Charts to read values from, in `DesignChart.tsx`: `LineChart` (finger, mouse and arrow keys read a
  value; `null` is a gap; `compare`, `step`, `area`, `masked`), `Bars`, `ShareBar`, `Legend`,
  `ProgressRing`. Keep the reading (`onRead`) in a small component around the figure and the chart,
  not in the page: it changes with every move of the finger. `Spark` takes `null` and `color`.
- `IconChip soft`: the quiet tint for lists with many icons. `Initials color={nameColor(name)}`: a
  person keeps one colour.
- `--ds-text-word-space`: room between words for a face with a narrow space (Manrope: `0.06em`).
- The command palette, in `DesignCommand.tsx`: `useCommandSheet()` gives ⌘K / Ctrl+K and the props for
  `<CommandSheet groups={…} search={(q, signal) => …} />`. An app's own ranking stays with
  `ranked: false` on the group.
- Files, in `DesignFile.tsx`: `FileButton`, `useFileDrop` with `<DropHint />`. Wrong files are named in
  an error toast.
- `design` requires `palette` now: an app that had only `design` gets `palette.ts` and `shortcuts.ts`.
- `profile`: the person row of the settings shows role and address on a line each.
- `/_kit` is ordered by what a block is for, with links to its chapters. Tests that look for
  "Neu in v1.…" there need another anchor.
- Build target: set `cssTarget` to `['safari17.5', 'chrome123', 'firefox128']`.

# Migrating to v1.48.0

## App facts leave the public /version; AppInfo reads them behind the sign-in

`/version` answers without a sign-in, so it now carries the build only. Nothing breaks: an app that
only bumps the pin (and runs `go tool frontend-registry sync`) keeps its versions line and sheet; the
section "Daten" is gone until the app mounts the new route.

- `server.Version` (`/version`): `version`, `commit`, `foundation`, `go`, `built`, `started`,
  `platform`, `repo`, `whatsNew`, never `facts`.
- `server.VersionFacts` is deprecated and serves nothing: it still compiles, never calls the
  functions and logs one warning. Move its arguments to the new handler, on the app's API behind
  the access check:

  ```go
  // before, in main.go: server.VersionFacts(sqlite.SchemaFact(db.DB, "Schema"))
  api.Handle("GET /api/version", server.AppVersion(sqlite.SchemaFact(db.DB, "Schema")))
  ```

  `server.AppVersion(facts...)` answers the build plus `facts`, `Cache-Control: no-store`. It
  needs the caller that `access.Authenticator.Middleware` puts into the request (`access.CallerFrom`)
  and answers 401 without one, before any function runs. An app that verifies requests itself
  (`Identify`) hands the caller on with `access.NewContext`. Labels in the reader's language: build
  the facts per request, `func(w, r) { server.AppVersion(factsIn(lang(r))).ServeHTTP(w, r) }`.
- `AppInfo`, `AppInfoSheet`: the build comes from `endpoint` (`/version`), the facts from the new
  `factsEndpoint` (default `/api/version`), asked for when the sheet opens. A missing or refused
  route hides the section. An app without facts passes `factsEndpoint={null}` and nothing is asked
  (otherwise the browser's console notes the 404). `endpoint="/api/version"` keeps working: both
  come from one request.
- Demo mode: pass what the app's other requests carry, `headers={demo ? { 'X-App-Dataset': 'demo' }
  : undefined}` (or a parameter in `factsEndpoint`). Answers are kept per route and headers. On the
  server the demo's API mounts its own `server.AppVersion` with the demo's facts.
- Apps from the scaffold: copy `facts` and the route from `internal/api/api.go`, drop the
  `server.VersionFacts` block in `main.go`; `main_test.go` checks both routes.

## ProfileMenu: an accent badge on the initials stands out

Nothing to do. On an avatar without a photo (the initials on the app colour) an accent dot or count
takes the initials' colour with a ring in the avatar's; it had the avatar's own colour before. With
a photo, and with `tone: 'danger'`, it is as it was.

# Migrating to v1.47.1

## The sheet audit ignores React Aria's hidden date input

Nothing to do; run `go tool frontend-registry sync` after the pin bump.

- `design-audit` rule `ds-sheet-overflow` no longer reports a sheet with a `DatePicker` or
  `DateField` as hundreds of px too wide: React Aria puts a hidden native date input for
  autofill next to the field, a 1 px clipped box fixed at the window's edge. Like `ds-field-overflow`, the rule now skips a visually hidden box and what is in
  it. An app test that looked for `input[type=date]` in a sheet finds that hidden input: look for
  `.ds-datefield__group` instead.

# Migrating to v1.47.0

## AppInfo from a menu on the top level, a badge on the profile button, What's-new fixes

Nothing breaks; run `go tool frontend-registry sync` after the pin bump.

- `AppInfo` in `ProfileMenu foot` or the MoreSheet's `extra`: a tap now closes the menu or sheet
  first and opens "Über diese App" on the top level (it opened inside the menu's dialog before:
  undimmed menu on a desktop, overlaps and a needless scrollbar on a phone). ×, Escape, the scrim
  and a drag close it; the focus goes back to the profile button or the More tab. Nothing to change.
  An app's own row in those places that opens a sheet can do the same with the design module's
  `useSheetHost()`:

  ```tsx
  const host = useSheetHost();
  onClick={() => host ? host.handOff((returnFocus) => <MySheet returnFocus={returnFocus} />) : setOpen(true)}
  ```

  `AppInfoSheet` takes `returnFocus`. The sheet module keeps the focus in a sheet opened while an
  older one slides out.
- `ProfileMenu badge?: ShellBadge`: a dot or count on the profile photo, drawn as at a tab or a head
  button, accent unless `tone` says otherwise; its `label` is read with the button's name. An app
  without a More tab (Listen, Familien-Todo) shows what is new there:

  ```tsx
  const wn = useWhatsNew({ app: 'listen', name: 'Listen' });
  <ProfileMenu compact badge={wn.badge} foot={<AppInfo name="Listen"
    links={[{ label: 'Was ist neu', icon: 'gift', badge: wn.badge, onSelect: openWhatsNew }]} />} />
  ```

  `profileButtonLabel` takes the badge as a fourth argument.
- `WhatsNewRow`: while something is new its dot sits at the icon's top end corner (as on a More
  tile, the same badge rules: `.ds-row__lead .nav-badge`), inside the row; it sat in the row's
  padding before. The title stays bold. An app's own `Row lead` can carry a badge the same way
  (`<span className="nav-badge-anchor">{chip}<NavBadge … /></span>`).
- `WhatsNewPage`: a week of fixes only lists them under its title ("Kleine Korrekturen" once, no
  disclosure); beside features they fold under a neutral grey chip (it was the accent, red in some
  brands). The page takes the shell's content width and centring (`PageLayout`) instead of a
  760 px column on the left; an app that wrapped it in a width of its own can drop that.
- `Disclosure icon` takes an `<IconChip …/>` element as the lead itself (it was wrapped in a second
  chip unless it carried the class `ds-ichip`).

# Migrating to v1.46.0

## AppInfo: the versions line and "Über diese App", more on /version

Nothing breaks; run `go tool frontend-registry sync` after the pin bump. Every app adds the line:

- Design module: `AppInfo` (`./foundation/DesignAppInfo.js`, new with `app-info.ts`) goes last in
  the More sheet's `extra` (or the new `ProfileMenu foot`): one quiet line "Paper 1.58.0 ·
  Fundament v1.46.0" that opens the sheet "Über diese App" (versions, commit link, built and live
  since, platform, "Neue Version bereit" with "Neu laden", session, push, the app's facts, device
  storage with "Cache leeren", "Kopieren" for a bug report).

  ```tsx
  import { AppInfo } from './foundation/DesignAppInfo.js';
  const { profile } = useProfile();          // profile module, if the app has it
  const push = usePush();                    // push module, if the app has it
  <MoreSheet … extra={<>…<AppInfo name="Paper"
    session={{ name: profile?.name, email: profile?.email, expires: profile?.sessionExpires }}
    push={push.state === 'on'} links={[{ label: 'Was ist neu', icon: 'gift', onSelect: openWhatsNew }]} /></>} />
  ```

  German by default; `text={APP_INFO_TEXT_EN}` for English. `links` takes the app's rows (with a
  `ShellBadge`, toned like a More tile). Docs: components/app-info.
- `server.Version` (`/version`) adds, all optional and left out when empty: `built` (vcs.time or
  `APP_BUILT`), `started` (process start), `platform` (`APP_PLATFORM`, else `PLATFORM_BRAND`),
  `repo` (`APP_REPO`, else a github.com main module path), `whatsNew` (`server.VersionWhatsNew`
  or `APP_WHATS_NEW`) and `facts`. The four old fields stay as they were.
- Optional app facts on `/version` (public: no person, host, path or secret):

  ```go
  server.VersionFacts(sqlite.SchemaFact(db.DB, "Schema")) // highest applied migration
  server.VersionFacts(func(ctx context.Context) []server.Fact {
      return []server.Fact{{Label: "Letzter Abruf", Value: last.Format(time.RFC3339), Kind: server.FactTime}}
  })
  ```

  Register them once at start-up (not in a handler constructor that tests call again).
  `sqlite.SchemaVersion(ctx, db)` returns the number alone.
- `access.Caller.Expires` is the Access assertion's expiry; `profile` reports it on `/api/me` as
  `sessionExpires` (the frontend `Profile` type has it).
- Apps from the scaffold: `main.go` registers the schema fact (`store.Schema`); copy those lines.

# Migrating to v1.45.0

## New module whats-new: what's new in an app (dot, More sheet row, history page)

Nothing to do for an app that does not want it. To show what is new (variant B: no popup):

1. Add `whats-new` to the `-modules` list of `go tool frontend-registry sync` and `check` (the
   Dockerfile's check too; it requires `design`) and import `./foundation/whats-new.css` in `main.tsx`.
2. Call `useWhatsNew({ app, name })` once in the shell; pass `badge` to the TabBar's `more` (or a
   MoreTile), `dot` to the sidebar entry, `<WhatsNewRow state onOpen />` to the MoreSheet's `top`, and
   render `<WhatsNewPage state />` on a page titled `state.text.title` ("Neuigkeiten").
3. Let the CI write the file: an app that delivers every push adds `whatsNew` (`file: web/public/whats-new.json`,
   `name`, `language`, `mode: weekly`, `about`) to `.ci/pipeline.yaml`; the delivery then writes the
   week's entry before the image build and commits it back with `[skip ci]`. Without the file the
   page shows "Noch keine Neuigkeiten" and no dot.

Details: docs/frontend-registry.md, "What's new: `whats-new`".

# Migrating to v1.44.3

## Calendar days and date segments a target wide, read-only field values centred

Nothing to do; run `go tool frontend-registry sync` after the pin bump.

- `<output class="ds-input">` (and a `div`/`span` with `.ds-input`) centres its value vertically
  like an input (`display: flex; align-items: center`); place it in the line with
  `justify-content` (an amount: `flex-end`). An inline `display`/`align-items` set for that can go.
- `DateField`/`DatePicker` segments take a tap at least a target wide (44 px on a phone, 36 with a
  mouse), centred on the digits; the digits keep their width, neighbours share the overlap.
- Calendar: the popover's days are 44 x 44 under a finger (40 with a mouse) and the popover widens
  to seven of them (332 px). Where a panel is narrower than seven days (a sheet on a 320 phone) the
  grid reaches into the panel's inset, centred.
- `LookPicker`: the gap between steps now lies inside the steps (half on either side, the row of
  steps reaching half a gap past the row's text), so a step's word has the gap's room ("Sehr rund"
  stays on one line in five steps on a 390 phone). The swatches keep their place.
- `AmountField` large: the currency button spans the field's height (was 22 px with a mouse).
- Apps from the scaffold: copy the lockfile step and installTools. `scripts/foundation-sync.sh`
  now refreshes `pnpm-lock.yaml` (`pnpm install --lockfile-only --ignore-scripts` in the nearest
  directory that holds it) when the sync changed `package.json`, and `renovate.json`'s
  postUpgradeTask installs `golang`, `node` and `pnpm`. Without them a Renovate app-foundation PR
  stays red at `pnpm install --frozen-lockfile` whenever the registry moves an npm pin. Take both
  files from a newly scaffolded app (or platform-upstream/console).
- design-audit: `ds-field-overflow` skips fields inside a visually hidden box (React Aria's hidden
  date input); `ds-text-inset` skips text that is only read out (`.ds-sr`, `aria-hidden`).

# Migrating to v1.44.2

## Short segment options on a tablet, number field ranges, quiet toast region, initials shade, segment audit

Nothing to do in most apps; run `go tool frontend-registry sync` after the pin bump. Check your
`Field type="number"` fields that pass `min`/`max` (see the second point).

- A full-width `Segment` with short labels ("1×", "2×", "3×", "5×") gives each option at least
  `--ds-target` (44 on touch, 36 with a mouse) from 744 px on. Its options kept `min-width:
  min-content`, which beat the tablet rule's `min-width: var(--ds-target)`, so they measured 40 px
  on an iPad and the phone audit failed at 820×1180 and 1180×820. The option's own column now starts
  at the target less its side padding; a long label still keeps its words. Phones (below 744) are
  unchanged.
- `Field type="number"` does not check or clamp `min`, `max` or `step`, and has not since v1.32 (it
  became a text input with the decimal keypad; that entry said the attributes are no longer on the
  element). This is intended, not a regression: a native number input never clamped either, it only
  blocked a form's submit and bounded the spinner. `NumberField` takes no `min`/`max` either. An app
  with bounds checks them itself: an `error` under the field while the value is out of range
  ("Höchstens 14 Tage."), and the save clamps or refuses it (rule `field.range`). A small count in
  steps takes `Stepper`, which stops at `min` and `max`; a position on a range takes `Slider`.
  The Field docs and the JSDoc of `Field` and `NumberField` now say so.
- The toast region without a toast has no box: `.ds-toasts` drops its padding while it holds only
  its two live regions, and the live regions (`.toast-live`, still visually hidden and read) are
  `position: fixed` at the window's corner. Since v1.32 the empty region kept 12 px of padding and
  moved with the footer, so a footer that grows above the tab bar (a hint line) was a
  `layout-shift` finding of the phone audit on `div.toast-region.ds-toasts`. A shown toast moves
  with the footer as before.
- Filled `Initials` with dark letters (`on`) on a light tint (a directory face) are shaded towards
  white instead of black, so the letters keep 4.5:1 (they fell to 4.0–4.2:1 in light mode since
  v1.33). The shade's direction follows the letters' OKLCH lightness (new component tokens
  `--ds-initials-ink-split`, `--ds-initials-ink-gain`; a relative colour, where the browser
  supports it); light letters, or none given, keep the darker shade. An app that set
  `--ds-initials-shade: 0%` for such faces (directory) can drop that override.
- Phone audit, `ds-segment-cut`: an option's scroll width alone no longer counts as a cut label.
  Read-out-only text (`.ds-sr` or an app's own sr class: absolute, 1 px, clipped) and a hit area
  drawn past the button (`::after` with a negative inset) widened it without showing, so a
  radiogroup of dots named by read-out-only text (the docs site's brand switch) was reported as cut.
  Only shown text past the option or track, or a shown box that clips its text, counts now.

# Migrating to v1.44.1

## Trend beside an amount stays flush right, date segments easier to tap

Nothing to do; run `go tool frontend-registry sync` after the pin bump.

- A `Trend` with `context` at a row's end (`Row` `value`/`meta`) now ends flush with the amount
  above it, also when the context wraps under the pill on a phone. It used to start at the left of
  the end column, so pill and context sat ragged against the right-aligned amount.
- A `DateField`/`DatePicker` segment (day, month, year) takes a tap over the field's full height
  (44 px on a phone) instead of its 30 px text box; nothing changes visually.

# Migrating to v1.44.0

## Badge tone, More tile labels whole

Nothing to do in most apps; run `go tool frontend-registry sync` after the pin bump. Check a
`badge.dot` that means an error or a warning (see the first point).

- `TabBar` (`items[].badge`, `more.badge`), `MoreSheet` (`tiles[].badge`) and `HeadButton`
  (`badge`) take one badge type, `ShellBadge`: `{ count, label, dot?, tone? }` with
  `tone: 'accent' | 'danger'`. A dot without `tone` is now **accent** (the brand's mark colour,
  `--ds-color-indicator`; was red): the dot means new or unread. A dot for an error, a warning or
  something overdue sets `tone: 'danger'` to stay red. A count without `tone` stays red as before;
  `tone: 'accent'` draws it in the app colour with the on-accent ink. `HeadButton` badges may now
  be dots too.
- New component tokens: `--ds-badge-dot` (`--ds-color-indicator`), `--ds-badge-accent-bg`
  (`--ds-color-accent`), `--ds-badge-accent-ink` (`--ds-color-text-on-accent`). The accent dot
  measured 3.64:1 (Omni light) to 8.12:1 against the docked bar, the capsule and the sheet in every
  lab brand, light and dark.
- In the docked bar a dot sits beside the icon's top end like a count (2 px clear of the icon),
  no longer on its corner.
- `MoreSheet` tile labels never break inside a word (no `hyphens: auto`, no `break-word`;
  `text-wrap: balance`, whole words on up to two lines). When a word is wider than its tile, every
  label of the grid takes `--ds-tile-label-fit` (12 px, new token with
  `--ds-tile-label-fit-leading`); if it still does not fit, the grid drops a column, down to two
  (`data-fit`, `data-fit-columns` on `.ds-tiles`, set by `MoreSheet`; over a `columns` prop too).
  Short labels keep four columns at 14 px. Keep tile labels short ("Einstellungen",
  "Mitteilungen"): "Benachrichtigungen" costs a column on a phone. The phone audit accepts the
  12 px labels (`ds-small-text`) and now judges tile labels by `ds-label-break`.

# Migrating to v1.43.0

## Optional demo mode

Nothing to do; optional demo mode for public previews, see the access package docs.

# Migrating to v1.42.0

## Sheet exit, docs of every prop, small look fixes

Nothing to do in the apps; run `go tool frontend-registry sync` after the pin bump.

- `sheet`: a sheet leaves the way it came. `hide()` sets `data-closing` on the dialog and closes it
  when the exit animation ends (at most 400 ms; at once without an animation or with reduced
  motion; a drag that slid it out closes at once); the sheet is inert meanwhile, and showing it
  again during the exit completes the close and opens it afresh.
  `design` animates `dialog.ds-sheet[data-closing]` (slide down, backdrop fades,
  `--ds-duration-spatial`, `--ds-ease-exit`). A test that expects the dialog closed right after
  `hide()` waits for `close` instead.
- Props docs: every prop is documented; inline prop types are exported as named `…Props` types (no
  renames, no behaviour change).
- `Button` and `ButtonLink` with an icon and words get `ds-btn--lead`: the icon sits 4 px closer
  to the edge than the words' side (16 | 20).
- `Row`: a `value` of words ("Heute", "verbunden") takes the text face (`data-words`), not the
  brand's numeric one; figures and elements keep the numeric face.
- The sheet head's close button sits 16 px from the sheet edge (was 8; the title stays at 20).
- Docs and agent rules: dates take `DatePicker` (or `DateField`), not `<Field type="date">`; the
  Form template does.

# Migrating to v1.41.0

## Contrast and token fixes from the colour page review

Nothing to do in the apps, except an amber brand (warning) and a brand with lighter dark grounds
(field borders), see the two new keys. Every value below was measured per lab brand and mode.

- `--ds-color-accent-hover` and `--ds-color-primary-hover` darken in dark mode too (8 % towards
  black; before towards white, where white text on Finance's hover fell to 3.99:1, now 5.6:1).
- `--ds-hue-data-N-text` (light) a step darker, so each holds 4.5:1 on the box and on every lab
  page tone, Omni's `#f3efe7` included (before 4.29 to 4.49 on the page tones): 1 `#0a6acc`,
  2 `#007c35`, 3 `#b34c00`, 4 `#c62e64`, 5 `#7955c7`, 6 `#00777c`, 7 `#866718`, 8 `#606c7d`.
- White text on a data fill sits on the fill a shade darker (new `--ds-fill-text-shade`, 16 %
  towards black, as `Initials` did already): an `IconChip` with `text` and a data `color`, and the
  warning swipe action (white on `data-3` was 4.2:1, now 6.2:1). A glyph alone keeps the plain fill
  (3:1 or more). `--ds-initials-shade` reads the new token.
- The dark neutral ladder is ordered: page < box < fill < separator < box edge < field border.
  `--ds-night-line` is `#36383f` (was `#31333a`, below the fill), the dark box edge is the brand's
  separator 3 % lighter (`--ds-raw-line-box-dark`, before 12 % white, below fill and separator).
- `--brand-indicator-dark` defaults to the dark core 30 % towards white: progress, slider and tab
  marks keep 3:1 on the dark box and on their track (module blue was 2.36:1 on the box, the lab
  Finance blue 2.67:1 on the track). A brand that sets it keeps its value.
- New brand keys `--brand-warning` (+ `-dark`, default the amber as before) and
  `--brand-line-input` (+ `-dark`, default the grey as before). The lab's Omni sets a burnt orange
  warning (`#983803`, dark `#efd551`; its amber accent and the amber warning were the same colour)
  and a lighter dark field border (`#86837b`, the switch ring 3.44:1 on the box instead of 2.81).
- Docs: `--ds-lead-block` stays 10 (the 28 chip centred in the 48 row, the same as
  `--ds-lead-air`); the five icon slots 16 / 18 / 20 / 22 / 28 are sizes, not spaces.

# Migrating to v1.40.0

## Date quick picks that fit the field

Check date fields that ask about the future.

- `DatePicker`: without `quick`, a field whose `min` is today or later offers Heute, Morgen and
  Monatsende instead of Heute and Gestern (no past pick for a due date). A date years ahead
  ("Zinsbindung bis") sets `quick={[]}`. New pick `'tomorrow'` ("Morgen", `FormText.tomorrow`; an
  app with its own `FormTextProvider` words adds it).

# Migrating to v1.39.0

## Fit fixes from the design docs review (round 5)

Nothing to do in the apps.

- `SettingRow` with a segment keeps every option in a narrow pane (the row's end is no longer capped
  at half the row). Below 360 px a wrapping subtitle gets up to 5 lines (`--ds-row-subtitle-lines-narrow`).
- Field placeholders take the muted ink (`--ds-color-text-muted`) instead of the browser grey, which
  fell under 3:1 on a dark fill.
- A wrapping subtitle breaks after its dot, so a line never starts with "·".

# Migrating to v1.38.0

## Contrast and fit fixes from the design docs review

Nothing to do in the apps, except `lang` on `<html>` if it is missing (hyphenation on narrow phones).

- `--brand-positive` (the mark green of trend arrows and pill grounds) is #409d44 (was #43a047):
  3:1 on the page as well, not only on the box. A brand file that sets its own value keeps it.
- `--ds-color-negative-strong` and `--ds-color-positive-strong` (swipe buttons, badges) are a step
  lighter in dark (new `--ds-hue-red-fill-night`, `--ds-hue-green-fill-night`): the fill now holds
  3:1 against the dark box; white on it keeps 4.5:1.
- `Table`: never narrower than its kept columns plus `--ds-col-title-min` for the title; a narrower
  box scrolls sideways (before, a phone tore the title into single letters).
  A clickable row is at least a finger high (`--ds-target`, 44 on touch).
- `Row` below 360 px: the title hyphenates (set `lang` on the page) instead of tearing a word, and
  the subtitle wraps like `subtitleWrap` instead of cutting its parts with an ellipsis. The parts
  of a wrapping subtitle break before the dot, never inside a word.
- `Segment` inline and small: the options take their words' width (a label lost 2 px to rounding).
- `Amount`: the unit sits 0.25em from the figure (was 0.2em, `--ds-ratio-unit-gap`).

# Migrating to v1.37.0

"Paket B" of the controls review (2026-12-19): form controls on React Aria Components (behaviour,
parsing and accessibility from the library, the look only from the module's tokens), a `Form`
helper, and npm packages pinned by the registry. Registry modules `design` and `sheet`. Lab
screen `?route=controls`, its tests `examples/design-lab/e2e/controls.spec.ts` (the ten cases of
the prototype review), the parser's cases in `frontendregistry/testdata/design_test.mjs`.

Steps in an app:

1. Bump the pin, then `go tool frontend-registry sync -target web -modules …` as usual.
2. `pnpm install`: sync now writes the module's npm packages into `package.json` at the registry's
   versions (`react-aria-components` 1.23.0, `@internationalized/date` 3.12.4, dev
   `@react-aria/optimize-locales-plugin` 2.1.1). `check` reports a missing or different version
   ("dependencies X is a, the registry pins b"); fix it with sync, not by hand.
3. Add the locale plugin to `vite.config.ts` (else React Aria ships the strings of 30+ languages):
   `import optimizeLocales from '@react-aria/optimize-locales-plugin';` and
   `plugins: [react(), { ...optimizeLocales.vite({ locales: ['de-CH', 'de-DE'] }), enforce: 'pre' }]`.
4. Import the React Aria controls from `./foundation/DesignForm.js`, not from `Design.js`: that
   file (and the calendar in `DesignCalendar.tsx`, loaded with `React.lazy`) comes only with the
   pages that use them. Keep those pages lazy (`lazyPage`) so React Aria stays out of the first
   bundle (lab: first load +4 KB gzip; the controls page 114 KB, the calendar 8 KB, on demand).
5. A strict Content Security Policy (`style-src 'self'`): React Aria's press rule comes from
   `components.css` now (`DesignForm.tsx` marks it as present, so React Aria adds no `<style>`).
   One `<style>` is left: on iOS a modal popover (the date picker's calendar from 744, iPad) locks
   the page's scroll with `@layer { * { overscroll-behavior: contain; } }`. Allow exactly that
   text with its hash, else Safari logs a CSP error and drops the rule (the lock still works;
   react-aria-components 1.23.0, a React Aria update that changes the text changes the hash):

   ```
   style-src 'self' 'sha256-gYiS/BvZvRcK27JIXTuwhZ3hs2+VJ1X+2gUlE+farlg='
   ```

New (`Design.tsx`):

- `AmountField`: money with `value: number | null`; `onChange` on every keystroke that is an
  amount (Enter saves what is shown); text that is no amount stays with its error, sets
  `setCustomValidity` and blocks a `Form`; `signed` (−/+ button; a typed `-`, `−` or `–` sets it;
  the sign follows the value, also after a reset), `currency`/`currencies`/`onCurrencyChange`,
  `large`, `decimals` (more is an error, never rounded), `onValidityChange`. "1.234" or "12,345"
  asks back ("Meinst du 1’234?").
- `Form`: `validate()` returns errors by field `name` (`formErrors(issues)` turns zod issues into
  that; zod is not a module dependency), `errors` from a server, `onInvalid(count)` for the toast.
  Errors stand under the fields; a submit with errors focuses the first invalid field on a desktop
  and scrolls it into view on a touch screen. `Field`, `TextArea`, `Select`, `NumberField` and the
  new controls read their error from the surrounding `Form` by `name` (their own `error` wins).
- `FieldShell` (exported): the field frame for an app's own control; `FieldMessage` the help or
  error line alone; `FormTextProvider`/`useFormText` and `FORM_TEXT_DE`: the controls' words.
  **Deviation from "copy is the app's"**: the controls bring German defaults (error messages,
  "Kalender öffnen", quick picks), because React Aria's own are de-DE and partly wrong for us; an
  app in another language wraps its tree in `FormTextProvider`.
- `NumberField grouping={false}`: no thousands mark once left (years, codes: "1985");
  `formatNumberInput(…, { grouping })`.
- `AmountField` shows a stored value with more fraction digits than `decimals` as it is and
  without an error until the person edits it (never rounded).
- `readAmount(text, { locale, decimals })` and `fractionDigits(value)` in `design-core`.
- `usePhonePicker()`: true below 744 or on a coarse pointer up to 500 px high (where a picker is a
  sheet).

New (`DesignForm.tsx`):

- `DatePicker` (segments typed, calendar in the `Sheet` on a phone, a popover from 744, quick
  picks Heute, Gestern, Monatsanfang and Monatsende only inside `min`/`max`, Alt+↓ opens, the focus
  returns to the calendar button), `DateField` (no calendar), `DateRangePicker` (`startName`,
  `endName`; `null` while incomplete or reversed). Values are ISO strings. A date outside
  `min`/`max` and an end before the start are errors at once, in German. `name` goes on the
  module's own hidden input; React Aria's autofill input gets none (no duplicate name in the form).
- `ComboField`: phone: a field that opens a `Sheet` with search and a grouped list (a tap picks
  every time; Escape on an empty search closes); from 744 a combo box. React Aria's own words follow `locale`
  (default de-CH), not the browser's, so the locale plugin may drop the others.
- `CheckboxField`, `CheckboxGroupField`, `RadioGroupField`: rows of 44 px or more, a 24 px box,
  label, help and error like a field.
- Every new control carries `data-keyboard-reveal` (keyboard module).

**Changed** (an app that only bumps the pin meets these):

- `parseNumber` is stricter: apostrophe and space groups must be groups of three (`1'2` and
  `12 EUR 50` are no number), letters between digits, `1e3`, `1..2`, `1,23,4` are no number, and
  more than 15 significant digits are rejected instead of rounded by the float.
- `NumberField` sets `setCustomValidity` while its text is no number: a plain `<form>` without
  `noValidate` now stops at it with the browser's bubble (use `Form`).
- The red frame of an invalid field: `.ds-field [aria-invalid]` became
  `:is(.ds-field, .ds-select-bare) :is(input, textarea, select, .ds-field__select)[aria-invalid='true']`
  and `.ds-input[aria-invalid='true']`; an app rule that relied on any element with
  `aria-invalid` inside a field getting the red border sets it itself.
- `sheet`: `showSheet(…, { returnFocus })` and `useSheet`/`Sheet` `returnFocus` (an element or a
  ref): where the focus goes on close. On touch the opener is often `<body>` (a tapped button
  takes no focus in Safari); pickers pass their button.
- Docs rules: `forms.date` now recommends `DatePicker`/`DateField` (v1.35.0 said `<Field type="date">`), `forms.decimal` names `AmountField` for money.
- ESLint: new rule `design/no-date-field` (warn: `Field type="date"` → `DatePicker`/`DateField`);
  `no-raw-input` names `CheckboxField`, `RadioGroupField` and `DatePicker`, `no-number-input`
  names `AmountField`. Docs pages: Amount field, Date picker, Combo field, Checkbox and radio,
  Form.
- Registry (Go): `Module.Packages`/`DevPackages` (`"packages"`, `"devPackages"` in
  registry.json); `Registry.Packages(modules…)`. Sync creates a `package.json` with
  `{"private": true}` when the target has none.

Not in this release (still open): a file picker, a month picker, a time field and a colour field.

# Migrating to v1.36.0

## Fit and wrapping fixes in the design module, design-mcp version

Nothing to do in the apps; check screens that relied on the old behaviour.

- `Segment`: options keep their words at every width (before only under 744 px). An option whose
  label needs more room takes it and the others share the rest; a long label in a narrow pane on a
  desktop is no longer cut with an ellipsis.
- `ButtonRow`: buttons keep equal widths while their labels fit; a longer label is no longer clipped,
  the row wraps instead.
- `Banner`: with an action, the action moves under the text (aligned with the text) once the text
  would get narrower than `--ds-banner-text-min` (new token, 200 px).
- `MonthHead`: the title no longer breaks inside a word; the figures beside it move under it when
  both do not fit.
- `Stepper`: the value never wraps.
- `Trend`: no longer stretches to the width of a flex column.
- `EmptyState` and other texts on `--ds-text-measure`: the measure is 36ch (was 30ch), fewer lines
  with a single word.
- Icons: new `copy`.
- `design-mcp` reports its release tag as the server version (built with
  `-ldflags "-X main.version=<tag>"`; `dev` when built from source).
- Docs site: layout audit (`pnpm layout-audit` in `site/`), stacked tables and full-width examples
  on a phone, inline code that wraps only between names, anatomy leader lines behind the example.

# Migrating to v1.35.0

## Docs: playground, anatomy, brand builder (design docs, MCP)

Nothing to do in the apps.

- Component pages for the simple controls (Button, Field, Slider, Chips, Banner and others) have a
  playground: the props as controls, the component live, the JSX to copy.
- Twelve component pages (Button, Field, List, Chips, Segment, Search and others) show the anatomy:
  numbered parts with their class and the tokens each part reads, with values. The `.md` twins and
  the MCP `get_page` carry the same as a table.
- Foundations, Brands has a brand builder: pick the core colours, shape and elevation, see a template
  in a phone frame, check the contrast pairs, copy or download `brand.css`.

# Migrating to v1.34.0

## Docs: status, changelog, agent menu (design docs, MCP)

Nothing to do in the apps.

- Every component has a status (`stable`, `beta`, `deprecated`), the release it came in (`since`) and
  the newest release whose notes name it (`changed`): in the page head, as a badge in the menu,
  in `components.json` and in the MCP tool `get_component` (Go: `designdocs.Component` gains
  the fields Status, Replacement, Since and Changed). `NumberField` and `HeadingLevel` are `beta`.
  New components without an entry in `site/content/component-status.yaml` count as new in the next release.
- New pages `getting-started/changelog` (built from this file) and `getting-started/contributing`;
  component pages list the last releases that changed them under "Changes".
- The page head's "Copy for agents" has a menu: view or link the Markdown, open the page in Claude
  or ChatGPT, set up the MCP server. Every page links "Edit this page" and "Report a problem".
- Templates: six whole screens (overview, list, list and detail, form, settings, first start) in
  the shell, live at phone and desktop width, as `.md` and through the new MCP tool `get_template`
  (without a name it lists them). The MCP server now has seven tools; the AGENTS.md block names it
  (`go tool frontend-registry sync` updates the block).
- Examples have a width switch (Fit, Phone, Tablet, Desktop): the example in a frame of that width.
- The Agents page sets up the MCP server per client (one-click for Cursor and VS Code); three agent
  skills (`design-build-page`, `design-check-ui`, `design-upgrade`) are published at
  `.well-known/agent-skills/index.json` for `npx skills add <site>`.

# Migrating to v1.33.0

## Docs review fixes (design, toast, MCP)

Registry modules `design` and `toast`: after the pin bump `go tool frontend-registry sync`. Nothing
else to do; the visible changes are small:

- Prerendered pages hydrate without a mismatch: `ToastRegion` renders its portal after hydration,
  `useBreakpoint` gives `phone` on the server and while hydrating (then the window's; an app
  without SSR sees no change).
- `Initials` with a `fill`: the fill is drawn 16 % darker (`--ds-initials-shade`), so the 14 px
  letters keep 4.5:1 on every data colour (orange was 4.2:1). Without `fill` nothing changes.
- A masked `Amount` (`data-masked`) shows its dots in `--ds-color-text-muted` instead of
  `-subtle`. `--ds-color-text-subtle` is for icons, chevrons and decorations only (3:1), never words.
- New `HeadingLevel level={2|3|4}`: `Hero` and `LargeTitle` inside render `<h2>`… instead of
  `<h1>` (a page shown inside another page); the look stays. CSS that targets
  `.ds-largetitle h1` should use `.ds-largetitle > :is(h1, h2, h3, h4)`.
- `Search` names its `role="search"` landmark with the placeholder; a `Table` wider than its box is
  a Tab stop (tabindex 0) so a keyboard can scroll it.
- MCP (`cmd/design-mcp`, package `designdocs`): one synonym table for everyday words in English and
  German (`site/content/synonyms.yaml`: checkbox, Dropdown, modal, Fehlermeldung, spinner, Abstand,
  Fehler, Formulare, Zahlen, writing …) used by `search_components`, `get_tokens`, `get_guideline`
  and the docs search; several words score as a sum (any word may miss). `check_snippet` also
  reports a missing required prop (`IconButton` without `label`), an empty `label`/`aria-label`,
  two fields side by side in an own flex or grid box instead of `FieldRow`, and an unknown
  capitalised tag. Go: `designdocs.Contrast` gains `Text` and `On` (an "on" token against its own fill).
- Docs: amounts and numbers take `NumberField` (rule `forms.decimal`), dates `<Field type="date">`
  (new rule `forms.date`); `components-index.json` and `synonyms.json` beside `components.json`.

# Migrating to v1.32.0

Three changes released together as v1.32.0: German search terms for the docs, controls review package A, and the new `keyboard` module.

## German search terms

German search terms for the design docs; nothing to do in the apps.

- Every component has German search terms (`site/content/component-keywords.yaml`: Betrag,
  Datum wählen, Zeitraum, Schalter, Hinweis …). The docs site search, `components.json`
  (`keywords`), the Markdown twins and the MCP server use them: `search_components` finds
  "betrag eingeben" (NumberField) or "datum wählen" (Field), and when no component matches every
  word of a query it returns those matching some. Go: `designdocs.Component.Keywords`.

## Controls review package A

"Paket A" of the controls review (2026-12-19): the fixes that do not wait for a library choice.
Registry modules `design` and `toast`: after the pin bump `go tool frontend-registry sync`. No Go
change, no npm package. Lab test `examples/design-lab/e2e/v131.spec.ts`; the parser's cases in
`frontendregistry/testdata/design_test.mjs`.

**Breaking against v1.30.x** (an app that only bumps the pin meets these):

- Toasts (`toast` module, `ToastRegion`, the design module's `Toasts`): a toast's element no longer
  carries `role="status"`/`"alert"` and `aria-atomic`; it has `data-role` instead. The region holds
  two live regions that stay mounted (`.toast-live`, `role="status"` and `role="alert"`, visually
  hidden by toast.css) and the new toast's words are written into them: a live region inserted
  with its text was often not read by VoiceOver in Safari, and the region rendered anew on a
  modal's open or close read its toasts twice. The region's element is made once and moved
  between the page and the topmost modal (`toastRegion(…, { followModals: true })`). A test that
  finds a toast by `.toast-region [role=status]` uses `[data-toast-id]` (or the text); an app CSS
  rule on `.toast-region > [role=…]` uses `[data-role=…]`; `.toast-region > *` now also matches the
  two live regions (hidden; they are `position: absolute`, no flex item).
- `Field type="number"` renders `type="text"` with `inputmode="decimal"` (the app's `inputMode`
  wins). The app's `onChange`/`onBlur`/`onInput` get `e.target.value` as the plain number text
  ("1234.5" for "1'234.50", "1234,50" or "1.234,50"; "" when the text is no number), as a native
  number input gives it; the field keeps the typed text. `min`, `max` and `step` are no longer on
  the element (no browser check, no spinner, no wheel). Better: `NumberField` (below).
- `SelectField`: a placeholder shows in the muted text colour. The button is named by
  `aria-labelledby` (label and shown value).
- The `Stepper`'s and the slider stepper's −/+ at min/max are `aria-disabled` (still dimmed) and
  keep the focus; `disabled` only when the whole control is.
- `Button busy` is `aria-disabled` and ignores clicks (a form's submit too) until busy ends; it is
  not dimmed.
- On a phone (below 744) a full-width `Segment`'s options are equally wide where their words fit
  (iOS); a longer one keeps its words and the others share the rest (its label no longer shrinks to
  an ellipsis; a segment too narrow for its words is still a `ds-segment-cut` finding). Screenshots
  of segments change.
- `StatBand`: in a band below `--ds-cq-stats` (two figures a row) a figure's `action` stands under
  the figure on its text edge (it covered the label "Fehler" at 390).
- The field's unit (`unit`) is no longer `aria-hidden`: it has an id in the input's
  `aria-describedby` (also the app's own `aria-describedby` is kept, added to the module's).

New:

- `NumberField` (Design.tsx): `value: number | null`, `onChange(number | null)`, `decimals`
  (shown at least, never rounded: 12500.5 with `decimals={2}` is "12’500.50"), `locale` (default
  de-CH), `integer`, `invalidText`, `unit`, `action`, the field frame. Text that is no number keeps
  the value at the last good one and shows `invalidText` with `aria-invalid`.
- `parseNumber(text, locale?)`, `formatNumberInput(value, { locale, decimals })` and
  `numberMarks(locale)` in design-core.ts, for an app's own number reading: "1’234.50",
  "1'234.50", "1234,50", "1.234,50", "1,234.50", "−84.60", "12.–", "CHF 120", "15 %"; `undefined`
  for an empty text or one that is no number (never a mark dropped: "1.23.4" is no number). A
  single mark is the decimal mark except the locale's own group mark before exactly three digits
  (de-DE "1.234" = 1234; de-CH "1.234" = 1.234).
- `SelectField options` (the list sheet's options): `value` is then the key and its label shows;
  `id`, `disabled`.
- `ChoiceCards`: a line icon given as `art` (`art={<Icon name="timer" />}`) is drawn as `icon`
  (it filled the 75 pt square).
- `Table onRow`: rows are Tab stops (focus ring), Enter or Space opens.
- `InfoTip`: the button is the popover's invoker (`popoverTarget`): a second tap closes it (it
  opened again).
- `Lightbox` keeps `onClose` in a ref: an inline handler no longer closes, refocuses and reopens it
  on every render of the parent.
- `Inspector`: closing it with the focus inside gives the focus back to what had it before.
- Toasts: a finger on a toast (touch, pen) holds the timers like a mouse over it, until the next
  press outside the toasts: an Undo stays reachable on a phone.

App side (no module change needed, only when you use them): forms whose options are `Row check`
(struck through when checked, it is a task) use `Row select` or `toggle`; an app with
`<input type="number">` of its own moves to `NumberField` or reads with `parseNumber`.

## Keyboard module

- New registry module `keyboard` (soft keyboard, no React), required by `pwa-shell` and `sheet`:
  `go tool frontend-registry sync` adds `src/foundation/keyboard.ts`; `check` reports it missing
  until then. Owner's find on an iPhone (iOS 26): a tapped field often stayed under the keyboard and
  its accessory bar. Cause: iOS shrinks only the visual viewport; the shell followed it, but nothing
  scrolled the field inside `<main>` or a sheet's body, and sheets stayed on the layout bottom,
  behind the keyboard.
  - The focused field, with its label, help and error (`data-keyboard-reveal`, set by the design
    module's fields; else a wrapping `<label>`), is scrolled into the visible part of every scroller
    around it when the keyboard opens, when the focus moves on and when the visible height changes
    (again after the keyboard's animation). A field already in view stays; a moved one goes to the
    upper middle, 24 px clear of the edges. `scroll-padding` of a scroller is respected (sticky heads).
  - Sheets sit on the keyboard: `dialog[data-sheet]` and `dialog.ds-sheet` read `--keyboard-inset`
    (bottom) and `--keyboard-viewport-height` (max-height, the body scrolls); the centred dialog from
    744 px also `--keyboard-viewport-top`. Set on `<html>` only while the keyboard is up.
  - `pwa-shell`'s `viewport.ts` re-exports `takesTyping`, `keyboardIsOpen`, `documentNeedsReset` and
    `KEYBOARD_MIN_HEIGHT` from `keyboard.ts`; imports keep working. An app's own position: fixed
    bottom bar can use `bottom: var(--keyboard-inset, 0px)` the same way.
  - A page without the shell and without a sheet calls `watchKeyboard()` once (it returns the stop
    function); the document is then scrolled like any other scroller and kept when the keyboard closes.
  Lab tests: `examples/design-lab/e2e/keyboard.spec.ts` (visualViewport stood in, WebKit and Chromium
  at 390 px), `frontendregistry/testdata/keyboard_test.mjs`.

# Migrating to v1.31.0

Documentation and agent tools for the registry module `design`. No Go API change; no component,
token or look change.

- Docs site: https://platform-upstream.github.io/app-foundation/ (every component with live
  examples, props, rules, do and don't; foundations, patterns, writing, accessibility). Every page
  is also Markdown (`<page>.md`), with `llms.txt`, `llms-full.txt`, `components.json`,
  `tokens.json` (W3C design tokens, modes in `modes/`), `icons.json` and `rules.json`.
- New module files of `design` (after the pin bump `go tool frontend-registry sync`):
  - `AGENTS.md`: a managed block `design` between `<!-- frontend-registry:begin design -->` and
    `<!-- frontend-registry:end design -->`, appended to the app's `AGENTS.md` at the registry
    target (for an app with `-target web`: `web/AGENTS.md`). The rest of the file stays the app's;
    `check` compares only the block. Agents that start at the repository root need a pointer: one
    line in the root `AGENTS.md` (or `CLAUDE.md`: `@web/AGENTS.md`). The image build that runs
    `frontend-registry check` needs `AGENTS.md` in its context (a `.dockerignore` with `*.md` or a
    `COPY` list without it fails the check with "missing").
  - `scripts/eslint-design.mjs` and `scripts/stylelint-design.mjs`: lint rules (raw controls,
    `type="number"`, unknown icon names, a second primary action, `alert()`, raw look values,
    undefined tokens, `position: fixed`). Optional: the setup is in each file's head
    (`pnpm add -D eslint @typescript-eslint/parser stylelint`); an app's own icons from
    `registerIcons` go into `design/icon-name`'s `extra` option. Stylelint needs Node 22.22+.
- MCP server for coding agents: `go run github.com/platform-upstream/app-foundation/cmd/design-mcp@v1.31.0`
  (stdio; tools `search_components`, `get_component`, `get_tokens`, `find_icon`, `get_guideline`,
  `check_snippet`).
- `frontend-registry`: a registry file may carry `"block"`, a managed block inside a file the app
  shares (docs/frontend-registry.md).

# Migrating to v1.30.1

- `Trend` pill (F184, owner's find 2026-12-10): corners like a small panel (`--ds-trend-radius`,
  the box radius, 10 px by default) instead of the circle's 50 %, which drew an ellipse on the wide
  pill. A rounder shape preset ends in a stadium, never an oval. Screenshots with a pill change.
  After the pin bump `go tool frontend-registry sync`; nothing to delete in the apps.

# Migrating to v1.30.0

- `Trend` pill (F183, owner's find 2026-12-10, Finanzguru's pill as the model): more air and a
  calmer figure. 8 px before the arrow (was 4), 6 px to the figure (was 4), 10 px after it (was 8),
  the figure at medium weight (was semibold), 26 px tall (was 24). New tokens
  `--ds-trend-pad-start`, `--ds-trend-pad-end`, `--ds-trend-gap`, `--ds-trend-weight`. A pill is
  about 8 px wider: in a tight row a long title may wrap one line earlier. Screenshots with a pill
  change. After the pin bump `go tool frontend-registry sync`; nothing to delete in the apps. Lab
  test `examples/design-lab/e2e/v130.spec.ts`.

# Migrating to v1.29.0

Five fixes from the v1.28.0 round (fundament register F177-F181), all in the registry module
`design`: after the pin bump `go tool frontend-registry sync`. No Go change. Each fix has a lab
test (`examples/design-lab/e2e/v129.spec.ts`; F181 in `frontendregistry/testdata/design_audit_test.mjs`);
the contrast, StatBand, chip, title and audit tests failed before the fix. F178 and F179 have a case in the kit (section "Neu in v1.29").

**Breaking against v1.28.x** (an app that only bumps the pin meets these):

- Dark red (F177): `--ds-hue-red-night`, the default of `--brand-negative-dark`, is Apple's
  accessible night red `#ff6961` (was systemRed `#ff453a`). Red text and a red `Trend` pill now
  hold 4.5:1 on the raised layer (toast, popover, menu) and on a fill on the page in dark too
  (measured in Chromium by the lab test): a red pill on `--ds-color-bg-raised` was 4.30:1 (text
  4.50), on a fill 4.16:1 (text 4.36); now 4.79:1 at the lowest of every lab brand. A fill inside
  a box (a control in a group) stays darker: red text there is about 4.4:1 (no module part puts
  red text on it; register F182). Dark screenshots with red change slightly. The light image is
  unchanged (red, green, raised and fill keep their values; a test checks).
- `IconChip text` (F179, also `LogoTile fallback={{ text }}`): the letters are generated content
  (`data-text` on `.ds-ichip`, drawn by `::before`), as `Avatar`'s initials, no longer a text node.
  A link or button named by `aria-label` around the chip ("Color öffnen" around "C Color") no
  longer fails axe `label-content-name-mismatch`. A test that reads the chip's text
  (`toHaveText('Fi')`) reads `data-text` instead (`toHaveAttribute('data-text', 'Fi')`). An app's
  own `::before` on `.ds-ichip` would replace the letter.
- `StatBand` (F178): a figure with `aside` or `action` keeps its `delta` and `context` under the
  chart over the figure's full width (the chart's and the action's columns included; they stood
  in the first column beside an empty room and a context was cut after two lines at 46-83 px).
  Value and label stay beside the chart. Screenshots of such figures change: the context is
  wider and wraps less.

Fixed without an API change:

- `design-audit` `ds-glued-text` (F181): a text scrolled out of a scroller above or below its edge
  (overflow other than visible on that axis) is no longer compared with the text beside it. A
  sheet's last row under the body's end no longer "touches" the foot's button (ferien "Ausgabe
  erfassen" at 375×667 with the deepest step: "two texts touch with 1.6px"). Findings that came
  only from this are gone; text cut at the side was already left out.
- `LargeTitle` (F180): while the app loads (before the person's first pointer, key or history
  input) a head is fitted in its layout effect, before the first paint. A page that mounted in a
  commit after the frame's animation callbacks was painted with its title beside the logo and
  moved ~43 px a frame later (cls 0.05-0.08 on a 375 phone under CPU throttling, finance
  `/income`, `/wealth`, `/report`). After the first input every fit stays in the frame's animation
  callbacks: a navigation reads no layout of the head in its task (F150, F168). Lab: six cold
  loads of a stacked title at 320 under 4x throttling, cls 0 (was 0.064); a route switch 0.006.

New:

- `--brand-positive-dark` (F177; default `--ds-hue-green-night`, `#4cc76b`): the green of text,
  marks and the green pill in dark, as `--brand-negative-dark` is the red's. A brand whose dark
  grounds are lighter than the module's sets lighter tones for both (the lab's Omni on
  `#3a3a37`: `#ff9088` and `#60d27e`; its old red `#ff7a70` was 4.17:1 as a pill on its raised
  layer, the module's green 4.34:1). In `BRAND_KEYS` for `/brand.json`.
- Kit contrast table: "negative on raised" and "positive on raised" (dark: the lightest ground).
- Lab test (F173 extended): every trend pill tone and red and green text on page, surface,
  nested, raised and fill, light and dark, every lab brand, at least 4.5:1. Pills on a fill only
  in dark: a fill is a control's ground (switch, segment, search, secondary button), no pill
  stands there, and in light they are 4.04-4.41:1 there; changing that would change the light
  image.

### Dark grounds of your own (F177): listen, read, chat, ferien

An app that sets its own `--brand-raised-dark` or `--brand-fill-dark` lighter than the module's
checks red and green on them in dark (the kit's contrast table shows "on raised"; for pills the
lab test's way: the pill on the ground, composited). Below 4.5:1 it sets `--brand-negative-dark`
and `--brand-positive-dark` in its brand file (a brand value, not a transition). Computed from the
brand files (opaque grounds, the module's red `#ff6961` and green `#4cc76b`):

- **listen** (`--brand-raised-dark: #263a33`): red text 4.29:1, red pill 4.00, green pill 4.46 →
  set `--brand-negative-dark: #ff857d` (text 5.13, pill 4.72; on its fill `#22332e` 5.13 as a
  pill) and `--brand-positive-dark: #5cd07a` (pill 4.88). Check a toast with an error in dark.
- **chat** (`--brand-fill-dark: #2a2e36`): red pill 4.44 → `--brand-negative-dark: #ff746c`
  (pill 4.75) if a red pill or red text stands on a fill; text alone holds (4.83).
- **read** (`--brand-fill-dark: #3d3d3a`, own `--brand-negative-dark: #f0a097`: pill 4.73) and
  **ferien** (`--brand-fill-dark: #19282a`: 5.02): nothing to do.

### Delete list per app (transitions from the register, column "Übergänge")

- **console**: nothing to delete (F178). The German wording "laufen · {n} Fehler" may stay (a
  choice of words, not a transition). Check the overview at 1024 and 1180 (Chromium and WebKit
  iPad): the contexts of Jobs and Vorfälle are no longer cut.
- **directory**: nothing to delete (F179; the fixtures give color and console an icon as in
  production). An app without an icon in the start launcher now passes axe
  `label-content-name-mismatch` with its letter; a test reading the chip's text reads `data-text`.
- **every app**: nothing to delete for F177 (there was no transition); dark red is lighter.
- **ferien**: nothing to delete for F181 (there was no transition; the finding showed only in a
  diagnosis run at the deepest step).
- **finance**: nothing to delete for F180; `/income`, `/wealth`, `/wealth?tab=property` and
  `/report` at 375×667 should show no cls from the head any more (the phone title of `/report`
  without the month is content, it may stay).

# Migrating to v1.28.0

The fixes and two owner decisions from the v1.27.0 round (fundament register F70, F168-F176).
Registry files change in `design`: after the pin bump `go tool frontend-registry sync`. Go: `appicon`, `profile`, `server`. Each frontend fix has a
lab test (`examples/design-lab/e2e/v128.spec.ts`) that failed before it; the Go parts have tests in
their packages, the audit rules in `frontendregistry/testdata/design_audit_test.mjs`.

**Breaking against v1.27.x** (an app that only bumps the pin meets these):

- `Row swipe` / `swipeRelease` / `swipeArmed` (F170, owner 2026-12-08): a full swipe commits past
  **half** the row as in Mail (`SWIPE_COMMIT` 0.5, was 0.6), and never before the side's actions
  are fully out and a finger's slip of 24 px beyond (`swipeCommitLine(actionsWidth, rowWidth)`,
  `SWIPE_OVERSHOOT`: three actions wider than half a narrow phone row open first). A test that swipes to 50-60 % to open a row now runs the first action:
  swipe to the actions' width instead. `commit` still takes another share.
- `appicon.Serve` (F169): an app without an icon (or an unknown key) gets **204 No Content** without
  a body instead of 404 `{"error":"no icon"}`. The `<img>` fails the same way (`LogoTile` shows its
  `fallback`), but the browser logs nothing; a 404 was one console error per tile. A test that
  expects 404 asks for 204.
- `profile.Handler` (F171): any request of an Access service token other than GET is refused with
  403, also when `identity.Middleware` resolved the token to a person
  (`identity.Options.ServiceTokens`; that mapping then decides who it is), and so is a token that
  acts for someone else (`X-Act-For`). Settings are the person's own; an agent only reads them.
- `--ds-trend-negative-bg` (F173): a red `Trend` pill has a 6 % ground in light mode too (was 10 %;
  dark kept 6 %): the red holds 4.5:1 on the page and nested tones (on #f2f3f6 it was 4.47:1, in
  omni's palette 4.32:1). Screenshots of red pills change slightly.
- `design-audit` `ds-shadow-clip` (F172): a scroller locked with `overflow: hidden` (a sheet's
  scroll lock on the page's main, `data-scroll-locked`) counts as a scroller (it clips at the end
  of what it scrolls, not at the window); the nearest scroller is the last ancestor asked; a modal
  `<dialog>` or an open popover ends the search (a sheet rendered inside a settings group was
  judged by the group). Findings that
  only came from these three cases are gone; real ones stay.

Fixed without an API change:

- `TopBar` / `PageTopBar` (F168): the title's room (`--ds-topbar-need`, `data-title-fill`) is
  measured in the coming frame's animation callbacks, also the first time; a route that renders its
  own top bar no longer lays out the new page a second time in the middle of the commit.
- `Row swipe` (F174): the row keeps its ground while it springs back (`data-settling`), so the
  actions no longer show through its title and meta line; once the row is back they hide at once
  (they stayed visible through the transparent row for one more `--ds-duration-spatial`).
- Deep shadows in the module's own scrollers and clips (F172, F175): new token
  `--ds-box-reach-side` (0 / 4 / 8 / 18 / 24 by elevation step, the room a box's shadow needs at
  its sides). At `flat` (the default) nothing changes. From `raised` on: `.ds-sheet__body` keeps
  `max(16, reach-side)` at its sides and `max(32, --ds-box-reach)` at its end; `.ds-disclosure__clip`
  has room for the shadow of a box inside (padding given back by a negative margin: nothing moves;
  only its content takes taps, the room over what follows does not);
  the panes of `SplitView panes` (from 1024) have `--ds-box-reach-side` at their outer side (given
  back by a negative margin: the content stays on the page's edge), at least that much at the
  hairline and `--ds-box-reach` at their end. With `floating`/`rounder` the lab shows no
  `ds-shadow-clip` in open sheets over a locked page, open disclosures with a box inside and both
  panes at 375 to 2560.

New:

- `server.Long(h, d)` (F176): one route gets `d` to read its request and write its answer
  (`http.ResponseController` moves both deadlines when the handler starts); every other route keeps
  `server.New`'s 20 s. For a large upload, an export, an image computed on request.
- `profile.Handler.ServiceTokens` (F171, owner 2026-12-08): an accepted Access service token's
  client ID → the id of the person it reads as (like `identity.Options.ServiceTokens`). GET
  `/api/me`, `/photo`, `/apps`, `/settings` answer for that person (with `Lookup` the directory
  person by that id, photo included; one named after the id only while directory cannot answer, a
  person directory does not know gets 401); anything but GET 403, unlisted tokens 401.
  The id is the one the handler keys the person by: the directory id with `Lookup` (or identity),
  the e-mail with `FromAccess` alone.
- `design-core`: `SWIPE_COMMIT`, `SWIPE_OVERSHOOT`, `swipeCommitLine`; token `--ds-box-reach-side`.
- `ds-glued-text` (F70, on main since v1.23.0): its test now also covers read-out-only text
  (`.ds-sr`) as the element after the seam and inside the element before it (a sidebar count's
  label, "2 offen|Besorgungen").

### Service tokens for the profile (F171): omni, familien-todo, cook, read, listen

The agent that verifies a deployment calls with an Access service token; the app's
Access configuration must already accept that token (`access.Config.ServiceTokenClientIDs`, e.g.
`CF_ACCESS_SERVICE_TOKENS`). Then map it to the person whose profile it may read, in the app's
config (an environment variable such as `PROFILE_SERVICE_TOKENS=<client id>=<person id>`, parsed
at start; the client ID is not a secret, the token's secret stays in the platform's secret store):

- **omni** (`internal/omni/profile.go`), **cook** (`auth.go`), **read** (`cmd/read/profile.go`),
  **listen** (`internal/httpapi/profile.go`): after `profile.New(…).FromAccess().Lookup(…)` set
  `me.ServiceTokens = map[string]string{clientID: personID}` (the directory id; without directory
  configured, the e-mail the app keys the person by). Nothing else: the handler reads the token from
  `access.CallerFrom`. A write route of the app's own stays closed to the token as before.
- **familien-todo** (`internal/web/profile.go`): `profile()` serves only members its own `authed`
  resolved. In front of it, a request whose `access.CallerFrom(r.Context())` carries a
  `ServiceToken` goes to `s.Profile.ServeHTTP(w, r)` directly (no identity context: the handler
  resolves the token itself), and `cmd/server/main.go` builds the handler with
  `profile.New(db, people, web.ProfilePrefix).Lookup(srv.People)` and sets `ServiceTokens` (the
  member's directory id; the handler answers 401 for any other token, 403 for any write).
- Test per app: a GET of `/api/me` (familien-todo `/api/profile`) with
  `access.NewContext(ctx, access.Caller{ServiceToken: "agent"})` answers the mapped person, a PUT of
  `…/settings` 403.

### Long routes (F176): sticker

`server.New` keeps 20 s for every route. Wrap only the routes that need more:
`mux.Handle("POST /api/…/upload", server.Long(upload, 5*time.Minute))` and the same for the cut-out
(Freisteller) route; then drop the server-wide 5 minutes.

### Delete list per app (transitions from the register, column "Übergänge")

- **directory**: `internal/api/icons.go` `noIconWriter` and its use (call `i.icons.Serve(w, r, …)`
  directly; F169). `web/e2e/api.ts` keeps answering 204 for an app without an icon (that is now
  the real answer): drop the "Übergang F169" note there.
- **console**: `gateway/appicons.go` `noIconWriter` and its use, the "Übergang F169" comment
  (F169).
- **finance**: `web/src/styles/fin.css` block "Übergang F173" (`.bg-sunken .ds-trend {
  --ds-trend-negative-bg: … }`); the comparison pills in the report's `bg-sunken` boxes hold 4.5:1
  with the module's ground (F173; check the Monatsbericht from 820 with axe).
- **sticker**: the server-wide 5-minute read and write timeout → `server.Long` on the upload and
  the cut-out route (F176, above).
- **directory, console, listen, chat, cook, ferien, read**: nothing to delete for F172/F175 (the
  findings came from the module); run the audit once more with `profile.elevation = 'floating'`,
  `profile.shape = 'rounder'`: `ds-shadow-clip` should be gone in sheets, disclosures, open
  search and the panes. What remains is the app's own scroller or clip (give it
  `--ds-box-reach` / `--ds-box-reach-side`, as the module does).
- **familien-todo**: nothing to delete (F174 fixes the swipe rows of tasks and shopping); the full
  swipe now commits at half the row (F170): a test that swipes 50-60 % to open asks for less.
- **omni, familien-todo, cook, read, listen**: switch on `ServiceTokens` (above, F171); nothing to
  delete.
- F168, F70: nothing to delete.

# Migrating to v1.27.0

Radii and shadow as a person's choice (fundament register F164) and app icons for app lists
(F165). Registry files change in `design` and `profile` (`public/profile-theme.js` too): after
the pin bump `go tool frontend-registry sync`; an app whose Dockerfile copies registry files into
a check stage copies `public/profile-theme.js` there as before. New Go package `appicon`. Both
are on the kit page (section "Neu in v1.27: Rundung und Schatten wählbar, App-Icons") and have lab
tests (`examples/design-lab/e2e/v127-look.spec.ts`).

**Breaking against v1.26.x** (an app that only bumps the pin meets these):

- `/settings` (`ProfileSettings`): light and dark moved from "Allgemein" into a new group
  "Darstellung" (`profile.appearance`), together with "Rundung" and "Schatten". The row is now
  called "Erscheinungsbild" / "Mode" (`profile.theme`); a test that finds the segment by the name
  "Darstellung" asks for "Erscheinungsbild". "Allgemein" shows only the language and the app's
  `general` rows (none: no group). An app whose look is not the person's to change (kids'
  games) passes `look={false}`; light and dark stay with `themes`.
- `--brand-shape` / `data-ds-shape` has five steps: `sharp` (Eckig, boxes 6), `medium` (Knapp, 10,
  the default, unchanged), `soft` (Weich, **18 instead of 14**; controls, fields, segment and leads
  12, tags 8, hover 12), `round` (Rund, 24) and `rounder` (Sehr rund, 28). The hover surface is
  exactly concentric everywhere (box minus 6): `sharp` hover 0 (was 2), max radius 6 (was 8).
  omni (`soft`) gets rounder boxes; to keep 14 there is no step (open question to the owner).
- `--brand-elevation` / `data-ds-elevation`: `flat` (Aus, default, unchanged), `raised` (Leise:
  a 0.5 px hairline at 6 % and a soft drop, **was** a 1-2 px shadow), `medium` (Mittel), `deep`
  (Tief), `floating` (Schwebend, no line, a cool grey). A step now draws **in a grouped list too**
  (`data-ds-list="grouped"` used to drop the whole ring, shadow included). finance sets
  `data-ds-elevation="raised"` with `grouped`: its boxes had no shadow so far and get Leise now. To
  keep today's look (owner 2026-12-08: the standard stays today's picture) remove
  `data-ds-elevation="raised"` from `index.html` and `--brand-elevation: raised` from `brand.css`.
- The box ring is `--ds-group-ring: var(--ds-box-line), var(--ds-box-shadow)`; a grouped list
  empties `--ds-box-line-std` instead of setting the ring to `none`. App CSS that sets
  `--ds-group-ring` itself still wins (and then ignores the person's shadow: check, register F164
  column "Übergänge"). In dark mode every step is the box line of today (no shadow).
- `.ds-content` and the list column of `SplitView panes` end at least `--ds-box-reach` below the
  last box (0 at `flat`: unchanged; up to 52 at `floating`) so the shadow is not cut.
- `LogoTile` stands in the skeleton tone (`.ds-ichip--loading`) until its picture has loaded; with
  `fallback` it shows that chip when the picture fails.
- `design-audit`: new rule `ds-shadow-clip` (a box's shadow cut by an ancestor that clips or
  scrolls, at 2 % opacity; the window's edge does not count). A box in the app's own scroller or
  `overflow: hidden` wrapper with too little room under or beside it trips it once a person picks
  a deeper step: give the wrapper padding of `var(--ds-box-reach)` (bottom) or let it overflow.

New in `design`: `LookPicker` (a settings entry with steps as pictures; radio group with arrow
keys), `LookSwatch`, `LogoTile fallback`, tokens `--ds-radius-*` per step,
`--ds-shadow-quiet|medium|deep|floating`, `--ds-box-line`, `--ds-box-reach`; in `design-core`
`LOOK_STEPS`, `LOOK_STORAGE`, `LOOK_ATTR`, `applyLook`, `lookDefault`. New in `profile`: `useLook`,
`LookSettings` (the two pickers for an app with its own settings page), `ProfileSettings look`.
`profile-theme.js` sets `data-ds-shape-choice` / `data-ds-elevation-choice` from localStorage
`profile.shape` / `profile.elevation` before the first paint; these win over the brand preset.
Nothing for the CSP: attributes, no inline style.

What an app does: bump, sync, run its audit with a deeper step once (`localStorage` in an
`addInitScript`: `profile.elevation = 'floating'`, `profile.shape = 'rounder'`) and fix own radii
(`border-radius` with numbers in app CSS instead of `--ds-radius-*`) and own rings. omni: decide
`soft` (18) or `medium`; finance: drop `raised` (above).

## App icons in app lists (F165): directory and console

`appicon.New(Options{Resolve, Dir})` fetches an app's icon inside the cluster, checks it, caches
it (memory + `Dir`, a day, then refreshed in the background with the app's ETag) and
`Serve(w, r, key)` answers `GET /api/v1/apps/{key}/icon` (ETag, 304, 404 without an icon). Only
what `Resolve` returns is fetched; the dialer refuses loopback, link-local (metadata) and
multicast; a redirect stays on its host. No CSP change: the browser loads `/api/...` of its own
origin. In the frontend `LogoTile src={'/api/v1/apps/' + key + '/icon'} fill fallback={…}` (the
list's glyph as fallback: same size, shown on 404).

**directory** (Start, Apps, Matrix):

1. `internal/kube/kube.go`: read each Ingress rule's backend (`spec.rules[].http.paths[].backend.service.name`
   and `.port.number`) into `exposure.Ingress` (`Service string`: `http://<name>.<namespace>.svc.cluster.local:<port>`,
   the path `/` or the first path; a named port: read the Service, or skip the icon).
2. Server: one `appicon.Icons` (Dir under the app's data volume, `Resolve` = key → that Service URL,
   the key the app id the API already hands out), route `GET /api/v1/apps/{key}/icon` behind the
   same identity middleware as the rest of `/api/`. A NetworkPolicy that limits directory's egress
   allows the app namespaces' Services (port of the web container).
3. Web: `components/ui.tsx` `AppIcon` renders `LogoTile` with the icon route and, as
   `fallback`, today's glyph from `lib/glyphs.ts` (`appLook`: glyph and colour, else the letter).
   The `<labelDomain>/icon` annotation stays only as that fallback glyph ("pot #6B8F5E"). Delete:
   the `GLYPHS` word list entries for apps that now show their icon only after checking each in
   the screenshot (keep the list as fallback).
4. Tests: a fake `Resolve` with `httptest` in the handler test; the web test checks the tile
   size equals the glyph size (no shift while loading).

**console** (Services, favourites on the overview; Applications/Jobs where an app is known):

1. `gateway/services.go`: read the backend Service of each annotated Ingress next to the
   annotations (same as directory, `ingressList` gets `http.paths[].backend.service`) and give
   `ServiceEntry` a `key` (the Ingress namespace/name, or the release) for the icon route; the
   hand-kept host entries (SERVICES_HOST) get none.
2. Gateway: `appicon.Icons` with `Resolve` from that list (refreshed with the directory list),
   route `GET /api/v1/services/{key}/icon` (or `/api/v1/apps/{key}/icon`).
3. Frontend `features/links/ServiceIcon.tsx`: `LogoTile` with the route when the entry has a key,
   `fallback` = today's Lucide choice (`BY_ICON` for the annotation, `BY_NAME`, `Globe2`) as an
   `IconChip` glyph of the same size; `BY_NAME` stays as the fallback table. The annotation
   `console.<labelDomain>/icon` keeps meaning the fallback glyph only (directory reads the same
   annotation as glyph + colour: one meaning, "a glyph name and an optional colour").

## Fixes from the v1.26.0 round (fundament register F157-F163, F166, F167)

What the apps found after pinning v1.26.0. Registry files change in `design` and `pwa-shell`: after
the pin bump `go tool frontend-registry sync`. Each fix has a lab test
(`examples/design-lab/e2e/v127-fix.spec.ts`) that failed before it.

**Breaking against v1.26.x** (an app that only bumps the pin meets these):

- `StatBand` (F158): the columns follow the band's own width (a container query on `.ds-stats`,
  `--ds-cq-stats` 552 = four figures at `--ds-stat-basis` and their gaps), no longer the window's
  (`width < 744px`). A band in a sheet or a side column on a desktop goes two a row like on a phone
  (four figures in a 450 sheet were three and one); a band wider than 552 in a window under 744 (a
  phone in landscape) puts its figures side by side. `.ds-stats` (not `inline`) is now an
  inline-size container: it takes its width from its parent, so a band inside a box that sizes to
  its content (an `inline-flex`, a float, an `auto` grid column) needs a width there.
- `StatBand loading` (F163): the value's `.ds-stat__num` is there while loading too (the
  placeholder inside it) and one line of the value's type high, so its box does not move when the
  number comes (it was 17 px high and 5 px lower: a `cls` source in every band). App CSS that
  selects `.ds-stat__value > .ds-skel--stat` adds the level (`.ds-stat__num > .ds-skel--stat`).
- `Inspector window` below 900 (F166): details stand in the stop's height (half the room above the
  tab bar, `large` 82 %), not the content's, from the first frame; the page's bottom room
  (`--ds-inspector-block`) is written in the commit that shows the panel (one read of its height),
  not a frame later by the observer. A detail that fills in after the first paint (photos, an
  index, a trace) moves neither the panel nor the stage. Short details leave room under them;
  `fit` keeps a panel as high as its content (only for details complete at the first paint). At
  rest (`rest`) the panel stays as high as its content.
- `Inspector window` from 900 (F160): at most half the window (`--ds-inspector-max-window`, 50dvh)
  instead of up to the top bar; a long detail scrolls inside and no longer covers the stage's bar,
  chips and switches.
- `useSwipe` / `Row swipe` (F159): the mouse swipes too (main button, a drag on a desktop or a
  trackpad click-drag); the click that ends a mouse swipe does not open the row, the text under it
  is not selected and its link not dragged.
- `Row swipe` as in Mail (F167): a tap on an action runs it and closes the row at once (it stayed
  open until the next tap); the row follows the finger past its actions (no resistance) up to its
  width, the actions widen with it, and past the commit line (60 % of the row) the first action
  takes the whole width, its label at the row's edge (`data-armed`), and runs on release; the row
  springs back with the finger's speed (160 to 300 ms, `--ds-swipe-ms`; reduced motion: at once).
  While it springs back the row keeps the actions it showed (`data-settling`): an app that swaps
  an action on its run (read to unread, the other side and colour) shows the new one only once
  the row is closed. The widths are read once when the drag is decided, not on every move (a
  forced layout per move before). `useSwipe` returns `true` while the row settles (it returned
  nothing); `swipeOffset` follows the finger when given `rowWidth`. Screenshots of an open or
  swiping row change.

Fixed without an API change:

- `LargeTitle`, `TopBar` and `useLargeTitle` (F157): no read of `document.fonts.ready` (in
  Chromium the getter lays out the whole new page in the commit: the head waits for the
  `loadingdone` event instead), and `useLargeTitle` takes its first look in the coming frame's
  animation callbacks instead of in the effect. A tap that opens a page with a large title lays out
  the page once (read: "back to Today" two full recalculations and a long task before).
- `Row checkButton` with `swipe` (F159): the check slides with the row (it stayed and covered the
  start actions).
- `Inspector stops` (F161): the grab button shows a pressed state (`--ds-color-bg-pressed`).
- `SplitView panes` (F162): the list pane keeps its scroll position per history entry like the
  shell's main and restores it when the page comes back (Back), also while its rows still load
  (every frame for up to 1 s).

New:

- `Row liProps` (F159): a class, a style and `data-*` on the entry's own `<li>` (keyboard
  navigation, a focus return or an animation finds the entry without `closest('li')`). Type
  `RowLiProps`.
- `Inspector fit` (F166, see above).
- `useScrollMemory(ref, enabled, name)` (`pwa-shell`, F162): another scroller of a page under its
  own name; a named scroller restores its entry's position when it mounts. All scrollers share one
  store (each hook wrote its own copy before, the last writer dropped the others' positions).
- Token `--ds-cq-stats` (552), `--ds-swipe-settle` (300); `swipeArmed`, `swipeSettleMs` in
  `design-core`.

### Delete list per app (transitions from the register, column "Übergänge")

- **haus**: `web/src/app.css` block "Übergang F160" (`:is(.sel-panel, .cab-inspector).ds-inspector--window
  { max-block-size: var(--ds-inspector-max-window) }` from 900) and block "Übergang F166" (the stop
  heights under 900 and the `:root[data-ds-inspector][data-haus-panel] .app-shell-main` margin);
  `usePanelRoom` in `web/src/components/Selection.tsx` and its calls (`Selection.tsx`,
  `features/cabinet/Cabinet.tsx`); the board's own measuring of its area before `reveal`
  (`Cabinet.tsx` `requestAnimationFrame(() => board.current?.reveal(…))` may call it at once: the
  stage has its final size in the commit). `web/e2e/phone.spec.ts` pressed-state check: drop the
  `.ds-inspector__grab--button` exclusion (F161). A panel whose details are short and complete at
  once may take `fit`.
- **familien-todo**: `.check`/`.ring`, `.task*`, `.swipe-bg` (`web/src/app.css`), `enableSwipe` and
  the own swipe of `web/src/views/rows.tsx` → `Row checkButton` with `swipe` (`start`: tick off,
  `end`: move) and `liProps={{ 'data-id': … }}` for the keyboard navigation, the focus return from
  the sheet and the tick animation (tasks, done, shopping, sheet head in one go).
- **read**: `e2e/perf.spec.ts` "back to Today" and "settings" turn green with the pin (F157,
  nothing to delete); `src/web/Today.tsx` layout effect that sets the list pane from
  `session.scroll` and `src/web/Radar.tsx` `remember` (F162: `SplitView panes` brings the pane
  back itself; the main's position stays with the shell's `scrollMemory`).
- **finance**: nothing to delete for the swipe (F167): read and unread in the bookings close by
  themselves after a tap and swap only once closed (checked on a seeded instance with this
  module); the contract sheet (`features/contracts/ContractSheet.tsx`)
  shows its four figures two a row by itself (F158; check at 1440).
- **console**: nothing to delete; the stat bands are no `cls` source any more (F163; Jobs and
  Overview at 375 to 1440).

# Migrating to v1.26.0

The building blocks the apps asked for in the v1.25.0 round (fundament register F146-F155).
Registry files change in `design`, `pwa-shell` and `phone-audit`: after the pin bump `go tool
frontend-registry sync`. Every new block is on the kit page (section "Neu in v1.26", at the top)
and has a lab test (`examples/design-lab/e2e/v126.spec.ts`).

**Breaking against v1.25.x** (an app that only bumps the pin meets these):

- `StatBand` (F155, F148): the columns come from the count, no longer from the values. On a phone
  figures go two a row; up to three plain ones (no `aside`, no `action`) share one row (a band
  of five on a 375 phone wrapped by its contents before); from 744 each figure takes at least
  `--ds-stat-basis` (120) and grows. A value wider than its column makes all values of the band
  smaller together (down to 14 px of 22; a hero 18 of 34), never over the edge; below that it
  wraps. A context takes at most two lines (`--ds-stat-context-lines`) and holds both from the
  start (a loading band no longer grows when its contexts arrive; a band whose contexts are all
  short is one line taller than before). Loading, an
  `aside` keeps its column. The value sits in a new `.ds-stat__num` inside `.ds-stat__value`;
  app CSS that selects `.ds-stat__value > …` adds the level. The hairline before a figure that
  starts a row now lies in the gap (clipped) as intended, not at the figure's edge. Screenshots of
  stat bands on a phone change.
- `IconChip logo` (F149): the corner is 22.5 % of the edge (`--ds-ichip-logo-radius`), not
  `min(22 %, lead radius)`; the hairline ring is gone. A logo on white (`logoFill` off) gets a
  ring of 1.25 px in a cool blue-grey at 20 % (`--ds-border-logo`, `--ds-color-line-logo`); a filling logo gets none unless `light` is set. New
  `LogoTile src fill size label onError` judges a filling picture's rim itself (light: the ring)
  and `lightRim(img)` is exported.
- `Inspector window` (F152): on a phone the panel lies above the tab bar and the footer (it no
  longer covers them) and the page's scroller ends above it (`.app-shell-main` gets a bottom
  margin of the panel's height, `--ds-inspector-block` on `<html>`), so a stage that fills the
  page shrinks with it. From 900 it sits at the bottom right, as high as its content, no longer
  at the top under the top bar. Head and body have the page margin inside (20, was 16), as
  `ds-page-margin` asks. `<html data-ds-inspector>` is set in a layout effect (before the paint).
- `SettingRow` (F151): `hint` wraps (`subtitleWrap`) instead of an ellipsis, as in the profile menu.
- `LargeTitle` (F150) fits its title in the frame's animation callbacks instead of the layout
  effect (still before the first paint, the frame's own layout); a head without logo and buttons
  reads no layout. `AppShell` writes `--shell-nav-height`/`--shell-footer-height` in a layout
  effect: a slot that leaves writes 0 at once, one that comes back its last height (the observer
  corrects). The tab bar no longer reads its style on every inline style write on `<html>`. A
  switch that shows the tab bar and drops a footer restyles the document once (was three times).
- A red `Trend` pill has a fainter ground in dark (`--ds-trend-negative-bg`, 6 % instead of 10 %):
  the night red on the old ground was 4.45:1 (axe color-contrast on a group in dark).
- `design-audit` `ds-overlap` (F147) skips the body of a closed `<details>` (and any text
  `checkVisibility()` calls hidden). `phone-audit` `text-overflow` (F154) skips a control that
  carries `content-visibility: auto` itself while its content is not drawn yet.

New in `design`:

- `Trend good="down"` (costs, debt, prices: a rise is red, the arrow keeps the direction),
  `text` (the change as the app writes it, an amount with its currency, instead of the
  percentage; `value` still gives the direction), `context` (a muted line beside the pill,
  "ggü. 2025", wraps under it) (F146).
- `Inspector rest` (`{ title?, label?, children }`: the panel stays while nothing is chosen and
  shows it; `open` swaps in the details, closing goes back to it without a fade) and `stops`
  (`{ grow, shrink }`: below 900 a medium and a large height, the grab line a 44 button that
  switches them, `data-stop="large"`) (F153).
- `LogoTile`, `IconChip light` (F149).

## Delete list per app (transitions from the register, column "Übergänge")

- **console**: `frontend/src/styles/kit.css` block "Übergang (fundament-register,
  StatBand-Ladezustand)": `flex: 1 1 34%` and `::before { left: … }` under 768 and
  `.ds-stat__context { min-height: … }` under 1024 (F155). Check the Overview at 375 and Jobs at
  820: the module now puts four and more figures two a row on a phone.
- **finance**: `components/ui/Delta.tsx` `Delta`, the branches for `invert` and `asPct={false}` →
  `Trend good="down"` and `Trend text={fmt.money(…)} context={…}` (F146); `components/ui/Parts.tsx`
  `Fold`, `features/sync/parts.tsx` `PhoneFold`, `features/taxes/OrderExpenses.tsx`: the content
  mounted only on the first opening may mount at once again (F147, optional: it also saves work);
  `components/ui/Tiles.tsx` `KpiRow` (`@container`, `clamp(14px, 12cqi, 26px)`) → `StatBand`, or
  keep the KPI tiles and drop only the container rule if they move to `StatBand` (F148);
  `features/logos/Logo.tsx` `LogoTile` and `lightRim` → the module's `LogoTile src={logoSrc(logo)}
  fill={logo.fill} onError={…}`, and `.fin-logo`, `.fin-logo--light` (and their `::after`, the
  blue-grey 1.25 px ring) in `web/src/styles/fin.css` (F149; `.fin-logo-or*` sizes stay where
  they set a list's size).
- **haus**: `.detail*`, `--haus-panel`, `components/DetailSheet.tsx` → `Inspector window lead`
  (F152; the plan and 3D pages no longer need their own panel above the tab bar or the right
  offset of `.zoom`/`.h3d-bar`/`.h3d-reset`: the stage controls keep clear by
  `--ds-inspector-room`, and on a phone the stage shrinks); `.cab-panel`, `.cab-panel.big`,
  `.cab-grab` (`features/cabinet/cabinet.css`) → `Inspector rest={{ label, children: figures }}
  stops={{ grow, shrink }}` (F153).
- **paper**: nothing to delete for F154 (the 410 px estimate for cards with a due line is right
  on its own).
- **read**: nothing to delete for F150; `e2e/perf.spec.ts` "back to Today" should pass now
  (one full style recalculation); hiding the tab bar in the story stays.
- **color**, **garage**: nothing to delete for F151 (the settings hints wrap now; check
  `/settings` at 375).

# Migrating to v1.25.0

The building blocks the apps asked for in the v1.24.0 round (fundament register, wave "next"),
and the docked sheet on a phone. Registry files change in `design`, `toast` and `phone-audit`:
after the pin bump `go tool frontend-registry sync`. Every new block is on the kit page (section
"Neu in v1.25", at the top) and has a lab test (`examples/design-lab/e2e/v125.spec.ts`).

**Breaking against v1.24.x** (an app that only bumps the pin meets these):

- Sheets on a phone are docked (F127): bottom edge and sides of the screen, only the top corners
  round, the tab bar under the scrim; the home indicator's room is inside the sheet (the foot, or
  the end of the body without a foot). From 744 nothing changes (a centred dialog). Screenshots
  of open sheets on a phone change. An app that wants the floating card back sets
  `--ds-sheet-inset`, `--ds-sheet-gap` and `--ds-sheet-radius-bottom` in its brand file (with
  tokens); none of the apps does today.
- `design-check` reports `undefined token` (F130): a `var(--ds-*)` without a fallback that no
  scanned file defines (`var(--ds-size-160)`: the scale has no 160, the browser drops the whole
  declaration). Fix the token (the nearest size of the scale) or mark a real exception
  (`design-allow:`). Known: chat `app.css` `--ds-size-160`, `-300`, `-400`, `-560`.
- `Group long` draws its first 24 rows at once; `content-visibility` starts at the 25th (F129).
- `Row middle` takes up to two lines (`--ds-row-middle-lines`) instead of one with an ellipsis.
- `AddField`: a rejected `onAdd` no longer surfaces as an unhandled rejection; report the failure
  in the app (a toast) inside `onAdd` before throwing.
- `LargeTitle` fits its title before the first paint (F145); a hidden head (width 0, under
  Suspense) keeps its fit. A count in the title no longer makes the title line taller (F140):
  pages whose count arrives with the data do not move any more.
- `phone-audit` `covered-target` (F119): on a page that scrolled itself on load (a calendar at the
  current month) the check also sweeps from the top, and a control covered only at the start
  position is unknown, not a finding.

New in `design`:

- `Row metaLine={true}` (F143): name and amount on the first line, the subtitle (the category)
  under both to the row's end on a phone; with `middle` (the purpose) from 744 the middle and the
  amount centred beside name and category. A Finanzguru-calm booking row is `Row lead={logo}
  title={merchant} subtitle={category} metaLine middle={purpose} value={<Amount … signed
  tone="positive" />} unread swipe={…}` (the unread dot stays a mark; marking read is a swipe
  action, owner question open).
- `Row checkButton` (F134): `color` (a person's colour or a token: ring and done fill),
  `paused` (a dashed ring with a pause sign, no button), `onToggle` optional (without it the done
  check is a mark that cannot be taken back; with it a done check in a history row takes it back).
- `Row option disabled` in a `Group choice` (F131).
- `ChoiceCards compact` with `hint`: 8 from the tile's edge, a 12 px hint that may wrap (F137);
  option `icon` instead of `art`: a line icon in icon size, no picture square (F144).
- `AddField value/onChange` (controlled) and `optimistic` (F136).
- `StatItem icon`, `aside` (`Spark`, new `Ticks`), `action`, `wide`, `loading`; `StatBand loading`
  (F139).
- `SplitView panes` and `listRef` (F135): from 1024 list and detail as two full-height columns
  with their own scrollers and a hairline between them.
- `Inspector lead`, a fade out on closing, `Inspector window` (fixed at the window's edge,
  `<html data-ds-inspector>`, stage controls keep clear via `--ds-inspector-room`) (F132).
- `MediaTile` titles hyphenate (F133). Icon `pause`.

New in `toast` (F142): a press on a toast's button while a field outside the region holds the
focus keeps the focus in the field (the footer composer stays open, the region does not move
before the click).

## Delete list per app (transitions from the register, column "Übergänge")

- **chat**: fix the undefined tokens in `app.css` (`--ds-size-160`, `-300`, `-400`, `-560`; F130).
- **console**: `components/kit/Strip.tsx` (`Strip`, `Figure`, `Ticks`) and the `.kit-strip*`,
  `.kit-fig*`, `.kit-ticks*` rules in `styles/kit.css` → `StatBand` with `icon`, `aside`
  (`Ticks`, `Spark`), `action`, `wide`, `loading` (F139).
- **cook**: `.cook-add*` in `features/ShoppingPantry.tsx` and `src/app.css` (Einkauf) →
  `AddField value onChange optimistic` with a draft per list (F136).
- **familien-todo**: `.check`/`.ring` in `views/rows.tsx` (TaskRow, doneRow) and their rules in
  `app.css` (incl. `.check.paused`, `.check.done`, `.shop-row .check`) → `Row checkButton`
  with `color`, `paused`, a mark without `onToggle` (F134); `App.tsx` `keepFocus` (mousedown
  capture on `.toast-region button`, F142); `e2e/phone.spec.ts` route "Aufgabe im Sheet"
  `skip: ['ds-text-inset']` (F137); `views/plan.tsx` `ratio={3}` and `.opt-icon` (`app.css`) → option `icon`
  (F144). The task sheet is docked now (F127): check the screenshot, nothing to delete.
- **ferien**: `e2e/phone.spec.ts` routes `kalender`, `kalender-monat`: the `ready` that sets the
  scroll back to 0 (F119).
- **finance**: `.fin-brow*` in `web/src/styles/fin.css`, the own grid in
  `features/bookings/Row.tsx` and the booking rows in `features/contracts/Contracts.tsx` →
  `Row metaLine middle unread swipe` (F143; Finanzguru-calm: merchant, only the category under
  it, amount, income green with +, the dot for new). Nothing for F145 (the head mounts once).
- **haus**: `.detail*`, `--haus-panel` and `components/DetailSheet.tsx` (own panel, 180 ms leave,
  Escape listener) → `Inspector window lead` (F132); `.cab-panel` where it is the same panel.
- **listen**: `src/app.css` `.ds-media__title { hyphens: auto }` (F133).
- **paper**: `web/e2e/phone.spec.ts` `skip: ['cls']` on documents, me, profile menu, contracts,
  senders (F140).
- **read**: `.rd-split*` in `src/web/app.css`, `Today.tsx` (`listPane`, `readerPane`), `Radar.tsx`
  (`.rd-split__list`) → `SplitView panes` (from 1024, the module's split breakpoint, instead of
  1100) (F135). Nothing for F129 (the issue uses the plain `Group`).
- **sticker**: `features/album/Stickers.tsx` `MethodChoice`: the disabled method as a row without
  `option` → `Row option disabled` (F131).
- **cook**, **familien-todo** and every app with sheets: nothing to delete for F127.

# Migrating to v1.24.0

The building blocks the apps asked for in the v1.23.0 round (fundament register, wave "rc.8"),
plus fixes from the v1.23.0 review. Registry files change in `design`, `profile`, `motion`,
`toast`, `pwa-shell`, `phone-audit` and `sqlite` (Go): after the pin bump `go tool
frontend-registry sync`. Every new block is on the kit page (section "Neu in v1.24", at the top)
and has a lab test (`examples/design-lab/e2e/v124.spec.ts`).

**Breaking against v1.23.x** (an app that only bumps the pin meets these):

- `phone-audit`: new check `cls` (budget 0.05 per route, layout shifts without input); an app
  that shifts on load fails where it passed before. Causes the module removes itself: the
  settings page builds its full layout while the profile loads (only the person row waits, at
  its loaded height), the compact profile card keeps its 44 while loading, and the sidebar's
  room is reserved before the first render when index.html carries `data-ds-sidebar` on
  `<html>` (add it in apps with a sidebar).
- Profile card in the sidebar: name and role wrap to two lines instead of an ellipsis; the
  profile menu head wraps too. An app's own `white-space`/`text-overflow` overrides go.
- Profile menu: opened by a tap or click, the focus lands on the menu without a ring (keyboard
  opening still focuses the first entry). Tests that expect the first entry focused after a
  click change to a keyboard opening.
- `ProfileSettings` while loading or failing: a loading person row, or an error with "Erneut
  versuchen" (`useProfile().reload`); General, the app's groups and the account always render.
  New props `general` (rows that join language and appearance in the first group "Allgemein"),
  `logoutHref` and `onLogout` (as on `ProfileMenu`).
- `ContextMenu groups` is optional (`sections` with titles replaces it).
- `StatBand`: a figure that wraps to the next line has no leading hairline and starts on the
  first figure's edge (`--ds-clip-out` trick); an app's own separator fixes go.
- Toasts: inside an open dialog and while a field in the footer has the focus
  (`<html data-footer-typing>`, set by `AppShell`) they come at the top; the detail line
  (`toast(text, { detail })`) is visible under the text. App overrides of `.toast-region`
  for these cases go.
- `--brand-chip: regular | large` (`data-ds-chip`): `large` makes the row icon chips `md` and
  aligns the lead to the top (F68). An app that set `--ds-ichip-size` in its brand file sets
  `--brand-chip: large` instead.
- `SettingsPage` marks `.app-shell` with `data-ds-page="form"` (as `.ds-page--form`): the head
  and content of a settings or form page are centred at the form width on wide screens (2560
  no longer starts left).
- `TopBar back.phoneOnly` (and `PageTopBar`): Back only below 900; on desk, split and wide the
  page keeps its large head (the sidebar is the way back). Settings pages pass `phoneOnly`.
- Sidebar logo: one size in every app (`--ds-sidebar-logo`, the Logo's own size); `Logo small`
  in the sidebar brand line no longer changes it.
- `Row select` titles are not struck through (a pick, not a task); check rows (`check`) still are.

New in `design` (kit section "Neu in v1.24"):

- Floating controls on a picture, map or canvas (F124, F28): `Segment floating` (an opaque raised
  track with a shadow and a tinted thumb, `--ds-segment-float-*`), `.ds-float` for any button,
  `Stage` (the picture fills its box), `StageControls place` (top, bottom, top-end, bottom-end;
  they wrap, never overlap), `Inspector` (details beside the stage, not modal: no scrim, no focus
  trap, Escape closes; a bottom panel of at most half the height on a phone, a card at the right
  from 900). Like the iOS floating material and Material 3 floating toolbars, the control carries
  its own opaque surface, so its words keep 4.5:1 on light, dark and colourful pictures (lab test
  measures each option on all three, in light and dark).
- `SwitchButton` (F125): a button that switches on and off (`role="switch"`, `aria-checked`, a
  small switch at its end, `floating` for a stage, `size`). Replaces knob buttons whose state was
  only the variant.
- `Segment options[].icon` (F27, an icon over the word with `stacked`), `TextAction wrap`,
  `KeyValue dense` (F25).
- `Group choice={{ value, onChange, label }}` with `Row option` (F26): a radiogroup of rows,
  arrow keys move the choice, a check at the chosen row's end.
- `Row select` (F78, multiple choice: check at the end, the lead stays), `Row checkButton` (F33,
  its own round check in the lead column, 44 on touch, optional `ring` for a priority), `Row tags`
  (F32, pills under the subtitle), `Row middle` (F32, a middle column from 744), `Row actionsLast`
  (F76).
- `SectionHead icon`, `status` (F61, in the title line, the head keeps its height) and `hint`
  (F74, a muted line under the title).
- `StatBand inline`, `StatItem href/onClick/context`, `StatBand link` (F29).
- `ChoiceCards compact` (F122, 64 tiles with the word shown: four fit a phone sheet) and
  `allowEmpty` (a second tap clears).
- `AddField` (F36, a field with an add button, Enter adds, empties after), `Stepper` (F35, minus,
  value, plus without a slider), `Field action`.
- `ListOption hint` (a muted line under the option instead of abusing `count`).
- `ContextMenu sections` (F34, titled groups) and `MenuItem checked` (a choice inside the menu,
  `menuitemradio` with a check).
- `MediaTile`, `Shelf`, `TileGrid` (F79), `Lightbox` (F80, a modal `<dialog>`), `ActionTiles`
  (F97, one-tap entries from templates with a figures line), `.ds-flow` (F81, block spacing for
  app blocks in `.ds-content`), `SplitView detailScroll` and `detailFoot` (F75, a detail with its
  own scroller and foot).
- Select fields end a long value with an ellipsis; date fields in WebKit keep their value vertically centred (it no longer sticks to the top).

New in `motion` (F121, splash): `useFirstView(ready)` holds the session entrance until the first
view's data is there (at most `FIRST_VIEW_MAX_MS`, 5 s; `<html data-first-view="loading">`
meanwhile), `firstViewReady()` resolves then. `dismissSplash(el, { minMs, maxMs, quickMs, fadeMs })`
keeps a splash at least `minMs` only while data is missing; with data already there (warm start)
it goes after `quickMs`.

New in `pwa-shell` (F128): `lazyPage(…).preload()` returns a promise that resolves once the
chunk is here (never rejects; a failed load is tried again on the next call). A router awaits it
before it switches (`await Page.preload(); navigate(path)`): the first switch to a page shows the
page instead of the Suspense fallback React holds for 300 ms. paper's own `chunk()` loader with
`loaded()` and its promise beside `lazyPage` go.

New in `profile` (F123): `ProfileMenu onLogout` and `ProfileSettings onLogout` run (awaited)
before the sign-out link is followed: clear caches and stores there. `useProfile().reload`.

Settings route (recommendation, not enforced): the settings page lives at `/settings` (history
routing) or `#/settings` (hash routing), is a sidebar entry on a desktop, opens from the profile
card, and starts with the group "Allgemein" (`ProfileSettings general`). Its Back is
`phoneOnly`.

`phone-audit` and `design-audit`:

- `cls` (above, Breaking): Chromium only, the finding names the shifting elements, `skip: ['cls']`
  per route turns it off; `perfAudit` measures `cls` per path with the same budget.
- `ds-text-on-image` (F117) no longer reports an absolutely placed badge picture over a face's
  initials (a crown, an app corner), and text under an ellipsis or a line clamp counts only where
  it is visible. `ds-contrast` and `ds-overlap` skip transparent text (the placeholder digit of a
  rolling number), `ds-glued-text` skips the parts of a `role="img"` (F118).
- New rule `ds-table-reach` (F63): a table wider than its box scrolls sideways, its last column
  is reachable, the end fades, the scrollbar is not hidden (with `useTableReach`).
- `TopBar` large mode (F120): the bar with the copy of the head buttons is `inert` and hidden
  until the title collapses: neither Tab nor a tap reaches the copy. `openProfileMenu` lives in
  `phone-audit.ts` (re-exported by `phone-audit-tests.ts`) and clicks the card that is visible,
  not inert and hittable at its centre: an app's own copy of it goes.
- `design-codemod` (F39): a spacing under 4 beside the grid (1, 3) and a radius more than 2 away
  from every role are kept and listed as `kept`, not rounded.
- Template: the viewport meta has no `interactive-widget` key any more (WebKit logs it as a
  console error on every load; the shell follows the keyboard through `visualViewport`). Apps
  delete `interactive-widget=resizes-content` from their index.html; the audit's console
  exception for it stays for apps that still carry it.

`sqlite` (F126): snapshots on their own connection, `OpenDB` with readers and `Generation`.

`Snapshot` (and the periodic snapshots from `APP_SNAPSHOT_DIR`) now reads through a connection of its
own on the database file, inside one read transaction: requests no longer wait for a running snapshot,
writes go on (WAL), and the copy is the state at its start. Nothing to change.

New: `sqlite.OpenDB(ctx, path, sqlite.Options{Readers: n})` returns a `*sqlite.DB` that embeds the
`*sql.DB` `Open` returns (same writer, BEGIN IMMEDIATE, snapshots), so existing code keeps compiling
on it. `db.Read()` is a read-only pool of `n` connections (the writer when `Readers` is 0): send a
page's parallel queries there; keep reads that decide a write inside the write transaction.
`db.Generation(ctx)` grows after every commit to the file, from any connection or process, and stays
put otherwise. `Open` and `OpenReadOnly` reject `Readers`.

Apps: a cache keyed by `total_changes()` plus `PRAGMA data_version` on the single connection is wrong
once reads use a pool. Key it by `db.Generation(ctx)` instead, taken before the read it caches, and
delete the old key query. Example: paper switches its catalogue cache key to `Generation`, opens with
`OpenDB` and `Readers: 4`, and routes its list and detail queries through `db.Read()`.

Delete list per app (what the new blocks replace; remove after the bump, check the kit):

- All apps with UI: `interactive-widget=resizes-content` out of the viewport meta; `data-ds-sidebar` on `<html>` in index.html (apps with a sidebar); settings
  route `/settings` or `#/settings` (chat, cook, listen, read: `#settings` → `#/settings`;
  familien-todo: `#/einstellungen` → `#/settings`; sticker's album settings stay where they are);
  app rows of the first settings group into `ProfileSettings general`; the settings page's Back
  with `phoneOnly`; form pages in `.ds-page--form` or `SettingsPage`; own sidebar logo sizes.
- chat: `ListSheet` options that put a sentence into `count` → `hint`.
- console: the `openProfileMenu` workaround for the copied head buttons and the jsdom polyfills
  for `TopBar` (`Range.getBoundingClientRect`, `ResizeObserver`) and `dialog.showModal` in
  `src/test-setup.ts`; the `Strip` figures → `StatBand inline`.
- cook: `useAccount()` sign-out entry → `onLogout` on `ProfileMenu`/`ProfileSettings`; own
  portion stepper → `Stepper`; `.cook-add*` → `AddField`; list menu with titles → `ContextMenu
  sections`.
- directory: skips for the profile card in the audit; `.dir-grp__dot` → `SectionHead status`/`icon`.
- familien-todo: `OptionGrid` / `.opt-grid` → `ChoiceCards compact` (with `allowEmpty` for an
  optional answer); own "Abmelden" entry on the settings page (now in the module); toast region
  overrides; `backFor()` → `back.phoneOnly`; own check button in the lead → `Row checkButton`.
- finance: `.fin-brow__dot` and the own middle column → `Row middle`; StatBand separator fixes.
- fit: `.fit-presets` → `ActionTiles`.
- haus: knob buttons and `.ds-switch` markup → `SwitchButton`; `.detail`, `.cab-panel`,
  `.h3d-float` → `Stage`, `StageControls`, `Inspector`, `Segment floating`; own `StatBand`,
  `TextAction` and `KeyValue` overrides → `StatBand inline`, `TextAction wrap`, `KeyValue dense`.
- listen: `Tile`, `AlbumCard`, `Shelf`, `CardGrid`, `.lst-tile/.lst-shelf/.lst-grid/.lst-cover*`
  → `MediaTile`, `Shelf`, `TileGrid`; `Lightbox` and `.lst-lightbox` → `Lightbox`; `toggle` rows
  in AdminAdd, AdminInbox, Playlists → `Row select`; `src/layers.css` → `.ds-flow`.
- omni: `--ds-ichip-size` in the brand file → `--brand-chip: large`; the `ds-lead-air` audit
  skip; own splash timing → `dismissSplash`.
- paper: `Tags` in `after` → `Row tags`; `useFirstViewRise` → `useFirstView`; the catalogue cache
  key (`total_changes()` + `data_version`) → `db.Generation` (see sqlite below).
- read: `.rd-hint` → `SectionHead hint`; `.rd-split*` → `SplitView detailScroll`/`detailFoot`;
  `.ds-row-actions` at the end of `after` → `Row actionsLast`; clamp skips in the audit.
- sticker: `FormatChoice` and similar radio tiles of rows → `Group choice` with `Row option`;
  segment icons drawn by hand → `Segment options[].icon`.

# Migrating to v1.23.0

The first stable release of the design language (the v1.23.0 pre-releases are summed up here; an
app on v1.22.x reads the whole section, an app on a pre-release the last block, "Last step of
the series", with its delete list per app). After the bump: `go tool frontend-registry sync`.

**Breaking against v1.22.x** (an app that only bumps the pin meets these):

- `profile` now requires `design` (tokens, `Sheet`, `SettingsPage`): sync with `design` in the
  module list, or the module does not compile. The menu is slim; language, appearance and the
  app's settings live on `/settings` (`ProfileSettings`). `ProfileMenu sections` is a type error
  (and logs one at run time); `apps` (the other-apps launcher) is ignored.
- `ProfileMenu` adds "Abmelden" (`logoutHref`, default `/cdn-cgi/access/logout`) after the
  account entries; an app's own sign-out entry of that name is recognised and not doubled. An app
  without an access proxy sets `logoutHref` to its own sign-out or `false`.
- `profile-theme.js` is the one place that sets the inline `color-scheme` of `<html>`: an app with
  `themes` must load it in `<head>` (see "profile" below).
- `Sheet` renders its body only while open; a sheet that keeps its input takes `keepMounted`.
- `phone-audit`: `designAudit()` brings new rules (`ds-*`, listed in docs/design-language.md,
  "Checks"); an app's audit can find things it did not before. `designAudit({ ignore })` no
  longer ignores elements inside an open dialog. `PlatformRule.run(page, context)` gets the
  route's `ignore` (an app's own rules may read it; old rules without the parameter still work).
- `shell.css` declares the full layer order first: import it before any other CSS (see
  `pwa-shell` below).
- Look changes an app sees without code changes, once on `design`: flat logo tile
  (`--brand-logo-field`), segment hairlines and track ring, opaque sheets, 64 photo on the
  settings page.

New registry module `design` (handbook 0006): the shared design language as tokens,
components, React building blocks, a kit page, `scripts/design-check.mjs` and phone-audit rules;
contract in docs/design-language.md, reference app `examples/design-lab/`. Registry file changes
in `pwa-shell`, `sheet`, `toast`, `pull-refresh`, `profile` and `phone-audit`: `go tool
frontend-registry sync` after the pin bump. Every module file now compiles under
`noUncheckedIndexedAccess` (the lab's `tsconfig.foundation.json` checks it): an app that switched
the option off for the registry code may switch it on again.

- `pwa-shell`: `AppShell` also publishes the footer slot's height as `--shell-footer-height` on
  `<html>` (0px without a footer). `shell.css` starts with the full layer order `@layer theme,
  base, foundation, design.tokens, design.brand, design.a11y, design.components;` (names only):
  as the first import it fixes the order in a merged bundle, so Tailwind's preflight in `base`
  sits below `foundation` as well. An app that imports another CSS file before `shell.css` moves
  `shell.css` first or puts the same statement at the top of that file.
- `toast`: the region sits above the nav and the footer, so an action bar under a toast stays
  tappable. A dismissed toast stays with `data-leaving` (inert, `aria-hidden`, no role) while a
  finite animation runs on its element, then goes; without such an animation it goes at once as
  before. An app with its own toast CSS may add an exit animation on `[data-leaving]`. Nothing to
  change unless the app placed toasts itself.
- `phone-audit`: covered-target scrolls half the scroller per step (up to 24 steps, `coverSteps`)
  and no longer reports a control first seen at the last step when the steps ran out before the
  end; WebKit's console notice about the template's `interactive-widget` viewport key is not a
  console error any more. `nav-on-focus` keeps the scroll position after each focus (WebKit
  ignores `preventScroll`) and waits until finite animations have run out before the next check,
  so axe no longer catches a large title half-way through its fade.
- `profile`: `profile-theme.js` is the one place that sets the inline `color-scheme` of `<html>`;
  it follows `data-theme` whoever writes it, and `profile.tsx` no longer sets it. An app with
  `themes` that does not load `profile-theme.js` loses the inline value: load it (index.html, in
  `<head>` before the stylesheets). New in the script: a `data-theme` already on `<html>` in
  index.html is the app's default while the person has not chosen (no light flash for a dark app;
  `profile.tsx` shows and keeps it and stores nothing until a choice is made);
  `data-theme="system"` resolves through `prefers-color-scheme` for the theme-color and follows
  the system live; `data-from="body"` on the theme-color meta takes the page's computed background
  (the design module's page token, a run-time brand with `data-brand`) instead of the fixed
  `data-light`/`data-dark`; `data-query-key="theme"` on the script tag lets `?theme=dark` override
  the stored choice for that page (previews, screenshots, tests). `profile.css` reads the design
  tokens with its old look as fallback: an app on `design` gets the menu in its look, light and
  dark; an app without it sees no change (the other-apps tiles keep their colours).
- Adopting `design` is per app and optional: docs/design-language.md, "Migrating an app". What an
  app on it does once:
  - Dockerfile: add `design` to the `frontend-registry check -target … -modules …` line.
    `scripts/foundation-sync.sh` reads the modules from that line; without it Renovate never
    syncs the design files and `check` does not cover them. The modules `design` requires
    (`sheet`, `toast`, `motion`, `touch`, `scroll-edges`, `pwa-shell`, `phone-audit`) are
    installed and checked with it; listing them is not needed. `design` also installs
    `scripts/design-check.mjs` and `scripts/design-codemod.mjs` into the target: a Dockerfile
    whose check stage copies only some folders (`src/foundation`, `e2e/foundation`) must copy
    `scripts/` too, or `check` fails in the image build. Run the real `docker build` once after
    the switch; a local `check` does not show it.
  - Brand file: start from the lab's block of the app's brand (`examples/design-lab/src/brand.css`,
    fonts in `src/fonts.css`) and put it on `:root` in `src/brand.css`. Presets the brand sets
    (`--brand-shape`, `--brand-head`, `--brand-nav` …) also go on `<html>` in `index.html` as
    `data-ds-*` attributes: `applyPresets()` runs when the `Sidebar` mounts, so without them the
    first paint shows the defaults.
  - Pages that render their own head and foot: `PageProvider` around the `AppShell`,
    `PageTopBar` in the `topBar` slot, `PageHead` in the page (before or inside `.ds-content`);
    no negative margins in the app. A page's phone action bar goes through
    `<PageFooter><ActionBar phoneOnly>…</ActionBar></PageFooter>` and the function form
    `<PageProvider>{({ footer }) => <AppShell footer={footer} …/>}</PageProvider>`; an app's own
    footer portal or save ref can go. `Tabs` with an `href` on every item render route links
    (`nav`, `aria-current="page"`, `link` for the router) instead of a tablist. Sidebar entries take `dot: { label, tone }`; canvas charts read
    `useChartPalette()` (hex, follows mode and brand) instead of hex copies; a brand moves a
    series with `--brand-data-N` / `--brand-data-N-text`. An accent tab in the docked bar no
    longer covers its label.
  - Phone top bar: a long title no longer runs under Back and the actions (measured,
    `--ds-topbar-need`); an app's own inset workaround can go. Count pills at icons read
    `--ds-badge-bg`/`--ds-badge-ink`, sidebar entries `--ds-sidebar-weight`/`-active`.
    `ViewSwitch` items take `value` as well as `id`; `data-drop` works on any table inside
    `.ds-table-wrap`.
  - Own geometry: `--ds-size-*` has every whole px from 0 to 64 and every 4 px up to 128; spacing
    reads `--ds-space-*`, type `--ds-type-*`, radii `--ds-radius-*`.
  - CSS layers: the design CSS declares `@layer theme, base, foundation, design.tokens,
    design.brand, design.a11y, design.components;` (in `design-tokens.css` and at the top of
    `shell.css`). Tailwind v4 (`@import 'tailwindcss'`) fills `theme` and `base` (its preflight)
    below the foundation and design layers and appends `components` and `utilities` after them,
    so the preflight resets neither `.ds-*` nor the shell, sheet and toast mechanics. Import
    `shell.css` first and the design CSS before Tailwind; map Tailwind's `@theme` onto `--ds-*` where the app keeps utilities. The
    brand file wraps its values in `@layer design.brand { :root { … } }`: unlayered overrides
    would beat the `prefers-contrast`, reduced-transparency and reduced-motion rules in
    `design.a11y`.
  - Old global CSS (`button {…}`, `h1 {…}`, resets) beats every layered rule while it is
    unlayered. During the migration put it into a layer `legacy` between Tailwind's `base` and
    `foundation`. The order is fixed by the first statement the bundle meets, and `shell.css`
    declares the full list without `legacy`: a `@layer legacy;` written later lands after
    `design.components` and wins. So the app's first CSS import (before `shell.css`) is a file
    with the whole list:

    ```css
    /* src/layers.css, the first import in main.tsx */
    @layer theme, base, legacy, foundation, design.tokens, design.brand, design.a11y, design.components;
    ```

    and the old CSS goes in with `@import './legacy.css' layer(legacy);` (or wrapped in
    `@layer legacy { … }`). Layers the app adds itself (`profile`, Tailwind's `components`,
    `utilities`) follow after `design.components`. Check in the built CSS that the first
    `@layer` statement is this list.
  - Build target: `light-dark()` must reach the browser, or `data-theme` on an element (a dark
    preview, the kit) has no effect. In `vite.config.ts`: `build: { cssTarget: ['safari17.5',
    'chrome123', 'firefox120'] }` (the lab's config is the reference).
  - Look presets: medium corners (boxes 10, controls 8, hover 6) and flat lists with hairlines
    are the default; `data-ds-shape="sharp"` (6 / 4) or `"soft"` (14 / 10), `data-ds-list="grouped"`
    (also `data-ds-density="compact"`) on
    `<html>` in index.html, or the brand keys `--brand-shape`, `--brand-list`, `--brand-density`
    for a platform at run time (`applyBrand` maps them to the attributes; `applyPresets()` reads
    them from the brand file). There is no chip preset: chips follow the `--ds-chip-*` tokens.
    Further presets, each with its brand key: `data-ds-surface="v2"` (`--brand-surfaces`, the
    sidebar on the page tone and the main white; default `v1`: sidebar white, main tinted, boxes
    white), `data-ds-sel="bar"` (`--brand-sel`, a 3 px mark on the chosen entry),
    `data-ds-accent2="on"` (`--brand-accent2`, the main action in `--brand-accent-2`, default the
    ink), `data-ds-elevation="raised"` (`--brand-elevation`, a faint box shadow in light mode,
    `--ds-box-shadow`). `PRESETS` and `PRESET_KEYS` in `design-core.ts` list them.
  - Desktop presets: `--brand-head: inside` (`data-ds-head`, section heads inside their box from
    900 px), `--brand-nav: top` (`data-ds-nav`, a top bar instead of the sidebar) and
    `--brand-content-max` (the content width beside the sidebar, default 1360). Omni sets `inside`,
    `top` and 1376 px.
  - Page and box: the page has a light tint (`--ds-color-bg-page`, per app `--brand-page` and
    `--brand-page-dark`), boxes are white with a 1 px line (`--ds-color-bg-surface`, in dark lighter
    than the page). The box is at least 3.5 L* lighter than the page, 6 in dark (`BOX_GAP`); the kit
    and the lab matrix check it per brand, so a brand page like `#f7f6f2` (3.1) needs a deeper tone. Control heights come from `--ds-control-lg` and `--ds-control-sm`; controls on
    one page share one, buttons included (page head, top bar, detail head and everything beside
    the sidebar `lg`; only the phone's `ActionBar` keeps `--ds-control-xl`).
  - Type: `--brand-tracking` (default -0.011em) is the body letter spacing; a face with its own
    spacing sets 0 (Omni, Manrope). Row weights are component tokens: `--ds-row-title-weight`,
    `--ds-row-title-weight-unread`, `--ds-row-subtitle-weight`, `--ds-row-meta-weight` (Omni
    700 / 700 / 600 / 600). The chosen entry is a soft brand tone without a ring (the ring is
    keyboard focus); an app may still set `--ds-selected-ring` and `--ds-selected-ring-color`.
  - Building blocks for forms and details: `FieldRow` (fields side by side, aligned by subgrid),
    `ButtonRow` (a form's actions; from 744 px as wide as their words, at the end), `Button
    variant="text"`, `Group foot` (an action under the box instead of a crowded head), `Status
    pill`, `PageLayout variant="detail"`, `TableColumn.width` (fixed table layout). A filled button
    in a section head is drawn as secondary; on a `SuggestCard` the main action is
    `variant="primary"`. Breakpoints `huge` 1920 and `full` 2400 widen the content on large screens;
    from 1920 a box, table or head stops at `--ds-group-max` (1200), so a list page
    on a large screen wants columns or a side column (the split detail grows; its list is 440, 480
    from 2400). `TableColumn.drop` (1, 2) lets a column step aside so the title column keeps
    `--ds-col-title-min`; `PageLayout extra` adds a third detail column from 1400 container width;
    `.ds-cols--flow` stacks boxes of different height without holes; `--brand-shape: soft` is the
    rounder shape (14/10) as a brand key. `PageLayout start` puts the side column first
    only once it stands beside the main (an app that passed `start` only from the split breakpoint
    can pass it always). `DesignKit extra` takes app content after the mode switch.
  - Section heads are in ink by default (`--ds-section-color: var(--ds-color-text)`); an app that
    wants them in its colour sets `var(--ds-color-text-accent)`.
  - theme-color: `<meta name="theme-color" content="…" data-light="…" data-dark="…"
    data-from="body">` before `profile-theme.js`, with `data-light`/`data-dark` the app's
    `--brand-page`/`--brand-page-dark` (the colours of the first paint). The manifest's
    `background_color` is the light page.
  - App icons in the shell (tab bar, more sheet, sidebar, head buttons): `registerIcons({ name:
    '<path d="…"/>' })` once at start-up. The value is the SVG's inner markup on the 24 grid
    (whole elements such as `<path d="…"/>`, `<circle …/>`), not a bare `d` string: a bare path
    draws nothing. An unknown name warns in development; every `icon` prop also takes a React
    element.
  - Sheets and toasts: `design` requires `sheet`, `toast` and `scroll-edges`. An app with its own
    sheets, dialogs or toasts (Omni) moves them onto `useSheet` and the toast store; two
    mechanisms side by side fight over focus, scroll lock and the toast region. Error toasts are
    `role="alert"`, the others `role="status"`: tests that look for `status` on an error change.
    A toast holds one action; a choice of two (update now / later) is a sheet or a row, not a
    toast. A `Sheet` `foot` stacks its buttons; a row of buttons is a `ButtonRow` in the foot.
    `--ds-sheet-inset` (16) is a component token the brand file may lower.
  - Segment options that size by their words (inline, small, any from 744) are at least
    `--ds-target` wide (44 on touch); an app's own min-width for "1M"-style labels can go. Own
    icon elements take `className="ds-i"` and are sized by the slot.
  - View transitions: the shell (sidebar, top bar, footer, tab bar, the page's large title) gets
    names of its own while a transition runs and shows the new state above the page at once.
    Apps drop their own names and animations for shell parts (`rail`, `nav` …), keep naming only
    their content (`page`, `main`), and drop standing names on marks inside the page (a segment
    pill named `dx-tab` covers its label during the fade). Page fades run 140 ms
    (`--ds-duration-fast`, root and groups); a router skips the transition for changes from
    inside a page (`from?.closest(IN_PAGE_SWITCH)`).
  - Top bar title: centred where it fits, else from Back's end to the actions with an ellipsis;
    an app's own title inset can go. Audit `ds-head-overlap`.
  - Tab bar (docked): the mark slides between tabs (`.ds-tabbar__mark`); apps with their own
    `::before` marks on `.ds-tab` drop them.
  - Sheets: `Sheet` takes `lead` and `subtitle`; the foot has no band, no line until the body
    scrolls, one bottom space. An app's own sheet with a grey foot, a "Cancel" button beside the
    ×, or an extra safe-area pad moves onto `Sheet`. Audit `ds-sheet-foot`.
  - Dialogs: `:where(dialog):focus { outline: none }` (no ring round a dialog). Date fields in
    `.ds-field` no longer grow past their box on iOS; audit `ds-field-overflow`.
  - Overlays: an app's own overlay (viewer, lightbox) is a `<dialog>` with `showModal()` (or a
    popover), or a body portal with `--ds-z-overlay`; never a fixed layer inside the page. The
    new audit rule `ds-overlay` fails when the head, tab bar, sidebar or footer lies on top of an
    open dialog or `[aria-modal]` layer. Layer order: docs/design-language.md, "Layers".
  - Shell structure as attributes, never `:has()` (a `:has()` on the shell restyled the whole
    document on every badge or row change; traced: style and layout per page change about
    halved): `AppShell` sets `data-sidebar` on `.app-shell` and `data-nav`/`data-footer` on
    `.app-shell-column`, `TabBar` sets `data-dock="docked|floating"` on the column, a phone-only
    `ActionBar` sets `data-phone-only` on the footer, `showSheet` sets `data-sheet-open` on
    `<html>`, `AppShell` writes the status bar style to `html[data-shell-statusbar]`. An app's own
    rules on `html:has(…)`, `:root:has(…)`, `body:has(…)` or `.app-shell…:has(…)` move to a class
    or attribute that the page or component sets (Paper: `.app-shell-main:has(.askpage)` becomes
    a class on `main`); design-check now reports them (`shell :has()`). A `:has()` inside the page
    (a group, a row) stays allowed.
  - Focus after a sheet: closed after a tap, the focus goes back to the opener without a ring
    (`data-quiet-focus` until the next key or blur); an app's own `data-pointer` workaround goes.
  - New tokens: `--ds-sticky-top` (a sticky head inside `.app-shell-main`, under the band; an
    app's own `safe-area + topbar-height` sum goes), data colours by meaning
    `--ds-color-data-positive|negative|neutral|muted` (`-text` too; brand keys
    `--brand-data-positive…`; `chartPalette().data`), fixed to their hue so a slot order never
    turns income orange; charts of money in and out take these, not slot numbers.
  - `Group long` (or `long="media"`): rows off screen are skipped until they come near
    (`content-visibility: auto`, height from `--ds-row-estimate`); an app's own rule on long lists
    goes.
  - `LargeTitle lead` (and `PageHead lead`): an explaining sentence under the title, 16 on a
    reading measure, 8 below the title. A wrapped large title keeps tight lines
    (`--ds-largetitle-leading`, 1.2 of the fitted size).
  - `TextAction` takes a button's attributes and a ref (`disabled`, `type="submit"`, `form`, an
    anchor for a sheet); raw `<button class="ds-textaction">` can go. Row actions start every
    wrapped line at the text edge and keep their targets apart; a `ButtonRow` with a main button
    and a text action keeps the button's words.
  - Fields: a `<select>` in `.ds-field` has the text field's height on iOS too. Logo chips with
    `data-fill` keep their hairline frame over the picture.
  - Hover and selection surface: 6 from the box's sides (was 4), 4 between rows, the group pads
    2 so the first and last surface sit 6 from the box's top and bottom too; its radius is the
    box's minus 6 (medium 4, sharp 2, soft 8). Content does not move. The unread dot in a row is
    6 (`--ds-row-dot-size`).
  - Row leads that fill the row (calendar leaf, page preview, initials, `IconChip` md/lg) keep
    the same air to that surface on every side (`--ds-lead-air` = lead inset − hover inset, 10):
    the row pads 14 above and below the lead (a calendar row grows from 68 to 76), and a wrapped
    row keeps the lead at its top. A brand that makes every icon chip 40
    (`--ds-ichip-size: var(--ds-ichip-size-md)`) sets the same for all rows:
    `--ds-lead-block: calc(var(--ds-lead-air) + var(--ds-hover-inset-block)); --ds-lead-align:
    start`. New audit rule `ds-lead-air` (side and top air of a lead 36 px or higher differ by
    more than 2 px).
  - Text actions side by side: 16 px from text to text, their hover surfaces at least 8 apart,
    the first on the text edge (`Row actions`, `.ds-row-actions`). New audit rule `ds-action-gap`
    finds an app's own action rows that glue them together.
  - Navigation motion by kind: `viewTransition(update, { kind })` with `kind` `'tab'` (default),
    `'segment'`, `'page'`, `'push'` or `'pop'`. A tab, segment or page switch on touch has no view
    transition (it switches at once; the dock and head stay painted). A push or pop on touch and
    in WebKit lets only the incoming page enter (`data-motion-enter` on `.app-shell-main`, no
    snapshot); elsewhere a short cross-fade. `transitionMode(kind, env)` tells which. Call sites
    that pass nothing keep working as `'tab'`. Apps pass `'push'` when opening a detail and
    `'pop'` on back.
  - Sheets: `.ds-sheet__body` never scrolls sideways (`overflow-x: hidden`). New audit rule
    `ds-sheet-overflow` (an open sheet whose body is wider than its box).
  - `designAudit({ ignore })` no longer ignores elements inside an open dialog (O7): an ignored
    page region that holds an open sheet is still audited inside the sheet.
  - `TextAction` forwards its ref (`HTMLElement`: the button or the link).
  - On a desktop with top navigation (`data-ds-nav='top'`, 900 and wider) `--ds-sticky-top` is 0.
  - Profile menu: a second tap on its trigger closes it on touch too (the scrim no longer closes
    it on pointerdown so that the tap reopens it).
  - `Slider` is a building block of its own (no native range input): the value next to the
    label, large and live while dragging (`format`), a scale under the track (`scale`: true for
    round values with both ends, or the values), a marked value (`mark`), −/+ buttons
    (`stepper={{ less, more }}`, their spoken names), a 44 target on touch, keys (arrows, Page
    Up/Down a tenth, Home/End). New `onCommit`: called once when the gesture ends (release, keys
    or −/+ resting 400 ms, blur); save there, not in `onChange`. The slider keeps the committed
    value until `value` follows, so a save that answers late never jumps back. A tap on the
    track sets one value; on touch a gesture the page takes for a scroll sets nothing. The old
    props (`label`, `value`, `min`, `max`, `step`, `onChange`, `valueText`, `help`) keep working.
    Apps replace their own range inputs and draft hooks (Finance: `RangeInput`,
    `useSliderDraft`, the sliders in pension and investments) with `Slider` and `onCommit`.
    Cause of the jump in the own versions: the draft was dropped on release before the saved
    value came back, so the slider showed the old value for a moment.
  - `Disclosure` (new): a box that opens in place. Head with an icon chip (`icon`), title (600),
    a muted `summary` line, a chevron that turns; `aria-expanded`, Enter and Space; the content
    under a separator at the box's inset, height and opacity animated (grid rows), still under
    reduced motion. `open`/`onToggle` or `defaultOpen`. Several in a `DisclosureGroup` share one
    box with separators. The head's hover surface is concentric with the box (6 inside, radius
    minus 6); a closed box alone takes the hover as a whole with its own radius. Apps replace
    their own `details`/`summary` styles and accordions (Finance pension "Grundlagen und
    Grenzen") with it. New audit rule `ds-hover-radius`: a hover or selection surface near a box
    corner whose radius is not the box's minus its inset (±2).
  - Title actions: in a page head (`LargeTitle`, `PageHead`) and a detail head (`Hero` with
    actions) the actions centre on the title's first line, also when the title wraps (before, a
    wrapped page title pulled them and the logo to its middle, and a count moved them 2 px); the
    logo sits on that line too. A detail head's actions end on the right content edge of their
    column, where its boxes and tables end; only the title keeps the reading measure (before, the
    whole head did, so the actions stopped short of the boxes). Under `--ds-cq-hero` they go
    under the title as before. An app's own offsets for head actions go. New audit rule
    `ds-head-actions`: actions off the title's first line by more than 2 px, or text-button
    actions that end more than 2 px from the panel's content edge (a page head: its content's
    boxes, columns, split and tabs; a detail head: its column). Round head buttons are exempt
    from the edge (their icon is the edge).
  - Section heads, nearness: everything in a head is centred on the title line, and a head is
    `--ds-section-head` high whatever it holds (a `TextAction` with an icon made it 41, a fold or
    a sum in a display face 39–44). `--ds-section-to-group` is now the visible air from the
    title's text to its own box, 8 (was a 12 margin under a 36 head, about 28 visible, so a head
    read as the box above's); a head with a compact button keeps at least
    `--ds-section-action-air` (4) from button to box. New token `--ds-section-line` (the title
    line; `SectionHead large` sets 22). Heads inside the box (`--brand-head: inside`) are one
    height, `--ds-section-head` + 8. An app's own bridge (Finance `.fin-accounts`:
    `--ds-section-to-group: 0`, centred head and fold) goes. New audit rule
    `ds-section-proximity`: title to its box more than 12, the box above less than 20 or less than
    twice that, or a one-line head taller than `--ds-section-head`. `ds-head-actions` now also
    checks a section head's action on the title's line (±2). The head's end no longer squeezes
    the title: when it does not fit beside the title's longest word it moves under the title,
    right-aligned (it used to shrink the title into a column of broken words at 320).
  - `Stacks` (new): columns of sections balanced by height. As many columns as keep
    `--ds-cols-min`, each child (head and box) stays whole and goes under the column that ends
    highest, all columns start level at the top; one column on a phone. Replaces
    `.ds-cols--flow` (CSS columns broke a box at the column edge and started the next column
    lower; it stays for now, deprecated). `placeStacks(heights, columns, gap)` is the placement
    without React. Finance's overview stacks (`.fin-accounts` with two stacks by rows) move to
    `<Stacks>{sections}</Stacks>`.
  - Sidebar 256, 248 at 900–1239 (was 240 and 220: "Verträge & Abos" with its count lost 21 px,
    "Daten & Import" 10, "Aufbewahrung" 12). A name no longer ends in an ellipsis: with large
    text it wraps between words. New audit rule `ds-sidebar-cut` (an entry or section title
    cut). An app that set its own sidebar width or `text-overflow` on `.ds-sidebar__item` drops
    it; a content width computed from 240/220 reads `--ds-sidebar-width`.
  - Sidebar and tab bar, the chosen place: the sidebar's chosen entry sits on one pill that
    slides to the next entry (`Sidebar` places it; nothing to do in the app); an entry under the
    pointer turns ink and 600 (`--ds-sidebar-weight-hover`). Tab labels are 500, the chosen one
    700 (`--ds-tab-label-weight`, `--ds-tab-label-weight-active`), each reserving its bold width
    (`data-label` on `.ds-tab__label`, audit `ds-tab-shift`). An app's own bold-tab rule (the
    directory app's `.ds-dock .ds-tab__label` in `web/src/app.css`) goes; an app that renders its
    own tab labels adds `data-label` with the word.
  - Sheets are opaque: `dialog.ds-sheet` has no `backdrop-filter` and a solid fill
    (`--ds-glass-alpha-sheet` 100 %, `--ds-glass-filter-sheet: none`, a plain shadow with a
    hairline). Glass is the preset `--brand-sheet: glass` (`data-ds-sheet="glass"` on `<html>`).
    An app that switched the glass off by hand (`--ds-glass-filter-sheet: none`,
    `--ds-glass-alpha-sheet: var(--ds-alpha-100)` in its brand file) drops those lines. New audit
    rule `ds-no-glass`: a visible element with a `backdrop-filter`, or an open sheet, dialog or
    `[aria-modal]` layer with a translucent fill; give the phone audit at least one route with an
    open sheet. An app on glass sheets or the tab capsule (`--brand-tabbar-style: capsule`) skips
    the rule.
  - Small additions: `Row subtitleWrap` (the subtitle wraps up to `--ds-row-subtitle-lines`, 3,
    instead of shortening; replaces an app's own `white-space: normal` on `.ds-row__subtitle`);
    `Row external` and `TextAction external` (with `href`: a new tab, `rel="noopener
    noreferrer"`, an arrow at the end; `TextAction` also takes `target` and `rel`), replacing a
    raw `<a className="ds-textaction" target="_blank">` or a `link` callback that only added
    `target`; `Segment disabled` (the choice shows, not changeable) and `options[].disabled`,
    `options[].testId`; `.ds-stack > *` has `min-width: 0` (an app's own rule for it goes).
  - `Sheet` renders its body and foot only while open (and until the `<dialog>` has closed): a
    form in a sheet starts fresh on each opening, a page no longer builds all its sheets up
    front. A sheet that must keep its input between openings takes `keepMounted`; an app's
    wrapper that passed children only while open can go.
  - Worth knowing (no change in the module): `--ds-size-full` is the pill radius (999px), not
    100 %; for a full width write `100%`. `--ds-stroke-*` are unitless SVG stroke widths (no
    `px`). `Row check` is a task (the title is struck through once checked); for an option that
    is on or off use `Row toggle`. `PageTopBar mode="large"` hides the bar, Back included, until
    the title collapses: a sub-page with `back` takes `mode="bar"`.
  - Desktop content block (owner, 27"): head, main and side column form one block up to
    `--brand-content-max` (now 1440, was 1360) and stand in the middle of the room beside the
    sidebar (equal room left and right); below the maximum the block fills the room as before.
    The growth to 1760 from 1920 and to the full width from 2400 and the 1200 cap of single boxes
    (`--ds-group-max`, `--ds-content-max-huge`, `--ds-split-list-full`) are gone. Presets:
    `--brand-content-align: center | start` (`data-ds-align="start"`: on the sidebar's edge as
    before). Page classes: `.ds-page--wide` (a matrix, a large table) takes the whole width
    beside the sidebar, `.ds-page--read` (a single list or reading column) `--ds-content-max-read`
    (1080). A detail's reading column now fills its share (`minmax(0, 1fr)` beside the facts
    column, which grows to 520). An app that centred or capped its content itself drops that;
    a test that measured "85 % of the window" measures against the block.
  - Wide tables: a `Table` wider than its box scrolls sideways in it (thin bar, fading end;
    `data-wide` from `useTableReach`, also exported for an app's own `.ds-table-wrap`); a table
    that fits keeps its head sticky to the page as before.
  - Profile (registry module `profile`, now requiring `design`): the menu is slim: the person
    (photo from directory, name, role, address), at most two `quick` switches, "Settings" and the
    `account` entries with "Abmelden" (`logoutHref`); 360 wide beside the card from 700 px, a
    bottom sheet below, a modal `<dialog>` (the page behind is inert; Escape or a click outside,
    also a second click on the card, closes). Only with `logoutHref={false}` and no `quick` or
    `account` does the card link straight to the settings page.
    Text is 14 or more and every target 44 (36 with a mouse), so an app's audit exceptions for
    `.pf-menu` (`ignore`, `skip` of small-text, ds-small-text, ds-overlap, covered-target) go.
    The other-apps launcher is gone (`apps` and `GET {base}/apps` are no longer read; the Go
    endpoint stays for now). Language, appearance and the app's own settings move to a
    settings page: `ProfileSettings` renders its groups (person, general: language and
    appearance, the app's `children`, the former menu `sections`, the account) with
    `SettingsPage`, `SettingsGroup` and `SettingRow`. `ProfileMenu sections` is a type error;
    `apps` is ignored. How an app adds it (also an app without `profile` today):
    1. Dockerfile: add `profile` to the `frontend-registry check … -modules` line (it brings
       `design`), sync; backend: mount the Go package `profile` at `/api/me` (`profile.New`
       with the app's store; `Lookup` for the directory person and photo). A Dockerfile whose
       check stage copies single folders also copies the new `public/profile-theme.js`.
    2. `index.html`: `<script src="/profile-theme.js"></script>` in `<head>` before the
       stylesheets when the app offers light and dark; `main.tsx` imports
       `./foundation/profile.css` after `design.css`.
    3. Wrap the shell in `<ProfileProvider messages={…} themes>` (themes when the app has dark).
    4. Sidebar: `foot={<ProfileMenu settings="/settings" onSettings={() => navigate('/settings')}
       account={[…sign out…]} />}`; phone top bar: the same with `compact` in the head's
       actions (or `TopBar` `actions`), in place of an own avatar button.
    5. Route `/settings`: `<PageHead title={t('profile.settings')} />` and `<ProfileSettings
       account={…} directory={…}>{the app's SettingsGroup/SettingRow}</ProfileSettings>`; the
       former `ProfileMenu sections` go to `ProfileSettings sections` or become SettingRows.
    6. Phone audit: a route `/settings` and one with the menu open (`ready` clicks
       `.pf-card`) at 390, 820, 1440 and 2560.
  - New audit rules: `ds-overlay-scroll` (an open overlay that scrolls sideways or shows a
    scrollbar although its content fits the window), `ds-double-scroll` (an element that
    scrolls both ways), `ds-segment-cut` (an option outside its track or a clipped label),
    `ds-label-break` (a word in a label broken across lines), `ds-glued-text` (two texts on one
    line without a space between) and `ds-desktop-block` (beside the sidebar: the content block
    off-centre, anything past the window, columns more than 48 apart). An app's own copies of
    `double-scroll` and `glued-text` go. The phone audit's routes now add their `options` to the
    shared ones (`skip` and `platformRules` join, `ignore` widens) instead of replacing them.
  - Phone audit on every size of the acceptance criteria: `viewports: ACCEPTANCE_VIEWPORTS`
    (`phone-audit.ts`) runs the routes at 375 and 390, on the iPad at 820x1180 and 1180x820 and
    on desktops with a mouse at 1440x900, 1920x1080 and 2560x1440 (`touch: false`: no touch, not
    mobile, hover works; targets 24, inputs under 16 allowed, no touch swipe). `TABLET_VIEWPORTS`
    and `DESKTOP_VIEWPORTS` alone exist too. `openProfileMenu` (`phone-audit-tests.ts`) opens the
    profile menu as a route's `ready`: `{ path: '/', name: 'profile menu', ready: openProfileMenu }`.
    The default stays the two phones; an app switches when it takes up this release.
  - Performance audit: `e2e/foundation/perf-audit.ts` (module `phone-audit`). The app lists its
    ways (a tab, a segment, an entry and Back) with a `ready` check; each runs 5 times at 4x CPU
    in Chromium and the median meets the budget: first paint 100 ms (+30 %), no long task,
    at most one style recalculation over half the DOM (trace), 3000 DOM elements. A way can
    carry its own budget. Spec: `e2e/perf.spec.ts` with `perfAudit({ setup, steps })`; WebKit
    skips it. The lab's benchmark is `?route=list&bench=1000` (`e2e/perf.spec.ts` there).
  - Scroll memory (`pwa-shell`): `AppShell` keeps the scroll position of `.app-shell-main` per
    history entry (a key in `history.state`, kept in sessionStorage) and restores it on Back and
    Forward as soon as the content is tall enough (up to 1 s; a scroll, tap or key by the person
    stops it). A push changes nothing (a tab with an address keeps its place). An app's own
    scroll keeper for Back (Finance `useScrollKeeper` for Back/Forward) goes; `scrollMemory={false}`
    turns it off. It patches `history.replaceState` so a router that replaces the state of the
    same entry keeps the key.
  - Glass is lighter: `--ds-raw-glass-filter` is `blur(8px) brightness(1.04)` (was 14 px with
    `saturate(190%)`), the glass sheet's `blur(12px)` (was 22 px with `saturate(170%)`); cheaper
    per scroll frame on a phone. Nothing to do.
  - `useEntrance(ref, ready, { once: 'session' })` (`motion`) plays a list's entrance only with
    the first view of the session; a list that rose on every page load (Paper `.rise`) uses it.
  - New building blocks (each replaces an app's own; delete the app's version when it moves):
    - `Select` (native `<select>` in the field frame, same height as `Field`, the module's
      chevron, the system picker; `hideLabel`, `bare` for a filter row or table head) and the
      class `.ds-input` for a free `<input>`/`<select>` outside `.ds-field` (same frame, focus,
      error and iOS date rules). Replaces own `Select`/`NativeSelect` wrappers and field
      classes. `SelectField` + `ListSheet` stays for many or rich options.
    - `ChoiceCards` (a choice with pictures: radio group of tiles in 2 to 4 `columns`, arrow
      keys, chosen tile tinted with a check; `art` is an image, an emoji, an `IconChip` or a
      swatch; `ratio` for the picture). Replaces own choice tiles (symbols, colours, formats).
    - `ChipRow wrap` (breaks into lines in its box, no fade, no bleed) and `ChipRow single`
      (radio group; `Chip selected` becomes `aria-checked`). Chip and tab rows bleed to the
      window edge only inside `.ds-content`; on a stage, in a sheet or a box they stay in their
      parent (an app's negative-margin fix goes).
    - `Banner` (`tone` neutral, accent, warning, negative, positive; `icon`, `action`): a
      standing notice in the page; `negative` is an alert. Footer content on the column's edges:
      wrap it in `<div className="ds-footcol">` (the width and centring of `.ds-content`).
    - `IconButton` (44 target, 36 visible, `size="sm"` 32, `tone`, `pressed`, `filled`, `label`
      required) and `CloseButton` (filled ×); `Sheet` uses `CloseButton`. Replaces `HeadButton`
      at row ends and raw `ds-sheet__close` buttons outside a sheet.
  - Changes in existing blocks:
    - `PageTopBar` with `back` (from the page or its prop) is `mode="bar"` unless the app sets
      a mode: Back shows on a sub-page from the start. An app's `mode={back ? 'bar' : 'large'}`
      goes.
    - `Row leadAlign="start"`: an app's own large lead (a medal, a thumbnail) stands at the top
      of a tall row like the module's leads; `.ds-avatar` leads do it by themselves. An app's
      `:has()` rule for its leads goes.
    - `Logo`: a module icon (`svg.ds-i`) keeps its strokes (a line glyph); `.ds-logo--fill` on
      the logo, or an `<svg>` without `ds-i`, fills as before.
    - `Segment value={null}`: nothing chosen yet (no thumb, nothing pressed). Every option
      carries `data-value`; `Sheet id`. Segments place their thumbs together in one frame (all
      reads, then all writes): a page with several segments lays out once.
    - Press state: segment options and text tabs show `--ds-color-bg-pressed` in the frame of
      the touch (an app's own `:active` rules go).
    - `.app-shell-main` has `scroll-padding-top: var(--ds-sticky-top)`: a focused field or an
      anchor is not hidden under the top bar (an app's own rule goes).
    - Page head: a text main action keeps the full page margin; the lead under a short title
      always takes its own line (it never moves beside the title from 744); `.ds-prose code` is
      exempt from `ds-text-inset`.
  - Audit false alarms gone: `ds-text-inset` ignores text a sideways-scrolling box has scrolled
    out; `text-overflow` skips rows under `content-visibility: auto` not yet drawn (`Group
    long`); design-check no longer reads a custom property such as `var(--ring-blue-500)` as a
    Tailwind class. An app's `skip`/`ignore` for these goes.
  - Patterns without a new block (docs/design-language.md, "Patterns"):
    - A sheet section and a repeatable group: `SectionHead` (with an `IconButton` "remove" as
      `action`) + `FieldRow` + `ButtonRow` with a `TextAction` "add"; sections in a sheet body
      separated by the section gap, no card in a card.
    - A panel with a head: `SectionHead count action` + `Group`; a row with a figure: `Row value
      meta`.
    - `Row check` is a task (struck through when checked), `Row toggle` an option; `Row swipe`
      with `start`/`end` actions exists.
    - Token traps: `--ds-size-full` is the pill radius 999px (write `100%` for a full width);
      `--ds-leading-N` is the line height for type size N; `--ds-stroke-*` are unitless SVG
      stroke widths (lengths are `--ds-border-*`/`--ds-size-*`); `--ds-duration-instant` is
      1 ms, a press state needs `transition: none`.
    - Spacing between blocks comes from the module's sibling margins; an app wrapper with its
      own `margin-top` or `display: flex; gap` doubles it.
    - Segment widths: without a modifier the phone sizes options by their words; `small` and
      `inline` options are equally wide.
    - `import './x.css'` from JS cannot take `layer()`: wrap the file itself in
      `@layer legacy { … }`. `ButtonLink` is the link that looks like a button. Own field
      classes lack the iOS date rule: use `.ds-input`. An app without view transitions needs
      nothing; fade only the content. A plain-JS app first moves to React on the template
      (the blocks are React).
  - Last step of the series (for apps on a v1.23.0 pre-release; registry files in `design`,
    `profile`, `phone-audit`, `motion`, `scroll-edges` and `pwa-shell`, `sync` after the bump):
    - Settings person row: the lead column grows with its lead (`minmax(--ds-row-lead,
      max-content)`), a group with a large `Avatar` sets `--ds-row-lead` to its size: the name
      no longer starts under the photo.
    - `LargeTitle` fits a long word beside the head buttons: it measures the room and the widest
      word, shrinks the title down to `--ds-largetitle-shrink-min` (0.8) and below that gives the
      title its own line under logo and buttons (`data-shrunk`, `data-stacked`). The title never
      runs under a button. An app's shorter button words and hidden head buttons can come back.
    - Profile: `ProfileProvider language="de"` pins the language and hides the language choice;
      without `themes` the appearance choice is gone and a stale stored theme is dropped.
      Both stay on by default. The direct-link card (`a.pf-card`, no `quick`/`account`) carries
      `aria-current="page"` on the settings page and has no underline; every card has a press
      state; initials read `--ds-color-text-on-accent` (a light accent keeps its contrast).
      `?theme=dark` (`data-query-key`) wins over the stored choice for the whole page
      (`data-theme-forced`). `ProfileMenu sections` is a type error and logs an error at run
      time: the sections belong on `/settings` (`ProfileSettings`).
    - Profile menu everywhere (owner): `ProfileMenu logoutHref` (default `/cdn-cgi/access/logout`,
      the access proxy's sign-out) adds "Abmelden" after the account entries, so the card always
      opens the menu with Settings and Sign out. It is left out when `account` already links there
      or has an entry of that name; `logoutHref={false}` (and no other entries) keeps the old
      direct link to the settings page.
    - Settings person row (owner, urgent): the photo is a fixed 64 lead on the settings page
      (`--ds-avatar-size-lg` there), the name and the "role · e-mail" line start after it and end
      with an ellipsis. New audit rule `ds-text-on-image`: a row's, link's or button's text over its
      own picture (photo, avatar, icon chip, logo); badges placed absolutely are left out.
    - Logo tile flat (owner): `.ds-logo` is one colour, brand keys `--brand-logo-field` (default
      `--brand-core`) and `--brand-logo-ink` (default `--brand-on-core`); `--ds-logo-fill` is
      `none` (a brand may still set a gradient there). A line glyph of the app icon system
      (`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">`) keeps
      its strokes in `.ds-logo` without the `ds-i` class.
    - `Trend` (new): a change as a pill, "↑ 5.95 %" with a circled arrow, green up, red down, muted
      at zero, de-CH numbers, read out "plus …"/"minus …" (`label` before it, `words` for another
      language). Colours: `--brand-positive` (the fresh mark green, default #43a047) and
      `--brand-positive-text` (text, AA on the box and the pill); tokens
      `--ds-color-positive-mark`, `--ds-color-positive-soft`, `--ds-color-negative-mark`,
      `--ds-color-negative-soft` beside the existing `--ds-color-positive`/`-negative`. The box
      surface is a brand key already: `--brand-surface` (boxes) over `--brand-page` (the page).
    - `LogoLead` (new): a logo of any shape (a bank, a shop) as row lead in a fixed 40 frame
      (`--ds-logolead-size`); wide, tall and square logos fill the same optical area
      (`--ds-logolead-area`, 0.62), `object-fit: contain`.
    - Presets from the brand file (`--brand-list`, `--brand-elevation`, …) apply once from the
      first shell part that mounts (sidebar, tab bar, top bar or `PageProvider`); before, only
      the sidebar applied them, so a phone never did. The `data-ds-*` attributes in index.html
      stay the way to have them before the first paint.
    - `ListSheet` names its list box by the sheet title (axe `aria-input-field-name`); `Sheet
      titleId` takes an own id for the title.
    - `Row leadAlign="start"` and rows with an `Avatar` lead also set the air above the lead
      (`--ds-lead-block`): own leads sit like the module's.
    - `Row external` with `endAction` stays inside its row.
    - A chip with a short word (a weekday "Mo") is at least `--ds-target` (44) wide.
    - `Select` (also `bare`) keeps its text clear of the chevron; `textarea.ds-input` is a text
      area (minimum height `--ds-field-area`, padding 12, resize) like `.ds-field textarea`.
    - `Segment`: the first placement of the thumb has no transition, the track clips
      (`overflow-x: clip`): a segment shown late no longer slides in or scrolls.
    - `Segment` reads as one control (as iOS draws it): a hairline between two options that are
      not chosen (`--ds-segment-divider`, it fades beside the chosen one), a fine ring on the
      track (`--ds-segment-track-ring`), and `options[].count` for a muted number after the
      label ("Alle 2"; `--ds-segment-count`). A plain segment fills its parent on a phone; an
      app wrapper that sizes it to its content (a flex row, an `overflow-x` box) makes it end
      mid-row. New audit rule `ds-segment-parts`: from three options on, two neighbours that are
      not chosen need a visible line between them.
    - `ChoiceCards`: hints and labels break long words (hyphens where the page has a `lang`, else
      anywhere), so a tile never grows past its column; the check sits on a surface circle (seen
      on a colour); tiles stop at `--ds-choice-max` (200) per column, so two columns are not 540
      wide on a desktop; `dense` is a grid of small tiles (48, label read out only) for many
      emojis or colours.
    - Dense grids: `data-ds-grid` on a grid of small cells (a month's days, a palette) lowers the
      tap floor to 32 and lets the cells sit closer than the action gap.
    - Audit false alarms gone: `ds-glued-text` skips `.ds-sr`, text clipped to nothing (KaTeX
      MathML) and the hidden end of an ellipsis; `ds-text-inset` skips text at the edge of a
      sideways-scrolling box that has more content beyond, also inside a child that does not
      scroll itself (a `pre` in a scroller); `ds-page-margin` skips wrapping chip rows in a box
      or row; `ds-overlay-scroll` takes a `Sheet tall`'s own height; `autofocus` is not checked
      on desktop sizes (no on-screen keyboard). `PlatformRule.run(page, context)` gets the
      route's `ignore`, so the shared `designRules()` honour an `ignore` a route adds.
    - New findings: `ds-page-margin` reports settings groups and boxes outside `.ds-content` that
      touch the window side on a phone; `ds-desktop-block` reports `.ds-settings` outside
      `.ds-content` and a footer-slot child (composer, banner) off the centred block.
    - Fewer forced layouts on a page change (`motion`, `scroll-edges`, `pwa-shell`, `design`):
      `useSlidingIndicator`, `useScrollEdges` and the shell's slot heights read from a
      `ResizeObserver` (after the browser's layout, before the paint) instead of in the commit;
      `useScrollEdges` binds once per element instead of after every render; `fonts.ready` is
      read only while fonts load; `useBreakpoint` does not read the width again on mount;
      `Stacks` measures nothing with one column; the slot heights on `<html>` are written only
      when they change. Nothing to change in the apps.
    - `pwa-shell` `lazyPage(load, name)` (new file `src/foundation/lazyPage.ts`): a page from its
      own chunk that renders at once when the chunk is already here (preloaded or opened
      before), instead of `lazy()`'s tick of suspense that React holds back up to 300 ms; one
      shared request for `lazy()` and `.preload()`, a failed load is tried again; a loader with
      `loaded()` lets a page preloaded elsewhere count too. Inside a `Suspense` as before.
    - Phone-audit helpers: `openProfileMenu` follows a direct-link card and waits for the
      settings page; `perfAudit` takes the start time of the input when it comes (a click that
      waited for an animation no longer counts the wait as first paint).
    - Docs only: `perf.spec.ts` is not a gate in the image build (shared builders make times
      noise); run it with `PERF=1` on a quiet machine. `[data-ds-scroll-x]` marks content that
      scrolls sideways on purpose (code, tables, formulas). An image as row lead is `IconChip
      logo={<img …/>} logoFill`. Opening a sheet over a long list: keep the page's element stable
      (`useMemo`, or the sheet's state in a component of its own), or every open re-renders the
      list; `showModal()` itself costs about 40 ms over 17 000 elements at 4x CPU.
    - Delete in the apps after the bump:
      - chat: `skip: ['ds-text-inset']` and the ignore `.katex-mathml` in `e2e/phone.spec.ts`.
      - console: `axe.disableRules: ['aria-input-field-name']` of the route `start page sheet`;
        the direct-link card becomes the menu (drop `quick`/`account` emptiness tricks, the
        default "Abmelden" comes from the module); the route `profile card` becomes
        `openProfileMenu`.
      - directory: the same `axe.disableRules`; the direct-link card becomes the menu (as
        console), the route `profile card` becomes `openProfileMenu`; `tall` back on `LiveSheet`; the
        `.ds-row--lead-start { --ds-lead-block }` rule in `dir.css`; `skip: ['ds-text-inset']`
        of the route `matrix`; the second run with `skip: ['autofocus']` for desktop sizes.
      - ferien: `ignore: '.fer-day'` (mark the day grid `data-ds-grid`); `skip:
        ['ds-overlay-scroll']` of the route `reise-paper`; the raw `target="_blank"` link in
        `trip/Connect.tsx` (`Row external`); `.fer-chipwrap`, `.fer-variants` (`ChipRow wrap`);
        `.fer-emojis`, `.fer-colors` (`ChoiceCards dense`).
      - fit: `--ds-lead-block` in `app.css` (`leadAlign="start"` does it).
      - haus: the per-route `designRules()` (back to the shared ones with the route's
        `ignore`); the `.pf-card` exception of the press test.
      - omni: `.pf-initials` in the audit ignore; `PersonMark` may put its `.ds-sr` after the
        mark again; the own `.field` class on text areas (`.ds-input`).
      - paper: `skipOn('/settings')` for `a.pf-card` in `e2e/clicks.spec.ts`; the ignore
        `.dk-path .crumbs`; `skip: ['autofocus']` of the route `ask`.
      - sticker: `skip: ['ds-segment-cut']` of the route `editor`; the short head button "+ Album"
        and the short hint may take their long words again.
      - finance: check whether the settings head may show all its buttons and "Demo" again;
        Hints filter (`features/insights/Hints.tsx`): drop the `overflow-x-auto` wrapper and the
        flex row around `Segmented` so the segment fills the row, pass the counts as `count`
        instead of in the label string (`Segmented` forwards it).
      - finance: `page()` in `web/src/routes.tsx` (`lazyPage` from `foundation/lazyPage.js`; the
        `LOAD` loaders with `loaded()` keep working).
      - paper: `web/src/lib/lazyPage.ts` (import `lazyPage` and `LazyPage` from the foundation).
      - finance: `data-ds-list`/`data-ds-elevation` in `web/index.html` may stay (first paint) but
        are no longer needed for the phone.
      - every app: `sections` on `ProfileMenu`, if still passed; an own "Abmelden" entry in
        `ProfileMenu account` (the module adds it); an own logo gradient or field colour in the
        brand file (set `--brand-logo-field`/`--brand-logo-ink` if the tile is not the core).
  - Side columns beside the wider sidebar: `PageLayout` puts its side column beside the main
    from a content width of 820 (`--ds-cq-aside`, was 800; 832 for `start`), so the main holds
    the narrowest table (date + title 200 + amount); a detail fills its reading column first
    (up to `--ds-measure`) and gives the facts the rest from 360, up to 520 from 1180
    (`--ds-cq-detail-2`), so a detail head keeps its actions beside the title at 1440. Apps with
    their own container queries on 800 move them to the tokens' values.
  - Phone audit: `designAudit({ ignore })` now leaves the ignored elements out of the `ds-*` rules
    too (an initial in a small circle of the app's own).
  - Breakpoints: an app's own breakpoints for "the shell has a sidebar" move to 900 (or
    `useBreakpoint()`); a 1024 of old hides titles or actions between 900 and 1023.
  - Codemod: `node scripts/design-codemod.mjs [--tokens src/foundation/design-tokens.css]
    [--write] <css files>` moves raw lengths, weights, z-index, line heights, tracking, durations
    and easings in the app's CSS onto the nearest token step (dry run first); colours, shadows and
    widths far from a step stay for a person.
  - design-check: `node scripts/design-check.mjs --root web` (or `--dir web/src` from the
    repository root) in CI. It now also finds sizes, borders, outlines and transforms in px,
    easing curves, `font-weight: bold`, raw values in `var()` fallbacks and inline style values
    (width, height, z-index, colours, shadows, transitions); shadows built from tokens and
    fragment links (`href="#feed"`) pass. Expect more findings than with the first draft.
  - The device matrix of `examples/design-lab` (`pnpm test:matrix`) is the release gate of a
    change to `design`; CI runs the lab's registry check, typecheck, design-check and build.

# Migrating to v1.22.0

Compatible for the code. Registry file changes in `pwa-shell` and `phone-audit`: `go tool
frontend-registry sync` after the pin bump.

- `pwa-shell`: the nav no longer goes while a field merely has focus. `keyboard-open` (and the
  hidden nav) now needs a field that takes typing (text-like inputs, textarea, contenteditable;
  not checkboxes, pickers, read-only or `inputmode=none`) and a visible height at least 150px below
  the height without a keyboard. Before, focus alone decided on touch: iOS keeps a field focused
  after the keyboard is gone (scrolling, a tap on plain content, resuming the app), and `focus()`
  without a gesture opens no keyboard, so the nav vanished with no keyboard in sight. Nothing to
  change in the app; workarounds such as "no autofocus so the nav stays" may stay (autofocus still
  opens the keyboard on load).
- `phone-audit`: new check `nav-on-focus`. It focuses up to six visible text fields outside
  dialogs and fails when the nav (`.app-shell-nav`) goes or the document turns `keyboard-open`.
  It finds an app that still hides its nav on focus by itself.

# Migrating to v1.21.1

The module is public now: no `GOPRIVATE`, no git credential, no `vendor/`. Compatible for the code;
the scaffold's `Dockerfile`, `.ci/pipeline.yaml` and `scripts/foundation-sync.sh` changed, and an
app follows them once:

- `go get github.com/platform-upstream/app-foundation@vX.Y.Z && go mod tidy`, then `git rm -r
  vendor` (Go uses `vendor/` only while it exists).
- Dockerfile Go stage: `COPY vendor/ ./vendor/` becomes `ARG CACHE_SCOPE=local` and
  `RUN --mount=type=cache,id=gomod-${CACHE_SCOPE},target=/go/pkg/mod go mod download`; every later
  `RUN` that runs `go` mounts the same cache; drop `-mod=vendor`, `GOPROXY=off` and
  `GOFLAGS=-mod=vendor`. Do not set `GOPRIVATE` or `GONOSUMDB` for this module: `go.sum` and
  sum.golang.org check what the proxy serves.
- `.ci/pipeline.yaml`: drop `vendor/**`; `scripts/foundation-sync.sh`: plain `go tool`.
- A workstation: `go env -u GOPRIVATE` if it was set for platform-upstream.

# Migrating to v1.21.0

Compatible; no registry file changes. New in `agentkit`: `Tool` (name, class, hints),
`AddTool[In, Out]` and `Handler`, the MCP plumbing Paper, Finance, Omni and Memory each carried.
New in `googleauth`: `ErrAccount`, which `Exchange` wraps when it cannot name a verified account.

- An app's own `addTool` becomes `agentkit.AddTool(agentkit.Tools{Server, Callers, Fail, Links},
  agentkit.Tool{...}, description, enums, run)`. `Fail` maps a run's error to what the caller
  reads (the app logs internals there); `Links` adds resource links. The schema, enum paths
  (dotted, into list items and nested objects) and hints are what the apps built: read-only for
  read, never open world, destructive only above read, idempotent as set.
- `mcp.NewStreamableHTTPHandler` + `GuardRemote` + a no-store wrapper becomes
  `agentkit.Handler(keys, remote, callers, idle, pick)`.
- Check: the app's `tools/list` answer is byte-identical before and after.

# Migrating to v1.20.0

Compatible for the code. Registry file change in `phone-audit`: `go tool frontend-registry sync`
after the pin bump. Two new checks may now fail an app's `pnpm test:phone`; fix what they find:

- `covered-target`: a visible control whose centre and corners a tap cannot reach (an overlay, a
  sticky bar, the nav over the last row, a neighbour's hit area). It scrolls the page, or the
  shell's `<main>`, in up to 8 steps and reports a control only when it was covered at every step
  it was on screen. A finding names the control and what the tap lands on. `ignore` also takes
  out a cover; `coverSteps` changes the steps.
- Error gate in `phoneAudit`: an uncaught exception, a console error (also a fixture's 404 for an
  image or a request) or a failed request while a route is open fails its test. Serve the request
  in the fixtures, or accept documented noise with `allowErrors: (error) => boolean` (per config or
  route); `skip: ['console-error']` and the like switch a part off. `watchErrors(page, allow)` is
  the same gate for an app's own specs.

The audit now also runs in CI: add the `phone` stage of the scaffold's `Dockerfile`
(`docs/frontend-registry.md`, phone-audit) and let the runtime stage copy its marker; the
Playwright config must then serve the built UI without building again. The image version follows
`@playwright/test` (1.65.0).
# Migrating to v1.19.1

Compatible. Registry file change in `kids` (`Kids.tsx`, `kids.css`): `go tool frontend-registry sync`
after the pin bump. A tile takes the game's own `className` and `style` (Garage's colour per
player, Color's ring in the kid's colour); on a phone the takeover's choice wraps under the name
instead of being cut.

# Migrating to v1.19.0

Compatible. New Go package `kids` and registry module `kids` (`src/foundation/kids.ts`, `Kids.tsx`,
`kids.css`), extracted from the four games that each carried their own `internal/directory` and
kid UI.

- Go: `kids.New(identity.Config, app)` replaces an app's own directory client for kid profiles;
  `kids.NewRoster(client).Run(ctx, time.Minute, link, after)` replaces the minute sync. Refusals are
  `*kids.Error` (`kids.Status(err)`, `errors.Is(err, kids.ErrConflict)` …); a 5xx or network error
  is a plain error. `Roster` kids carry `Trusted`: an owner acts for them and no family of theirs
  is run by a self-registered adult (the only kids that may take over an older kid by name).
- Frontend: `go tool frontend-registry install -modules kids`, add `kids` to the Dockerfile's
  `check`, import `foundation/kids.css` after `shell.css`, wrap the kid places in `<KidsProvider
  lang button primary danger link onSignIn>` and paint the `kids-*` classes in the app's CSS.
  The components render content only: put `KidForm` and `Adopt` into the app's own sheet.

# Migrating to v1.18.0

Compatible. Registry file change in `pwa-shell` (`AppShell.tsx`, `shell.css`):
`go tool frontend-registry sync` after the pin bump. New optional `footer` slot of `AppShell`: a bar
between the scrolling `<main>` and the nav that stays while the soft keyboard is open (the nav
goes). Put a composer there instead of `position: sticky` inside `<main>`: an input inside the
scroller makes the browser scroll the page on every keystroke.

# Migrating to v1.17.4

Registry file change in `pwa-shell` (`viewport.ts`): `go tool frontend-registry sync` after the pin
bump. The rubber-band guard also covers open `<dialog>`s (sheets, menus in the top layer), which
are outside the shell: a vertical drag on their non-scrolling parts no longer moves the page.

# Migrating to v1.17.3

Registry file change in `pwa-shell` (`viewport.ts`): `go tool frontend-registry sync` after the pin
bump. `canScrollY` drops its unused second parameter, so the file compiles under
`noUnusedParameters` (Console).

# Migrating to v1.17.2

Registry file change in `pwa-shell` (`viewport.ts`): `go tool frontend-registry sync` after the pin
bump. The rubber-band guard of v1.17.1 now compiles under `noUncheckedIndexedAccess`.

# Migrating to v1.17.1

Registry file change in `pwa-shell` (`AppShell.tsx`, `viewport.ts`): `go tool frontend-registry sync`
after the pin bump (Renovate's `foundation-sync.sh` does it). Nothing else to change.

- The shell no longer rubber-bands on iOS: a vertical drag that starts where nothing can scroll (the
  nav, the top bar, a page shorter than the screen) is cancelled by `useNoShellRubberBand`, which
  `AppShell` calls. Drags inside a scroller, horizontal drags, pinch zoom and overlays outside the
  shell stay native.

# Migrating to v1.17.0

Compatible; no registry file changes. New in `server`: `Version()` answers `GET /version` with
`{"version","commit","foundation","go"}` (from `APP_VERSION` and `APP_COMMIT`, else the binary's
build information), and `Probes(mux, readyChecks...)` registers `/healthz`, `/readyz` and
`/version` in one call.

- Replace `mux.Handle("GET /healthz", server.Health())` and `mux.Handle("GET /readyz",
  server.Ready(checks...))` with `server.Probes(mux, checks...)`, in the same place (before Access).
  An app without readiness checks passes none. An app with its own `/version` route drops it.
- The chart sets `APP_VERSION` (the released chart version) and `APP_COMMIT` (the chart's
  `appVersion`, the commit): platform-charts' `app-chart` from 0.8.0 does it; an app with its own
  Deployment template adds both (as the scaffold's `deploy/templates/deployment.yaml` does).
- Check after the release: `GET /version` shows the release and its commit.

# Migrating to v1.16.0

Compatible; no registry file changes for installed modules, so `check` stays green after the pin
bump. New module `busy` (`docs/frontend-registry.md`): busy cues without a look.

- `go tool frontend-registry install -target <web dir> -modules busy`, add `busy` to the
  Dockerfile's `check` list, import `./foundation/busy.css` after `shell.css` and before the app's
  CSS.
- An app's own delayed-busy hook, top-bar fetch line or recompute blur (Console's `FetchLine`,
  Finance's `Pending`) becomes `useDelayedBusy`, `<BusyBar>` and `<PendingScope>`. The look moves
  into the app's CSS as values of `--busy-bar-duration`, `--busy-bar-opacity`, `--busy-fade`,
  `--busy-pending-opacity`, `--busy-pending-filter` and the bar's own class (place, height,
  `color`). Mark result elements `data-result`; cards dimmed by class keep an app rule over the
  same properties.

# Migrating to v1.15.0

Compatible for the code. Registry files changed in `phone-audit`, `touch`, `palette`, `sheet`,
`pull-refresh`, `motion` and `profile`: after the pin bump `check` fails for each of these an app
installed until `go tool frontend-registry sync -target web -modules <yours>` is run and its diff
reviewed. No new files. Bumping the pin: `GOPRIVATE=github.com/platform-upstream/*` and a git
credential helper on the machine (`docs/frontend-registry.md`, Workflow); where `GONOPROXY` or
`GONOSUMDB` is set explicitly, add `GONOSUMDB=github.com/platform-upstream/*`.

- `phone-audit`: fewer false positives. Visually hidden text (`.sr-only`) is not judged;
  `text-overflow` no longer counts absolutely positioned children and pseudo-elements (`NavBadge`,
  `.hit-target`'s `::after`); `tap-target` measures a stretched link's `::after` (`inset: 0`)
  against its positioned card. Drop `ignore` entries and `skip`s added for these.
- `touch`: a `.hit-target` button, select or field no longer gets the 44px `min-height` on touch
  screens; an app that worked around it (`min-height: 0` on its chips) can drop that.
- `palette`: `createShortcutHandler({ …, primaryInDialog: true })` lets ⌘K/Ctrl+K through inside a
  dialog, so the open palette closes with the key that opened it (an app's own handler for that
  can go). `rank(items, query, tieBreak)` takes a comparator for equal matches (before the
  shorter-label rule).
- `sheet`: on a desktop the first `[data-autofocus]` in the sheet (or `initialFocus`, an element or
  selector, in `useSheet`/`showSheet` options) takes the focus; replace `autoFocus` and any
  focus-after-open effect with `data-autofocus`. `sheet.css` sets `translate` only while a drag
  offset is set, so `position: fixed` children of a sheet (menus, popovers) are placed against the
  viewport again; an app that compensated for the sheet as containing block drops that.
- `pull-refresh`: an open Radix dialog (`[role=dialog][data-state=open]`) stops the pull like a
  modal `<dialog>`.
- `motion`: `useEntrance(ref, ready, { once: 'session' })` plays only with the session's first
  view; an app with its own once-per-session gate (Finance's `lib/entrance.ts`) can switch.
  `useEntrance(ref, ready, maxMs)` still works.
- `profile`: the compact profile button is 44px (6px padding around the 32px photo, was 4px) and
  its accessible name contains the initials it shows; the full card is named by its text. An app
  that styled `.pf-compact` padding itself keeps its own.

# Migrating to v1.14.0

Compatible for the code. New apps from `app-scaffold` start phone-ready (`docs/app-scaffold.md`).

- `template` now requires `touch` and `motion`: `install`/`sync -modules template` also brings
  `src/foundation/touch.css`, `motion.css` and `motion.ts`. Add `touch,motion` to the Dockerfile's
  `check` list.
- Apps on `template` that sync its files (all app-owned, so review the diff and keep your own
  look): `src/main.tsx` imports `./foundation/touch.css` and `./foundation/motion.css` after
  `shell.css`, before `app.css`; `index.html` has `class="no-pan-x"` on `<html>` and `<body>`;
  `App.tsx` passes `className: 'no-pan-x'` in `mainProps`; `app.css` makes `.bottom-nav a` a 44px
  flex target (nav padding top 0.25rem instead of 0.75rem) and drops its own 16px field rule
  (`touch.css` has it on touch screens); `package.json` adds `@playwright/test` 1.65.0,
  `@axe-core/playwright` 4.14.0 and `"test:phone": "playwright test"`, with `pnpm-lock.yaml` to
  match. An app with its own nav makes its items 44px itself; the phone audit shows which.
- `toast`: `<ToastRegion label="…">` renders `role="region"` with the label (an `aria-label`
  without a role fails axe's `aria-prohibited-attr`, which the phone audit reports). `check` fails
  for `toast` until `sync -modules toast` is run.
- To give an existing scaffolded app the scaffold's phone audit: `install -modules phone-audit`
  (plus `sheet,toast` if wanted), copy `web/playwright.config.ts` (set the port) and
  `web/e2e/phone.spec.ts` from a fresh scaffold, adapt the fixtures and routes, add the modules to
  the `check` list and `web/test-results/`, `web/playwright-report/` to `.gitignore`.

# Migrating to v1.13.0

Compatible for the code; the registry gains files, so the pin bump fails `check` for `api`,
`profile` and `pwa-shell` until `go tool frontend-registry sync -target . -modules <yours>` is run
and its diff reviewed (new files `src/foundation/online.ts`, `public/profile-theme.js`,
`src/foundation/NavBadge.tsx`; `shell.css` gains the nav badge rules, nothing else in it changes).
Nothing behaves differently until the app uses them (`docs/frontend-registry.md`):

- New modules `push`, `palette`, `scroll-edges`: `go tool frontend-registry install -target .
  -modules push` (and so on), then add them to the Dockerfile's `check`. Each replaces an app's own
  copy: delete it and import from `src/foundation/`.
  - `push`: the app's `public/sw-app.js` drops its `push` and `notificationclick` listeners for
    `importScripts('sw-push.js')` and `FoundationPush.handlePush(event, { fallbackTitle, icon })` /
    `FoundationPush.handleClick(event)`. Payloads keep their shape (`id` still works as the tag;
    add `tag` and `badge` where useful). A worker that called `navigate()` before `focus()` or
    opened any URL it was sent is fixed by the switch. The settings switch uses `usePush()` over
    the existing `/api/push/{key,subscribe,unsubscribe}` routes, `setAppBadge(n)` replaces the
    app's own badge call.
  - `palette`: `rank`, `normalize`, `readRecents(key)`/`pushRecent(key, id)` (the key is the
    app's existing localStorage key, so recents survive), `isTypingTarget` and
    `createShortcutHandler({ keys, go, primary })` replace the app's ranking, folding and shortcut
    guard. Shortcuts with Alt held (AltGr) and during IME composition no longer fire.
  - `scroll-edges`: `useScrollEdges(ref)` plus `className="edge-fade"` replace an app's own edge
    detection and mask rules; set `--edge-fade-start`/`--edge-fade-end` for other fade lengths.
- `api`: `useOnline()` and `isOfflineError(err)` from `src/foundation/online.ts` replace the app's
  own online/offline wiring.
- `profile`: an app with `themes` replaces its own theme bootstrap with
  `<script src="/profile-theme.js"></script>` in `<head>` before the stylesheets (an older storage
  key: `data-legacy-key="acme-theme"` on the tag) and moves its theme colours onto the meta:
  `<meta name="theme-color" content="#ffffff" data-light="#ffffff" data-dark="#16181d">`, before
  the script. A light-only app does not load it.
- `pwa-shell`: a nav count becomes `<span className="nav-badge-anchor"><Icon />
  <NavBadge count={n} label={…} /></span>`; the app keeps the badge's background, colour, radius
  and ring on `.nav-badge` (and `[data-tone]`), and drops its own positioning rules.
- New modules `sheet`, `toast`, `pull-refresh`: `go tool frontend-registry install -target .
  -modules sheet,toast,pull-refresh`, then add them to the Dockerfile's `check`. Details and
  examples: `docs/frontend-registry.md`.
  - `sheet`: import `src/foundation/sheet.css` after `shell.css`. Move the app's sheet onto a native
    `<dialog>` with `useSheet(ref, open, onClose)`; mark grabber and header `data-sheet-handle` and add
    `useSheetDrag(ref, { onClose, below })`. Delete the app's own portal, scrim element (style
    `::backdrop` instead), Escape listener, focus trap and focus restore, and every scroll lock on
    `body` (`lockScroll()` for other overlays). Keep the look; drop bottom padding that only cleared
    the home indicator (the spacer does it now) and inline drag transforms (`--sheet-drag` is applied
    as `translate`).
  - `toast`: import `toast.css`, render `<ToastRegion>` once and call `toast(text, { undo, tone })`
    where the app's own store was; `configureToasts({ undoLabel })` for the app's copy. Delete the
    app's store and region and any bottom offset that adds `env(safe-area-inset-bottom)` to
    `--shell-nav-height`.
  - `pull-refresh`: `usePullToRefresh(mainRef, refresh)` on `AppShell`'s `mainProps.ref` and the
    app's indicator from `{ pull, ready, busy }`; delete the app's own touch handling.
- New modules `touch`, `motion`, `phone-audit` (details in `docs/frontend-registry.md`):

  - `touch`: `go tool frontend-registry install -target . -modules touch`, then
    `import './foundation/touch.css'` after `shell.css`, before the app's CSS. Put `no-pan-x` on
    `html`, `body` and `AppShell`'s `mainProps.className`. Delete the app's own copy of the same
    rules (tap highlight, 16px fields, 44px floors, `text-size-adjust`, `overflow-x: clip` on the
    frame); keep its own larger sizes and press feedback. Remove `autoFocus` from fields on touch.
  - `motion`: install, `import './foundation/motion.css'` next to `touch.css`, and replace the app's
    `reduced()`/`prefersReducedMotion`, entrance hook, `viewTransition` and indicator hook with the
    ones from `./foundation/motion.js`. Move every animation and moving transition under
    `@media (prefers-reduced-motion: no-preference)` and delete a global reduced-motion kill switch
    (`* { animation: none !important }`, `.01ms`). Changed shapes: `useEntrance(ref, ready)` returns
    a boolean for `data-entering` instead of a class name; `useSlidingIndicator` returns
    `{ style, instant }` (Console's `box` + `indicatorStyle`, Finance's `useIndicator` with
    `data-ind` become a selector such as `[aria-current="page"]` and a key); `viewTransition` no
    longer carries a hero element (Paper keeps its own `doc-hero` naming around it).
  - `phone-audit`: install, `pnpm add -D @playwright/test @axe-core/playwright`, a Playwright config
    with the app's `baseURL` and server, and `e2e/phone.spec.ts` calling `phoneAudit({ routes, setup })`
    (example in the docs). Add `phone-audit` to the `check` list like the other modules. Paper's
    `e2e/phone-audit/overflow.mjs` and `pan.mjs` are covered by it, except the sibling-overlap,
    labels-touch, word-split and badge checks, which stay Paper's.

  Verified in a scratch app: `install -modules template,touch,motion,phone-audit`, frozen install,
  `tsc`, `vite build`, the audit at 390x844 clean on the template page (after app-owned 44px nav
  links and `no-pan-x`) and failing a planted 28px button with its selector.

# Migrating to v1.10.0

Compatible; nothing changes without the new configuration. `push` can hand the owner's messages
to a platform's hub, an app that tells the owner for every app, instead of sending its own web
push. To opt in:

- Only for the owner: the hub tells one person. Set `Hub` only on a `Sender` whose subscriptions
  are the owner's; an app with one `Sender` per person sets it on the owner's and on no other.
- Config: `push.Config.Hub` with `URL` and `Key`, from `PUSH_HUB_URL` and `PUSH_HUB_KEY`. The URL
  is the hub's in-cluster notify route, the key this app's bearer key there (at least 32
  characters, the hub's `access.Internal` caller key). Both unset: no hub. Keep the VAPID keys
  while the hub runs: they are the fallback.
- Code: where the app tells the owner, `sender.Notify(ctx, push.Message{Title, Body, Ref, Urgency,
  ID}, payload)` instead of `sender.Send(ctx, payload)`. `payload` is the app's existing
  service-worker message; it goes out when there is no hub or the hub fails. `Ref` is an app
  reference (`acme:invoice/42`), not a URL. `UrgencyLater` waits for the hub's digest; the zero
  value is `UrgencyNow`. The same `ID` replaces an earlier message at the hub.
- Errors: `ErrInvalidMessage` (a title of 1 to 120 characters, a body up to 500, the ref's shape,
  or the hub answered 400) sent nothing, on every platform. `ErrHubFailed` means the web push went
  instead; `Delivery.Devices` says whether it reached a device (after the hub's 429, too many
  messages, nothing went). Log both.
- An app with the hub and no VAPID keys gates on `Enabled() || HubEnabled()`, not `Enabled()`.

`Send` and `SendTo` are unchanged and never reach the hub: messages for other people stay on
`SendTo` or on a `Sender` without `Hub`, and a test push for the app's own devices on `Send`.

# Migrating to v1.9.0

Compatible; nothing changes without the new variable. `APP_SNAPSHOT_AT=HH:MM` (24h) takes the
SQLite snapshots once a day at that local time instead of every `APP_SNAPSHOT_INTERVAL`: the first
at its next occurrence after the start, then every day, so restarts no longer push it back. Set it
a little before the nightly volume backup; `APP_SNAPSHOT_KEEP` (2) then keeps today's and
yesterday's copy. Local time is `TZ` (without it usually UTC in a container); distroless static
carries the zone data, an image without tzdata needs it installed or `import _ "time/tzdata"`.
`sqlite.Open` fails on a time that is not strictly `HH:MM` (`2:15`, `24:00`), on
`APP_SNAPSHOT_AT` together with `APP_SNAPSHOT_INTERVAL`, and, with `APP_SNAPSHOT_AT` set, on a `TZ` the binary cannot load.
Explicit control: `SnapshotOptions.At`. A daily snapshot may take up to an hour; a failed one is
logged and tried again the next day, the earlier snapshots stay.

# Migrating to v1.8.0

Compatible. New package `googleauth` for an app that connects a person's own Google account
(`go doc googleauth`, the example shows connect, callback and a Google call):

- Config: the OAuth client (Web application) with the app's callback as a redirect URI, the
  scopes the app needs (`openid email` are added) and `OptionalScopes` it can do without. A
  client shared with other apps keeps `IncludeGrantedScopes` off.
- Store: the app's own tables. A state from `NewState` with the person and the PKCE verifier
  `AuthCodeURL` returns, for `StateTTL`, taken once in the callback and passed to `Exchange`; per person the three `Sealed` values, the account e-mail (`Grant.Email`,
  the additional data `Open` needs) and the granted scopes. A token key of 32 random bytes in
  base64 (`openssl rand -base64 32`) from a secret, read with `ParseKey` at startup.
- Use: `Client.AccessToken(ctx, refresh)` before each Google call; the Client caches access tokens
  per refresh token, so keep one Client per process. `ErrInvalidGrant` means the grant is gone:
  forget the token and offer to connect again. Disconnecting forgets the token and never revokes it.

An app with its own Google code (Omni, Paper) keeps its tables and key: `Key.Open(Sealed{ciphertext,
iv, tag}, user_email)` opens the stored rows and `Seal` writes the same format, so nobody consents
again. Its HMAC-signed state becomes a stored state with its verifier; its token cache and refresh code go; its required scopes move to
`Config.Scopes` (an optional one such as Paper's Gmail to `OptionalScopes`). An app whose client
is shared with others drops its revoke on disconnect.

# Migrating to v1.7.0

Compatible. The `profile` module gets a menu; `ProfileCard` and `SettingsSheet` stay.

- `ProfileMenu` replaces card plus sheet: `<ProfileMenu sections={…} />` bottom left of the
  sidebar, `<ProfileMenu compact sections={…} />` in the top bar on phones (a bottom sheet there).
  Language (and appearance) apply at once; there is no Save button.
- App entries are data (`MenuSection[]`): `toggle` and `choice` store `settings.extra[key]`, read
  them with `useSetting(key, fallback)`; `action`, `link` and `info` for the rest.
- `<ProfileProvider themes>` for apps with a dark look: the menu offers Auto/Light/Dark
  (`settings.extra.theme`) and sets `<html data-theme="light|dark">`; style
  `:root[data-theme="dark"]`. Without `themes` nothing changes.
- Other apps: `profile.New(…).Apps(client)` serves `{prefix}/apps` from directory (>= 1.10,
  `identity.Client.Apps`); without it, or with an older directory, the list is empty and hidden.
- The menu renders into `<body>`; an app's own `button` reset may still need a restore rule, check
  the menu in a screenshot.

# Migrating to v1.6.0

Compatible. `profile.Handler.FromAccess()` and `.Lookup(resolver)` serve `/api/me` to apps that
do not run `identity.Middleware` yet: the person is looked up by the Access e-mail for display only
(photo, name), and a person directory does not know still gets a profile named after the e-mail.
The app's own gate stays in front; the lookup admits nobody.

# Migrating to v1.5.0

Compatible (bump, `go mod tidy && go mod vendor`). New:

- `identity.Person.Spaces` and `Via` (directory >= 1.9): where the person's data lives in this
  app, their own space first, then each family space they share here. Key shared data by
  `identity.Space{Kind: "family", ID: …}`; `InSpace` checks a space a request names,
  `FamilySpaces` lists them. An older directory gives the own space only.
- `profile`: `profile.New(db, client, "/api/me")` mounted at `/api/me` behind
  `identity.Middleware` serves the person, their photo from directory and their settings in this
  app (`person_settings`, created on first use; language and the app's own keys).
- Registry module `profile` (`frontend-registry sync --modules profile`): `ProfileProvider` with
  the app's `Messages` (de, en; the browser's language by default), `useT()`, `ProfileCard`
  bottom left of the sidebar (compact in the top bar on phones) and `SettingsSheet` (language plus
  the app's own fields). Import `foundation/profile.css` after `shell.css`.

# Migrating to v1.4.0

Compatible (bump, `go mod tidy && go mod vendor`). New: periodic backup snapshots of every
writable SQLite database, off unless `APP_SNAPSHOT_DIR` is set. app-chart (0.7+) sets
`APP_SNAPSHOT_DIR=<persistence.mountPath>/.snapshots` for apps with persistence; nothing to change
in code. A wrong `APP_SNAPSHOT_INTERVAL` (not a duration, under 1m) or `APP_SNAPSHOT_KEEP` makes
`sqlite.Open` fail. Explicit control: `sqlite.StartSnapshots(ctx, db, path, opts)`.
Restore: scale the app to 0, copy the newest `<db>-<hash>-<time>.sqlite` over the database file,
delete its `-wal` and `-shm`, scale up.

# Migrating to v1.3.0

Compatible: `identity.Client.People(ctx)` lists everyone directory grants the app (kid profiles
included), for services whose callers name people (memory) and for pickers;
`identitytest.Directory.People` does the same in tests.

# Migrating to v1.2.0

v1.2.0 is backwards compatible (bump, `go mod tidy && go mod vendor`). New:

- `identity`: the directory person behind a request. Adopt it per app, when the app moves to
  directory people (principles: tenancy = person within a platform):
  1. directory: add the app to `callers` (key `caller-<app>-key`) and its namespace to
     `networkPolicy.callerNamespaces`; grant the people in the directory UI.
  2. App chart: `DIRECTORY_URL` (directory's in-cluster URL) and `DIRECTORY_KEY` (the same key,
     from the app's own secret). The scaffold's chart shows it (`directory.url`,
     `directory.existingSecret`, key `directory-key`).
  3. Code: `identity.ConfigFromEnv` → `identity.NewClient` → `identity.NewCache`, then
     `identity.Middleware(cache, opts)` inside `auth.Middleware` on the API. Local mode passes a
     nil resolver and `Options.Local`. Service tokens that act for someone go in
     `Options.ServiceTokens`.
  4. Data: key it by `identity.From(ctx).ID`; migrate old user ids to directory ids once.
  Tests use `identitytest.New(people...)` or `identity.NewContext`.
- `access.NewContext` puts a Caller into a context (tests of handlers behind access).
- Scaffold: notes are owned by the calling person, viewers read only, the chart requires the
  directory values, and AGENTS.md has the Tenancy section.

# Migrating to v1.1.0

v1.1.0 is backwards compatible: bump the pin, `go mod tidy && go mod vendor`, then
`go tool frontend-registry sync -target web -modules api,pwa,pwa-shell` and review the diff.

Service worker (template-owned, not covered by `check`): copy the new
`frontendregistry/sources/pwa/sw.js` over `web/public/sw.js` and keep your additions in
`web/public/sw-app.js`, which the worker loads when it exists (a fetch listener there that answers
a request calls `event.stopImmediatePropagation()`). The new worker caches only the shell and
`/assets/`, skips `/pwa/`, and drops the older caches of its scope on activation. Pass the app name
to `registerServiceWorker({ name: '<app>' })` in `src/main.tsx` to name the cache.

Behaviour change: `sqlite.Open` now begins transactions `IMMEDIATE`. Two processes on one database
no longer fail with `SQLITE_BUSY_SNAPSHOT`; a second writer waits up to the busy timeout instead.
Read-only transactions that should not take the write lock use `sql.TxOptions{ReadOnly: true}`.
`sqlite.Snapshot` also works on filesystems without hard links.

Optional adoptions (nothing breaks without them):

- Readiness: mount `GET /readyz` with `server.Ready(dbPing)` next to `/healthz` and point the
  chart's `readinessProbe` at `/readyz` (liveness stays on `/healthz`). Drop any checks passed to
  `server.Health`; they were always ignored.
- Security headers: replace the app's own header middleware with
  `web.Headers(web.HeaderPolicy{CSP: <the app's CSP>})`. It adds COOP, HSTS and Permissions-Policy;
  check the app against them (an app that embeds itself in a frame sets `FrameOptions: "SAMEORIGIN"`).
- Chart: the scaffold no longer bakes the Access team into `values.yaml`; `cfTeamDomain` is empty
  and `required`. Existing apps may do the same once their wrapper sets `cfTeamDomain`.
- Authentication config: `cfg, err := access.ConfigFromEnv(addr)` then `access.New(cfg)` replaces
  the hand-written `access.Config` from `AUTH_MODE`/`CF_*` (same variables, same separators).

# Migrating to v1.0.0 (platform-upstream)

v1.0.0 is the first release under the neutral module path. It contains everything of
`castillo-platform/app-foundation` v0.21.0 and `niiku-platform/app-foundation` up to 8eb1954
(`agentkit.GuardRemote`, `access.Remote`). The API is unchanged apart from `appscaffold`.

In an app:

```bash
go env -w GOPRIVATE=github.com/platform-upstream/*
grep -rl 'github.com/\(castillo\|niiku\)-platform/app-foundation' --include='*.go' --include=go.mod . \
  | xargs sed -i 's#github.com/\(castillo\|niiku\)-platform/app-foundation#github.com/platform-upstream/app-foundation#g'
go mod edit -require=github.com/platform-upstream/app-foundation@v1.0.0   # before tidy: the old tag does not exist under the new path
go mod tidy && go mod vendor && gofmt -w cmd internal
go tool frontend-registry check -target web -modules api,pwa,pwa-shell   # sync + review if it differs
```

Then move manifest and icons to `web/public/pwa/` (links in `index.html`), let `web.Public` (or
`web.PublicFiles`) pass them without a session, and add the host to `pwa_hosts` in the platform
OpenTofu. Color did exactly this in castillo-platform/color fb0bd75.

Windows: Go fetches the private module through git; give it gh as the credential helper:

```bash
export GIT_CONFIG_COUNT=2 GIT_CONFIG_KEY_0=credential.helper GIT_CONFIG_VALUE_0= \
  GIT_CONFIG_KEY_1=credential.helper GIT_CONFIG_VALUE_1='!gh auth git-credential'
```

`appscaffold.Options` needs a `Platform` (org, domain, registry, Access team); the CLI reads it
from `-platform platform.json`. `reference-app` is gone; the scaffold test covers its role.
