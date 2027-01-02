# Changelog

> Every release since the design module came (v1.23.0), newest first.

Source: https://platform-upstream.github.io/app-foundation/getting-started/changelog/

One entry per release; the steps an app takes after the pin bump are in
[MIGRATING.md](https://github.com/platform-upstream/app-foundation/blob/main/MIGRATING.md). A component
page lists the releases that changed it under "Changes".

Releases follow SemVer: a minor release adds and fixes without breaking, a major one breaks and
says how to move. Apps pin a release in `go.mod` and sync with `go tool frontend-registry sync`.

## v1.58.0

### Apps open at once: the start page comes from the cache

- Copy the new `public/sw.js` (a template file, `sync` leaves it alone). Nothing else to change.
- The start page (`/`, with any query) opens from the service worker's cache, together with the scripts and styles its `<head>` names, and is fetched again behind it. Measured with Finance on a phone profile: first paint 376 → 216 ms at 60 ms of latency, 580 → 272 ms at 150 ms.
- A reload, whoever asks for it, always reaches the network: an `onAuthRequired: () => location.reload()` still ends at the sign-in. When the background request meets an expired Cloudflare Access session, the worker drops the shell and sends the window to the sign-in itself.
- After a release the first start may show the old build for a moment, until `registerServiceWorker` reloads into the new one; its files are in the cache by then.
- `registerServiceWorker`'s check for a newer build costs no request of its own any more on a start.
- A release that breaks before `registerServiceWorker` runs stays for one start longer: the fix comes with the second.
- HTML that differs per person, and pages of your own beside the app (shared links, mail views), must carry `Cache-Control: private` (as before).
- Signing out (`/cdn-cgi/access/logout`) drops the shell, so the next start begins at the sign-in.

## v1.57.1

### The phone audit takes about half the time

- Nothing to change; run `go tool frontend-registry sync` after the pin bump.
- `phone-audit`: `layout-shift` and `sideways-pan` no longer sit out their whole window on a page that has nothing left to do. They end once no request is under way, no timer falls due in the window, no finite animation runs and the page stands still; otherwise they wait as long as before. A shift or a navigation that comes late is found as before.
- The audit mostly waits, so it gains from more browsers at a time: Finance's 544 checks took 9:42 min with 4 workers and 3:44 with 8, on 3 cores and about 3 GB.

## v1.57.0

### SQLite keeps prepared queries

- Nothing to change; the pin bump is enough.
- `sqlite`: every connection keeps its latest 128 reading queries (`SELECT`, `WITH`) prepared, so a query that comes again skips SQLite's parser and planner. A short query takes about a fifth of the time; the tests of an app with many queries ran a fifth faster. Writes and PRAGMAs are prepared each time as before, a schema change is noticed.
- `sql.Conn.Raw` now hands out the foundation's connection. It has `NewBackup`, `NewRestore`, `Serialize` and `Deserialize`; other methods of the driver's own connection are not there.
- SQL that puts values into the text instead of `?` gains nothing: each text is a query of its own.

## v1.54.0

### Sheets: one after another without a flash, and none that changes on its way out

- Nothing breaks; run `go tool frontend-registry sync` after the pin bump.
- A sheet that opens in the moment another one closes (a list hands over to a detail) takes its place: a short fade, the scrim stands still. Before, both slid and the page flashed up between them. Your own CSS or a wrapper against that can go. A look of your own for `sheet` without `design` reads `data-swap` on the new `<dialog>`.
- `Sheet` keeps title, body and foot while it slides out, so an app may clear the entry at once.

### Back, then a tab at once

- `pwa-shell`: Back restores the old scroll position for up to a second. A tab tapped within that second no longer opens in the middle of its page.
- A page opened in the very frame of a scroll no longer loses the position Back returns to, and a slow device gets more than a second to build the page before the position is given up.

### Lists, chips and small parts

- `Disclosure flush`: the rows of a `Group` stand directly in the box that folds (no box in a box).
- `Group glide`: rows that change their place glide there (a checked task goes to the end). Off by default.
- `ChipRow equal`: one line of equal columns, for the days of the week.
- `HeadButton filled`: the accent ground for the page's one main action. `Avatar color`: the person's own colour.
- `EmptyState art`: the app's own picture in place of the icon.
- `CropSheet` (`DesignFile.tsx`): the person chooses the square part of a picture (drag, pinch, slider).
- `TabBar filled`: a soft fill in the active tab's icon. `Toasts icons`: a mark before the message. Both off by default.
- `Row endAction`: a button of the app's own is no longer covered by the row (a press went nowhere).
- `PullIndicator` shows what `usePullToRefresh` returns, and the class `ds-busybar` places `BusyBar` at the top of the screen. An app that drew its own ring or line can drop it.

## v1.53.0

### What's new: the picture plays through at once, sentences instead of steps

- A slide's picture pops in and tells its story in under two seconds, rests, and repeats every six seconds, three times in all. Before it moved in step with three numbered lines, which took four seconds and asked to be read along.
- `/whats-new.json`: `more` (one or two sentences after `text`) replaces `steps` and `points`. Both are now ignored: an old file stays valid and shows its `text`. Write `more` for the slides that should say more than one sentence.
- Pictures of an app (`whats-new-scenes.tsx`) stay as they are. Run `go tool frontend-registry sync` after the pin bump.

## v1.52.0

### What's new: a walk-through with steps, and the app's own pictures

- Nothing breaks for an app that passes no `scenes`; run `go tool frontend-registry sync` after the pin bump.
- The cards after an update are now a walk-through: an overview with a tile per topic, then a slide per new function with a picture on a light wash of the app's colour and three numbered steps that run along with it. The whole screen on a phone, a dialog from the tablet on.
- `/whats-new.json`: beside `scene` a feature may carry `short` (its word on the tile) and `steps` (three short sentences, one line each on a phone, about 42 characters); the file may carry `intro: { "text", "cards" }`, the overview's sentence for exactly these titles. Old files stay valid: without `steps` a slide shows its `points`, then its `text`.
- An app draws its own pictures from the new file `WhatsNewKit.tsx`, three moments each, in a file of its own that loads with the cards only. `scenes` of `WhatsNewCards` and `WhatsNewPage` is now a function that loads it (before: the pictures themselves, as SVG); pass the same constant to both: `const newsScenes = () => import('./whats-new-scenes.js'); // default export: WhatsNewOwnScenes <WhatsNewCards state={wn} scenes={newsScenes} /> <WhatsNewPage state={wn} scenes={newsScenes} />`
- The general pictures stand on a white card in the app's colour; the five fixed colours (`whatsNewTones`) are gone.
- Every device sees the newest slides once more: what it has shown is now kept under `whats-new-steps:<app>`.

## v1.51.1

### What's new: the history no longer blocks Chromium; the cards compile under `noImplicitOverride`

- Take this version instead of v1.51.0: pin bump and `go tool frontend-registry sync`, nothing else.
- `whats-new.css`: with previews on the page, one layout of the history took seconds in Chromium (a pressed button, a resize). The preview's picture now lies out of the flow; it looks the same.
- `WhatsNewScenes.tsx` did not compile in an app whose tsconfig sets `noImplicitOverride`.

## v1.51.0

### What's new: cards after an update

- Nothing breaks; run `go tool frontend-registry sync` after the pin bump. An app with `whats-new` adds one line to its shell:
- After an update a card per real new function opens by itself, with a small animated picture (a white window on one of five colours, the same in every app), a title and two to four bullets; at most five, once a day, never over an open sheet, a field in use or a person who has begun. `hold` keeps them back where they would disturb (a child's area, a camera) and takes open ones away.
- `/whats-new.json`: a feature may carry `scene` (a name of `WHATS_NEW_SCENES`, or of the app's own `scenes`) and `labels` (up to five words in the picture). Without a scene nothing opens; old files stay valid; a name the app's copy does not know shows the feature's icon. An update a device has already seen counts as new again when its `rev` goes up; a card it has shown by itself does not come again.
- `points` beside `scene`: two to four bullets `{ "icon", "lead", "text" }`, the lead bold, together about 38 characters (one line on a phone); without them the card shows the feature's `text`.
- The first time a device opens the app with the cards, they introduce its newest features of any age.
- `WhatsNewPage` shows those features as previews, with "Nochmal ansehen".
- A browser driven by a test never opens the cards (`navigator.webdriver`); set `auto` to test them.
- The module has two more files, `WhatsNewCards.tsx` and `WhatsNewScenes.tsx`: a lazy chunk of their own.
- `sheet`: a dialog closed and shown again at once stays open and keeps its lock (the late `close` event of the first showing cleared the second).

## v1.50.2

### The service worker answers before it has stored a file

- Copy the new `public/sw.js` (a template file, `sync` leaves it alone).
- Files under `/assets/` and the shell reach the page as they arrive; storing them runs beside it. Before, `fetch()` answered only once the whole file was in the cache: a progress bar stood still and a time limit between chunks cut off large files on a slow line.
- A failed write to the cache (full disk) no longer turns a good answer into "offline".

## v1.50.1

### A link in "Über diese App" closes the sheet

- Nothing to do; run `go tool frontend-registry sync` after the pin bump.
- `AppInfo`, `AppInfoSheet`: a tap on one of `links` closes the sheet, then runs `onSelect`. Opened from a menu the sheet lies on the top level, where the app could not close it: it stayed in front of the page the link had opened. A `key` or state that an app used to close the sheet can go.

## v1.50.0

### Work of the AI: plan, approval, many changes; extreme values and layers that turn round

- Nothing breaks; run `go tool frontend-registry sync` after the pin bump.

**New, in `DesignAi.tsx` (loaded only by pages that use it):**

- `WorkPlan`: a plan with all its steps before the start; the same card then shows how far it is, what failed and the outcome, and folds away once it is done. `detail` of a step takes facts, a diff or a button of its own; `status` replaces the state's words.
- `ApprovalCard`: why, exactly what, until when. An approval that ran out (`expired`) is checked again before it can be given.
- `ChangeList` with `sureChanges(changes)`: many proposed values grouped by the new value; the unsure ones stand apart at the end and are not chosen.
- They show what the app hands them; the run, its clock and the words of another language (`text`) are the app's. An app with an own list of steps can replace it: its states map to `open`, `running`, `done`, `failed`, `skipped`.

**Seen at once, without a change in the app:**

- Toast, calendar and combobox list turn round where they are when they are closed while they open. They move by transitions: a test that waits for the keyframes `ds-toast-in` or `ds-toast-out` waits for the transition of `opacity` instead.
- A word longer than its column breaks inside it in `Hero`, `SectionHead`, `SuggestCard` and `EmptyState`; a wrapping chip is cut with an ellipsis. Such a word used to widen the page.
- A change of light, dark or brand holds every colour transition for one frame (`data-recolor` on `<html>`, set by `profile-theme.js`): nothing fades behind a page that has already changed.

## v1.49.0

### Rows, forms, gestures and page changes

- Nothing breaks; run `go tool frontend-registry sync` after the pin bump. Old props and classes stay.

**Seen at once, without a change in the app (refresh your picture tests):**

- `Row`: a figure beside title and subtitle sits on the title's line, with or without a `meta`; it was in the middle without one. `--ds-row-figure-align: center` brings the middle back. No width is reserved for a figure any more (`--ds-row-value-min`, was 7ch): titles get more room. A subtitle's last part steps aside when it would end as "·…".
- `Hero`: less room between its lines and under it; `tags` and a plain `sub` share one line.
- `Sheet` from 744 px on is as high as its content (it always took 80 % of the window). `tall` keeps one height, for a sheet whose content changes while it is open. The sheet's title starts at 16, on the edge of its fields.
- `PageLayout`: on a tablet the sections of `aside` stand two and two under the main column if every child of `aside` is a `<section>`; `extra` stands beside the facts. As a third column it gets 320.
- `ActionBar`: from 744 px on its buttons end on the edge of the content, not of the window.
- `ViewSwitch` shows a view's `count` on a phone too: the button's name is then "Alle 2".
- `color-scheme` is `light only` in light (no browser darkens the page by force): a test that expects exactly `light` changes.
- Text size large: titles and subtitles of rows wrap instead of being cut.
- `SuggestCard` is neutral: white on the page, the page tone in a box. Its icon and main button keep the brand colour.
- `LineChart` and `Spark` with `area`: the area fades out towards the bottom.
- More contrast draws boxes with a clear line; Windows contrast themes keep the shape of controls.

**Behaviour that was wrong:**

- `Form`: errors in `errors` (from the server) no longer block the next submit; they show until the field changes, and again when the server answers with a new object. An error whose name has no field reaches `onInvalid` (and warns in dev). `NumberField`, `SelectField`, `Slider` and `ChoiceCards` take `name` and show their error. (`SelectField` and `ChoiceCards` are buttons and send no `change`: their server error stays until the next submit or a new `errors` object.)
- `Row link`: a router's link gets `id`, `onClick`, `aria-current`, `target` and `rel` too. An app that set them itself can stop.
- Swipe actions: a swipe the system breaks off (a call, the notification centre) runs nothing; a short flick opens the actions, a flick back closes them.
- Sheet: pushed back up at the end of a drag it stays; the scrim fades with the drag; closed while it still opens it leaves from where it is. `ds-sheet-out` of your own? Start it at `var(--sheet-from, none)`.
- A finger beside an open `ContextMenu` or `InfoTip` only closes it (the row below opened too).
- `Table onRow` does not fire for a click on a link, button or label inside the row.
- `SwitchButton`: a passed `onClick` runs beside `onChange`; it replaced it.

**New, each worth a look in every app:**

- `confirmSheet` instead of `window.confirm`: one line per place, the host is in `<Toasts />`. `if (!(await confirmSheet({ title: '„Strom“ löschen?', text: 'Der Beleg ist danach weg.', confirm: 'Löschen', danger: true }))) return;`
- `usePageFocus(path, title)` once beside `<AppShell>`: after a page change the focus goes to the heading, after Back to the row it came from; `title` becomes the document's title. `<SkipLink />` before `<AppShell>` (the main needs `id="main-content"` and `tabIndex={-1}`).
- `toast(text, { group: { key, text: (n) => … }, undo })`: several of a kind become one message ("3 archiviert") with one undo. A finger swipes toasts away.
- `Hero value` (the page's figure, 28), `Row done` (`true` or `'strike'`), `Table foot`, `Icon size` (sm, md, lg, xl), `ListSheet` typed by its options.
- `design-check` warns about raw controls, `confirm()` and `<Field type="date">`, without failing. Freeze what is there and fail on anything new: `node scripts/design-check.mjs --write-baseline --baseline design-baseline.json`, then `"designCheck": { "baseline": "design-baseline.json" }` in `package.json`.
- Charts to read values from, in `DesignChart.tsx`: `LineChart` (finger, mouse and arrow keys read a value; `null` is a gap; `compare`, `step`, `area`, `masked`), `Bars`, `ShareBar`, `Legend`, `ProgressRing`. Keep the reading (`onRead`) in a small component around the figure and the chart, not in the page: it changes with every move of the finger. `Spark` takes `null` and `color`.
- `IconChip soft`: the quiet tint for lists with many icons. `Initials color={nameColor(name)}`: a person keeps one colour.
- `--ds-text-word-space`: room between words for a face with a narrow space (Manrope: `0.06em`).
- The command palette, in `DesignCommand.tsx`: `useCommandSheet()` gives ⌘K / Ctrl+K and the props for `<CommandSheet groups={…} search={(q, signal) => …} />`. An app's own ranking stays with `ranked: false` on the group.
- Files, in `DesignFile.tsx`: `FileButton`, `useFileDrop` with `<DropHint />`. Wrong files are named in an error toast.
- `design` requires `palette` now: an app that had only `design` gets `palette.ts` and `shortcuts.ts`.
- `profile`: the person row of the settings shows role and address on a line each.
- `/_kit` is ordered by what a block is for, with links to its chapters. Tests that look for "Neu in v1.…" there need another anchor.
- Build target: set `cssTarget` to `['safari17.5', 'chrome123', 'firefox128']`.

## v1.48.0

### App facts leave the public /version; AppInfo reads them behind the sign-in

- `/version` answers without a sign-in, so it now carries the build only. Nothing breaks: an app that only bumps the pin (and runs `go tool frontend-registry sync`) keeps its versions line and sheet; the section "Daten" is gone until the app mounts the new route.
- `server.Version` (`/version`): `version`, `commit`, `foundation`, `go`, `built`, `started`, `platform`, `repo`, `whatsNew`, never `facts`.
- `server.VersionFacts` is deprecated and serves nothing: it still compiles, never calls the functions and logs one warning. Move its arguments to the new handler, on the app's API behind the access check: `// before, in main.go: server.VersionFacts(sqlite.SchemaFact(db.DB, "Schema")) api.Handle("GET /api/version", server.AppVersion(sqlite.SchemaFact(db.DB, "Schema")))` `server.AppVersion(facts...)` answers the build plus `facts`, `Cache-Control: no-store`. It needs the caller that `access.Authenticator.Middleware` puts into the request (`access.CallerFrom`) and answers 401 without one, before any function runs. An app that verifies requests itself (`Identify`) hands the caller on with `access.NewContext`. Labels in the reader's language: build the facts per request, `func(w, r) { server.AppVersion(factsIn(lang(r))).ServeHTTP(w, r) }`.
- `AppInfo`, `AppInfoSheet`: the build comes from `endpoint` (`/version`), the facts from the new `factsEndpoint` (default `/api/version`), asked for when the sheet opens. A missing or refused route hides the section. An app without facts passes `factsEndpoint={null}` and nothing is asked (otherwise the browser's console notes the 404). `endpoint="/api/version"` keeps working: both come from one request.
- Demo mode: pass what the app's other requests carry, `headers={demo ? { 'X-App-Dataset': 'demo' }: undefined}` (or a parameter in `factsEndpoint`). Answers are kept per route and headers. On the server the demo's API mounts its own `server.AppVersion` with the demo's facts.
- Apps from the scaffold: copy `facts` and the route from `internal/api/api.go`, drop the `server.VersionFacts` block in `main.go`; `main_test.go` checks both routes.

### ProfileMenu: an accent badge on the initials stands out

- Nothing to do. On an avatar without a photo (the initials on the app colour) an accent dot or count takes the initials' colour with a ring in the avatar's; it had the avatar's own colour before. With a photo, and with `tone: 'danger'`, it is as it was.

## v1.47.1

### The sheet audit ignores React Aria's hidden date input

- Nothing to do; run `go tool frontend-registry sync` after the pin bump.
- `design-audit` rule `ds-sheet-overflow` no longer reports a sheet with a `DatePicker` or `DateField` as hundreds of px too wide: React Aria puts a hidden native date input for autofill next to the field, a 1 px clipped box fixed at the window's edge. Like `ds-field-overflow`, the rule now skips a visually hidden box and what is in it. An app test that looked for `input[type=date]` in a sheet finds that hidden input: look for `.ds-datefield__group` instead.

## v1.47.0

### AppInfo from a menu on the top level, a badge on the profile button, What's-new fixes

- Nothing breaks; run `go tool frontend-registry sync` after the pin bump.
- `AppInfo` in `ProfileMenu foot` or the MoreSheet's `extra`: a tap now closes the menu or sheet first and opens "Über diese App" on the top level (it opened inside the menu's dialog before: undimmed menu on a desktop, overlaps and a needless scrollbar on a phone). ×, Escape, the scrim and a drag close it; the focus goes back to the profile button or the More tab. Nothing to change. An app's own row in those places that opens a sheet can do the same with the design module's `useSheetHost()`: `const host = useSheetHost(); onClick={() => host ? host.handOff((returnFocus) => <MySheet returnFocus={returnFocus} />): setOpen(true)}` `AppInfoSheet` takes `returnFocus`. The sheet module keeps the focus in a sheet opened while an older one slides out.
- `ProfileMenu badge?: ShellBadge`: a dot or count on the profile photo, drawn as at a tab or a head button, accent unless `tone` says otherwise; its `label` is read with the button's name. An app without a More tab (Listen, Familien-Todo) shows what is new there: `const wn = useWhatsNew({ app: 'listen', name: 'Listen' }); <ProfileMenu compact badge={wn.badge} foot={<AppInfo name="Listen" links={[{ label: 'Was ist neu', icon: 'gift', badge: wn.badge, onSelect: openWhatsNew }]} />} />` `profileButtonLabel` takes the badge as a fourth argument.
- `WhatsNewRow`: while something is new its dot sits at the icon's top end corner (as on a More tile, the same badge rules: `.ds-row__lead.nav-badge`), inside the row; it sat in the row's padding before. The title stays bold. An app's own `Row lead` can carry a badge the same way (`<span className="nav-badge-anchor">{chip}<NavBadge … /></span>`).
- `WhatsNewPage`: a week of fixes only lists them under its title ("Kleine Korrekturen" once, no disclosure); beside features they fold under a neutral grey chip (it was the accent, red in some brands). The page takes the shell's content width and centring (`PageLayout`) instead of a 760 px column on the left; an app that wrapped it in a width of its own can drop that.
- `Disclosure icon` takes an `<IconChip …/>` element as the lead itself (it was wrapped in a second chip unless it carried the class `ds-ichip`).

## v1.46.0

### AppInfo: the versions line and "Über diese App", more on /version

**Nothing breaks; run `go tool frontend-registry sync` after the pin bump. Every app adds the line:**

- Design module: `AppInfo` (`./foundation/DesignAppInfo.js`, new with `app-info.ts`) goes last in the More sheet's `extra` (or the new `ProfileMenu foot`): one quiet line "Paper 1.58.0 · Fundament v1.46.0" that opens the sheet "Über diese App" (versions, commit link, built and live since, platform, "Neue Version bereit" with "Neu laden", session, push, the app's facts, device storage with "Cache leeren", "Kopieren" for a bug report). `import { AppInfo } from './foundation/DesignAppInfo.js'; const { profile } = useProfile(); // profile module, if the app has it const push = usePush(); // push module, if the app has it <MoreSheet … extra={<>…<AppInfo name="Paper" session={{ name: profile?.name, email: profile?.email, expires: profile?.sessionExpires }} push={push.state === 'on'} links={[{ label: 'Was ist neu', icon: 'gift', onSelect: openWhatsNew }]} /></>} />` German by default; `text={APP_INFO_TEXT_EN}` for English. `links` takes the app's rows (with a `ShellBadge`, toned like a More tile). Docs: components/app-info.
- `server.Version` (`/version`) adds, all optional and left out when empty: `built` (vcs.time or `APP_BUILT`), `started` (process start), `platform` (`APP_PLATFORM`, else `PLATFORM_BRAND`), `repo` (`APP_REPO`, else a github.com main module path), `whatsNew` (`server.VersionWhatsNew` or `APP_WHATS_NEW`) and `facts`. The four old fields stay as they were.
- Optional app facts on `/version` (public: no person, host, path or secret): `server.VersionFacts(sqlite.SchemaFact(db.DB, "Schema")) // highest applied migration server.VersionFacts(func(ctx context.Context) []server.Fact { return []server.Fact{{Label: "Letzter Abruf", Value: last.Format(time.RFC3339), Kind: server.FactTime}} })` Register them once at start-up (not in a handler constructor that tests call again). `sqlite.SchemaVersion(ctx, db)` returns the number alone.
- `access.Caller.Expires` is the Access assertion's expiry; `profile` reports it on `/api/me` as `sessionExpires` (the frontend `Profile` type has it).
- Apps from the scaffold: `main.go` registers the schema fact (`store.Schema`); copy those lines.

## v1.45.0

### New module whats-new: what's new in an app (dot, More sheet row, history page)

**Nothing to do for an app that does not want it. To show what is new (variant B: no popup):**

1. Add `whats-new` to the `-modules` list of `go tool frontend-registry sync` and `check` (the Dockerfile's check too; it requires `design`) and import `./foundation/whats-new.css` in `main.tsx`.
2. Call `useWhatsNew({ app, name })` once in the shell; pass `badge` to the TabBar's `more` (or a MoreTile), `dot` to the sidebar entry, `<WhatsNewRow state onOpen />` to the MoreSheet's `top`, and render `<WhatsNewPage state />` on a page titled `state.text.title` ("Neuigkeiten").
3. Let the CI write the file: an app that delivers every push adds `whatsNew` (`file: web/public/whats-new.json`, `name`, `language`, `mode: weekly`, `about`) to `.ci/pipeline.yaml`; the delivery then writes the week's entry before the image build and commits it back with `[skip ci]`. Without the file the page shows "Noch keine Neuigkeiten" and no dot.
- Details: docs/frontend-registry.md, "What's new: `whats-new`".

## v1.44.3

### Calendar days and date segments a target wide, read-only field values centred

- Nothing to do; run `go tool frontend-registry sync` after the pin bump.
- `<output class="ds-input">` (and a `div`/`span` with `.ds-input`) centres its value vertically like an input (`display: flex; align-items: center`); place it in the line with `justify-content` (an amount: `flex-end`). An inline `display`/`align-items` set for that can go.
- `DateField`/`DatePicker` segments take a tap at least a target wide (44 px on a phone, 36 with a mouse), centred on the digits; the digits keep their width, neighbours share the overlap.
- Calendar: the popover's days are 44 x 44 under a finger (40 with a mouse) and the popover widens to seven of them (332 px). Where a panel is narrower than seven days (a sheet on a 320 phone) the grid reaches into the panel's inset, centred.
- `LookPicker`: the gap between steps now lies inside the steps (half on either side, the row of steps reaching half a gap past the row's text), so a step's word has the gap's room ("Sehr rund" stays on one line in five steps on a 390 phone). The swatches keep their place.
- `AmountField` large: the currency button spans the field's height (was 22 px with a mouse).
- Apps from the scaffold: copy the lockfile step and installTools. `scripts/foundation-sync.sh` now refreshes `pnpm-lock.yaml` (`pnpm install --lockfile-only --ignore-scripts` in the nearest directory that holds it) when the sync changed `package.json`, and `renovate.json`'s postUpgradeTask installs `golang`, `node` and `pnpm`. Without them a Renovate app-foundation PR stays red at `pnpm install --frozen-lockfile` whenever the registry moves an npm pin. Take both files from a newly scaffolded app (or platform-upstream/console).
- design-audit: `ds-field-overflow` skips fields inside a visually hidden box (React Aria's hidden date input); `ds-text-inset` skips text that is only read out (`.ds-sr`, `aria-hidden`).

## v1.44.2

### Short segment options on a tablet, number field ranges, quiet toast region, initials shade, segment audit

- Nothing to do in most apps; run `go tool frontend-registry sync` after the pin bump. Check your `Field type="number"` fields that pass `min`/`max` (see the second point).
- A full-width `Segment` with short labels ("1×", "2×", "3×", "5×") gives each option at least `--ds-target` (44 on touch, 36 with a mouse) from 744 px on. Its options kept `min-width: min-content`, which beat the tablet rule's `min-width: var(--ds-target)`, so they measured 40 px on an iPad and the phone audit failed at 820×1180 and 1180×820. The option's own column now starts at the target less its side padding; a long label still keeps its words. Phones (below 744) are unchanged.
- `Field type="number"` does not check or clamp `min`, `max` or `step`, and has not since v1.32 (it became a text input with the decimal keypad; that entry said the attributes are no longer on the element). This is intended, not a regression: a native number input never clamped either, it only blocked a form's submit and bounded the spinner. `NumberField` takes no `min`/`max` either. An app with bounds checks them itself: an `error` under the field while the value is out of range ("Höchstens 14 Tage."), and the save clamps or refuses it (rule `field.range`). A small count in steps takes `Stepper`, which stops at `min` and `max`; a position on a range takes `Slider`. The Field docs and the JSDoc of `Field` and `NumberField` now say so.
- The toast region without a toast has no box: `.ds-toasts` drops its padding while it holds only its two live regions, and the live regions (`.toast-live`, still visually hidden and read) are `position: fixed` at the window's corner. Since v1.32 the empty region kept 12 px of padding and moved with the footer, so a footer that grows above the tab bar (a hint line) was a `layout-shift` finding of the phone audit on `div.toast-region.ds-toasts`. A shown toast moves with the footer as before.
- Filled `Initials` with dark letters (`on`) on a light tint (a directory face) are shaded towards white instead of black, so the letters keep 4.5:1 (they fell to 4.0–4.2:1 in light mode since v1.33). The shade's direction follows the letters' OKLCH lightness (new component tokens `--ds-initials-ink-split`, `--ds-initials-ink-gain`; a relative colour, where the browser supports it); light letters, or none given, keep the darker shade. An app that set `--ds-initials-shade: 0%` for such faces (directory) can drop that override.
- Phone audit, `ds-segment-cut`: an option's scroll width alone no longer counts as a cut label. Read-out-only text (`.ds-sr` or an app's own sr class: absolute, 1 px, clipped) and a hit area drawn past the button (`::after` with a negative inset) widened it without showing, so a radiogroup of dots named by read-out-only text (the docs site's brand switch) was reported as cut. Only shown text past the option or track, or a shown box that clips its text, counts now.

## v1.44.1

### Trend beside an amount stays flush right, date segments easier to tap

- Nothing to do; run `go tool frontend-registry sync` after the pin bump.
- A `Trend` with `context` at a row's end (`Row` `value`/`meta`) now ends flush with the amount above it, also when the context wraps under the pill on a phone. It used to start at the left of the end column, so pill and context sat ragged against the right-aligned amount.
- A `DateField`/`DatePicker` segment (day, month, year) takes a tap over the field's full height (44 px on a phone) instead of its 30 px text box; nothing changes visually.

## v1.44.0

### Badge tone, More tile labels whole

- Nothing to do in most apps; run `go tool frontend-registry sync` after the pin bump. Check a `badge.dot` that means an error or a warning (see the first point).
- `TabBar` (`items[].badge`, `more.badge`), `MoreSheet` (`tiles[].badge`) and `HeadButton` (`badge`) take one badge type, `ShellBadge`: `{ count, label, dot?, tone? }` with `tone: 'accent' | 'danger'`. A dot without `tone` is now **accent** (the brand's mark colour, `--ds-color-indicator`; was red): the dot means new or unread. A dot for an error, a warning or something overdue sets `tone: 'danger'` to stay red. A count without `tone` stays red as before; `tone: 'accent'` draws it in the app colour with the on-accent ink. `HeadButton` badges may now be dots too.
- New component tokens: `--ds-badge-dot` (`--ds-color-indicator`), `--ds-badge-accent-bg` (`--ds-color-accent`), `--ds-badge-accent-ink` (`--ds-color-text-on-accent`). The accent dot measured 3.64:1 (Omni light) to 8.12:1 against the docked bar, the capsule and the sheet in every lab brand, light and dark.
- In the docked bar a dot sits beside the icon's top end like a count (2 px clear of the icon), no longer on its corner.
- `MoreSheet` tile labels never break inside a word (no `hyphens: auto`, no `break-word`; `text-wrap: balance`, whole words on up to two lines). When a word is wider than its tile, every label of the grid takes `--ds-tile-label-fit` (12 px, new token with `--ds-tile-label-fit-leading`); if it still does not fit, the grid drops a column, down to two (`data-fit`, `data-fit-columns` on `.ds-tiles`, set by `MoreSheet`; over a `columns` prop too). Short labels keep four columns at 14 px. Keep tile labels short ("Einstellungen", "Mitteilungen"): "Benachrichtigungen" costs a column on a phone. The phone audit accepts the 12 px labels (`ds-small-text`) and now judges tile labels by `ds-label-break`.

## v1.43.0

### Optional demo mode

- Nothing to do; optional demo mode for public previews, see the access package docs.

## v1.42.0

### Sheet exit, docs of every prop, small look fixes

- Nothing to do in the apps; run `go tool frontend-registry sync` after the pin bump.
- `sheet`: a sheet leaves the way it came. `hide()` sets `data-closing` on the dialog and closes it when the exit animation ends (at most 400 ms; at once without an animation or with reduced motion; a drag that slid it out closes at once); the sheet is inert meanwhile, and showing it again during the exit completes the close and opens it afresh. `design` animates `dialog.ds-sheet[data-closing]` (slide down, backdrop fades, `--ds-duration-spatial`, `--ds-ease-exit`). A test that expects the dialog closed right after `hide()` waits for `close` instead.
- Props docs: every prop is documented; inline prop types are exported as named `…Props` types (no renames, no behaviour change).
- `Button` and `ButtonLink` with an icon and words get `ds-btn--lead`: the icon sits 4 px closer to the edge than the words' side (16 | 20).
- `Row`: a `value` of words ("Heute", "verbunden") takes the text face (`data-words`), not the brand's numeric one; figures and elements keep the numeric face.
- The sheet head's close button sits 16 px from the sheet edge (was 8; the title stays at 20).
- Docs and agent rules: dates take `DatePicker` (or `DateField`), not `<Field type="date">`; the Form template does.

## v1.41.0

### Contrast and token fixes from the colour page review

- Nothing to do in the apps, except an amber brand (warning) and a brand with lighter dark grounds (field borders), see the two new keys. Every value below was measured per lab brand and mode.
- `--ds-color-accent-hover` and `--ds-color-primary-hover` darken in dark mode too (8 % towards black; before towards white, where white text on Finance's hover fell to 3.99:1, now 5.6:1).
- `--ds-hue-data-N-text` (light) a step darker, so each holds 4.5:1 on the box and on every lab page tone, Omni's `#f3efe7` included (before 4.29 to 4.49 on the page tones): 1 `#0a6acc`, 2 `#007c35`, 3 `#b34c00`, 4 `#c62e64`, 5 `#7955c7`, 6 `#00777c`, 7 `#866718`, 8 `#606c7d`.
- White text on a data fill sits on the fill a shade darker (new `--ds-fill-text-shade`, 16 % towards black, as `Initials` did already): an `IconChip` with `text` and a data `color`, and the warning swipe action (white on `data-3` was 4.2:1, now 6.2:1). A glyph alone keeps the plain fill (3:1 or more). `--ds-initials-shade` reads the new token.
- The dark neutral ladder is ordered: page < box < fill < separator < box edge < field border. `--ds-night-line` is `#36383f` (was `#31333a`, below the fill), the dark box edge is the brand's separator 3 % lighter (`--ds-raw-line-box-dark`, before 12 % white, below fill and separator).
- `--brand-indicator-dark` defaults to the dark core 30 % towards white: progress, slider and tab marks keep 3:1 on the dark box and on their track (module blue was 2.36:1 on the box, the lab Finance blue 2.67:1 on the track). A brand that sets it keeps its value.
- New brand keys `--brand-warning` (+ `-dark`, default the amber as before) and `--brand-line-input` (+ `-dark`, default the grey as before). The lab's Omni sets a burnt orange warning (`#983803`, dark `#efd551`; its amber accent and the amber warning were the same colour) and a lighter dark field border (`#86837b`, the switch ring 3.44:1 on the box instead of 2.81).
- Docs: `--ds-lead-block` stays 10 (the 28 chip centred in the 48 row, the same as `--ds-lead-air`); the five icon slots 16 / 18 / 20 / 22 / 28 are sizes, not spaces.

## v1.40.0

### Date quick picks that fit the field

- Check date fields that ask about the future.
- `DatePicker`: without `quick`, a field whose `min` is today or later offers Heute, Morgen and Monatsende instead of Heute and Gestern (no past pick for a due date). A date years ahead ("Zinsbindung bis") sets `quick={[]}`. New pick `'tomorrow'` ("Morgen", `FormText.tomorrow`; an app with its own `FormTextProvider` words adds it).

## v1.39.0

### Fit fixes from the design docs review (round 5)

- Nothing to do in the apps.
- `SettingRow` with a segment keeps every option in a narrow pane (the row's end is no longer capped at half the row). Below 360 px a wrapping subtitle gets up to 5 lines (`--ds-row-subtitle-lines-narrow`).
- Field placeholders take the muted ink (`--ds-color-text-muted`) instead of the browser grey, which fell under 3:1 on a dark fill.
- A wrapping subtitle breaks after its dot, so a line never starts with "·".

## v1.38.0

### Contrast and fit fixes from the design docs review

- Nothing to do in the apps, except `lang` on `<html>` if it is missing (hyphenation on narrow phones).
- `--brand-positive` (the mark green of trend arrows and pill grounds) is #409d44 (was #43a047): 3:1 on the page as well, not only on the box. A brand file that sets its own value keeps it.
- `--ds-color-negative-strong` and `--ds-color-positive-strong` (swipe buttons, badges) are a step lighter in dark (new `--ds-hue-red-fill-night`, `--ds-hue-green-fill-night`): the fill now holds 3:1 against the dark box; white on it keeps 4.5:1.
- `Table`: never narrower than its kept columns plus `--ds-col-title-min` for the title; a narrower box scrolls sideways (before, a phone tore the title into single letters). A clickable row is at least a finger high (`--ds-target`, 44 on touch).
- `Row` below 360 px: the title hyphenates (set `lang` on the page) instead of tearing a word, and the subtitle wraps like `subtitleWrap` instead of cutting its parts with an ellipsis. The parts of a wrapping subtitle break before the dot, never inside a word.
- `Segment` inline and small: the options take their words' width (a label lost 2 px to rounding).
- `Amount`: the unit sits 0.25em from the figure (was 0.2em, `--ds-ratio-unit-gap`).

## v1.37.0

- Controls review (2026-12-19): form controls on React Aria Components (behaviour, parsing and accessibility from the library, the look only from the module's tokens), a `Form` helper, and npm packages pinned by the registry. Registry modules `design` and `sheet`. Lab screen `?route=controls`, its tests `examples/design-lab/e2e/controls.spec.ts` (the ten cases of the prototype review), the parser's cases in `frontendregistry/testdata/design_test.mjs`.

**Steps in an app:**

1. Bump the pin, then `go tool frontend-registry sync -target web -modules …` as usual.
2. `pnpm install`: sync now writes the module's npm packages into `package.json` at the registry's versions (`react-aria-components` 1.23.0, `@internationalized/date` 3.12.4, dev `@react-aria/optimize-locales-plugin` 2.1.1). `check` reports a missing or different version ("dependencies X is a, the registry pins b"); fix it with sync, not by hand.
3. Add the locale plugin to `vite.config.ts` (else React Aria ships the strings of 30+ languages): `import optimizeLocales from '@react-aria/optimize-locales-plugin';` and `plugins: [react(), {...optimizeLocales.vite({ locales: ['de-CH', 'de-DE'] }), enforce: 'pre' }]`.
4. Import the React Aria controls from `./foundation/DesignForm.js`, not from `Design.js`: that file (and the calendar in `DesignCalendar.tsx`, loaded with `React.lazy`) comes only with the pages that use them. Keep those pages lazy (`lazyPage`) so React Aria stays out of the first bundle (lab: first load +4 KB gzip; the controls page 114 KB, the calendar 8 KB, on demand).
5. A strict Content Security Policy (`style-src 'self'`): React Aria's press rule comes from `components.css` now (`DesignForm.tsx` marks it as present, so React Aria adds no `<style>`). One `<style>` is left: on iOS a modal popover (the date picker's calendar from 744, iPad) locks the page's scroll with `@layer { * { overscroll-behavior: contain; } }`. Allow exactly that text with its hash, else Safari logs a CSP error and drops the rule (the lock still works; react-aria-components 1.23.0, a React Aria update that changes the text changes the hash): `style-src 'self' 'sha256-gYiS/BvZvRcK27JIXTuwhZ3hs2+VJ1X+2gUlE+farlg='`

**New (`Design.tsx`):**

- `AmountField`: money with `value: number | null`; `onChange` on every keystroke that is an amount (Enter saves what is shown); text that is no amount stays with its error, sets `setCustomValidity` and blocks a `Form`; `signed` (−/+ button; a typed `-`, `−` or `–` sets it; the sign follows the value, also after a reset), `currency`/`currencies`/`onCurrencyChange`, `large`, `decimals` (more is an error, never rounded), `onValidityChange`. "1.234" or "12,345" asks back ("Meinst du 1’234?").
- `Form`: `validate()` returns errors by field `name` (`formErrors(issues)` turns zod issues into that; zod is not a module dependency), `errors` from a server, `onInvalid(count)` for the toast. Errors stand under the fields; a submit with errors focuses the first invalid field on a desktop and scrolls it into view on a touch screen. `Field`, `TextArea`, `Select`, `NumberField` and the new controls read their error from the surrounding `Form` by `name` (their own `error` wins).
- `FieldShell` (exported): the field frame for an app's own control; `FieldMessage` the help or error line alone; `FormTextProvider`/`useFormText` and `FORM_TEXT_DE`: the controls' words. **Deviation from "copy is the app's"**: the controls bring German defaults (error messages, "Kalender öffnen", quick picks), because React Aria's own are de-DE and partly wrong for us; an app in another language wraps its tree in `FormTextProvider`.
- `NumberField grouping={false}`: no thousands mark once left (years, codes: "1985"); `formatNumberInput(…, { grouping })`.
- `AmountField` shows a stored value with more fraction digits than `decimals` as it is and without an error until the person edits it (never rounded).
- `readAmount(text, { locale, decimals })` and `fractionDigits(value)` in `design-core`.
- `usePhonePicker()`: true below 744 or on a coarse pointer up to 500 px high (where a picker is a sheet).

**New (`DesignForm.tsx`):**

- `DatePicker` (segments typed, calendar in the `Sheet` on a phone, a popover from 744, quick picks Heute, Gestern, Monatsanfang and Monatsende only inside `min`/`max`, Alt+↓ opens, the focus returns to the calendar button), `DateField` (no calendar), `DateRangePicker` (`startName`, `endName`; `null` while incomplete or reversed). Values are ISO strings. A date outside `min`/`max` and an end before the start are errors at once, in German. `name` goes on the module's own hidden input; React Aria's autofill input gets none (no duplicate name in the form).
- `ComboField`: phone: a field that opens a `Sheet` with search and a grouped list (a tap picks every time; Escape on an empty search closes); from 744 a combo box. React Aria's own words follow `locale` (default de-CH), not the browser's, so the locale plugin may drop the others.
- `CheckboxField`, `CheckboxGroupField`, `RadioGroupField`: rows of 44 px or more, a 24 px box, label, help and error like a field.
- Every new control carries `data-keyboard-reveal` (keyboard module).

**Changed** (an app that only bumps the pin meets these):

- `parseNumber` is stricter: apostrophe and space groups must be groups of three (`1'2` and `12 EUR 50` are no number), letters between digits, `1e3`, `1..2`, `1,23,4` are no number, and more than 15 significant digits are rejected instead of rounded by the float.
- `NumberField` sets `setCustomValidity` while its text is no number: a plain `<form>` without `noValidate` now stops at it with the browser's bubble (use `Form`).
- The red frame of an invalid field: `.ds-field [aria-invalid]` became `:is(.ds-field,.ds-select-bare):is(input, textarea, select,.ds-field__select)[aria-invalid='true']` and `.ds-input[aria-invalid='true']`; an app rule that relied on any element with `aria-invalid` inside a field getting the red border sets it itself.
- `sheet`: `showSheet(…, { returnFocus })` and `useSheet`/`Sheet` `returnFocus` (an element or a ref): where the focus goes on close. On touch the opener is often `<body>` (a tapped button takes no focus in Safari); pickers pass their button.
- Docs rules: `forms.date` now recommends `DatePicker`/`DateField` (v1.35.0 said `<Field type="date">`), `forms.decimal` names `AmountField` for money.
- ESLint: new rule `design/no-date-field` (warn: `Field type="date"` → `DatePicker`/`DateField`); `no-raw-input` names `CheckboxField`, `RadioGroupField` and `DatePicker`, `no-number-input` names `AmountField`. Docs pages: Amount field, Date picker, Combo field, Checkbox and radio, Form.
- Registry (Go): `Module.Packages`/`DevPackages` (`"packages"`, `"devPackages"` in registry.json); `Registry.Packages(modules…)`. Sync creates a `package.json` with `{"private": true}` when the target has none.
- Not in this release (still open): a file picker, a month picker, a time field and a colour field.

## v1.36.0

### Fit and wrapping fixes in the design module, design-mcp version

- Nothing to do in the apps; check screens that relied on the old behaviour.
- `Segment`: options keep their words at every width (before only under 744 px). An option whose label needs more room takes it and the others share the rest; a long label in a narrow pane on a desktop is no longer cut with an ellipsis.
- `ButtonRow`: buttons keep equal widths while their labels fit; a longer label is no longer clipped, the row wraps instead.
- `Banner`: with an action, the action moves under the text (aligned with the text) once the text would get narrower than `--ds-banner-text-min` (new token, 200 px).
- `MonthHead`: the title no longer breaks inside a word; the figures beside it move under it when both do not fit.
- `Stepper`: the value never wraps.
- `Trend`: no longer stretches to the width of a flex column.
- `EmptyState` and other texts on `--ds-text-measure`: the measure is 36ch (was 30ch), fewer lines with a single word.
- Icons: new `copy`.
- `design-mcp` reports its release tag as the server version (built with `-ldflags "-X main.version=<tag>"`; `dev` when built from source).
- Docs site: layout audit (`pnpm layout-audit` in `site/`), stacked tables and full-width examples on a phone, inline code that wraps only between names, anatomy leader lines behind the example.

## v1.35.0

### Docs: playground, anatomy, brand builder (design docs, MCP)

- Nothing to do in the apps.
- Component pages for the simple controls (Button, Field, Slider, Chips, Banner and others) have a playground: the props as controls, the component live, the JSX to copy.
- Twelve component pages (Button, Field, List, Chips, Segment, Search and others) show the anatomy: numbered parts with their class and the tokens each part reads, with values. The `.md` twins and the MCP `get_page` carry the same as a table.
- Foundations, Brands has a brand builder: pick the core colours, shape and elevation, see a template in a phone frame, check the contrast pairs, copy or download `brand.css`.

## v1.34.0

### Docs: status, changelog, agent menu (design docs, MCP)

- Nothing to do in the apps.
- Every component has a status (`stable`, `beta`, `deprecated`), the release it came in (`since`) and the newest release whose notes name it (`changed`): in the page head, as a badge in the menu, in `components.json` and in the MCP tool `get_component` (Go: `designdocs.Component` gains the fields Status, Replacement, Since and Changed). `NumberField` and `HeadingLevel` are `beta`. New components without an entry in `site/content/component-status.yaml` count as new in the next release.
- New pages `getting-started/changelog` (built from this file) and `getting-started/contributing`; component pages list the last releases that changed them under "Changes".
- The page head's "Copy for agents" has a menu: view or link the Markdown, open the page in Claude or ChatGPT, set up the MCP server. Every page links "Edit this page" and "Report a problem".
- Templates: six whole screens (overview, list, list and detail, form, settings, first start) in the shell, live at phone and desktop width, as `.md` and through the new MCP tool `get_template` (without a name it lists them). The MCP server now has seven tools; the AGENTS.md block names it (`go tool frontend-registry sync` updates the block).
- Examples have a width switch (Fit, Phone, Tablet, Desktop): the example in a frame of that width.
- The Agents page sets up the MCP server per client (one-click for Cursor and VS Code); three agent skills (`design-build-page`, `design-check-ui`, `design-upgrade`) are published at `.well-known/agent-skills/index.json` for `npx skills add <site>`.

## v1.33.0

### Docs review fixes (design, toast, MCP)

- Registry modules `design` and `toast`: after the pin bump `go tool frontend-registry sync`. Nothing else to do; the visible changes are small:
- Prerendered pages hydrate without a mismatch: `ToastRegion` renders its portal after hydration, `useBreakpoint` gives `phone` on the server and while hydrating (then the window's; an app without SSR sees no change).
- `Initials` with a `fill`: the fill is drawn 16 % darker (`--ds-initials-shade`), so the 14 px letters keep 4.5:1 on every data colour (orange was 4.2:1). Without `fill` nothing changes.
- A masked `Amount` (`data-masked`) shows its dots in `--ds-color-text-muted` instead of `-subtle`. `--ds-color-text-subtle` is for icons, chevrons and decorations only (3:1), never words.
- New `HeadingLevel level={2|3|4}`: `Hero` and `LargeTitle` inside render `<h2>`… instead of `<h1>` (a page shown inside another page); the look stays. CSS that targets `.ds-largetitle h1` should use `.ds-largetitle >:is(h1, h2, h3, h4)`.
- `Search` names its `role="search"` landmark with the placeholder; a `Table` wider than its box is a Tab stop (tabindex 0) so a keyboard can scroll it.
- MCP (`cmd/design-mcp`, package `designdocs`): one synonym table for everyday words in English and German (`site/content/synonyms.yaml`: checkbox, Dropdown, modal, Fehlermeldung, spinner, Abstand, Fehler, Formulare, Zahlen, writing …) used by `search_components`, `get_tokens`, `get_guideline` and the docs search; several words score as a sum (any word may miss). `check_snippet` also reports a missing required prop (`IconButton` without `label`), an empty `label`/`aria-label`, two fields side by side in an own flex or grid box instead of `FieldRow`, and an unknown capitalised tag. Go: `designdocs.Contrast` gains `Text` and `On` (an "on" token against its own fill).
- Docs: amounts and numbers take `NumberField` (rule `forms.decimal`), dates `<Field type="date">` (new rule `forms.date`); `components-index.json` and `synonyms.json` beside `components.json`.

## v1.32.0

- Three changes released together as v1.32.0: German search terms for the docs, controls review package A, and the new `keyboard` module.

### German search terms

- German search terms for the design docs; nothing to do in the apps.
- Every component has German search terms (`site/content/component-keywords.yaml`: Betrag, Datum wählen, Zeitraum, Schalter, Hinweis …). The docs site search, `components.json` (`keywords`), the Markdown twins and the MCP server use them: `search_components` finds "betrag eingeben" (NumberField) or "datum wählen" (Field), and when no component matches every word of a query it returns those matching some. Go: `designdocs.Component.Keywords`.

### Controls review package A

- Controls review (2026-12-19): the fixes that do not wait for a library choice. Registry modules `design` and `toast`: after the pin bump `go tool frontend-registry sync`. No Go change, no npm package. Lab test `examples/design-lab/e2e/v131.spec.ts`; the parser's cases in `frontendregistry/testdata/design_test.mjs`.

**Breaking against v1.30.x** (an app that only bumps the pin meets these):

- Toasts (`toast` module, `ToastRegion`, the design module's `Toasts`): a toast's element no longer carries `role="status"`/`"alert"` and `aria-atomic`; it has `data-role` instead. The region holds two live regions that stay mounted (`.toast-live`, `role="status"` and `role="alert"`, visually hidden by toast.css) and the new toast's words are written into them: a live region inserted with its text was often not read by VoiceOver in Safari, and the region rendered anew on a modal's open or close read its toasts twice. The region's element is made once and moved between the page and the topmost modal (`toastRegion(…, { followModals: true })`). A test that finds a toast by `.toast-region [role=status]` uses `[data-toast-id]` (or the text); an app CSS rule on `.toast-region > [role=…]` uses `[data-role=…]`; `.toast-region > *` now also matches the two live regions (hidden; they are `position: absolute`, no flex item).
- `Field type="number"` renders `type="text"` with `inputmode="decimal"` (the app's `inputMode` wins). The app's `onChange`/`onBlur`/`onInput` get `e.target.value` as the plain number text ("1234.5" for "1'234.50", "1234,50" or "1.234,50"; "" when the text is no number), as a native number input gives it; the field keeps the typed text. `min`, `max` and `step` are no longer on the element (no browser check, no spinner, no wheel). Better: `NumberField` (below).
- `SelectField`: a placeholder shows in the muted text colour. The button is named by `aria-labelledby` (label and shown value).
- The `Stepper`'s and the slider stepper's −/+ at min/max are `aria-disabled` (still dimmed) and keep the focus; `disabled` only when the whole control is.
- `Button busy` is `aria-disabled` and ignores clicks (a form's submit too) until busy ends; it is not dimmed.
- On a phone (below 744) a full-width `Segment`'s options are equally wide where their words fit (iOS); a longer one keeps its words and the others share the rest (its label no longer shrinks to an ellipsis; a segment too narrow for its words is still a `ds-segment-cut` finding). Screenshots of segments change.
- `StatBand`: in a band below `--ds-cq-stats` (two figures a row) a figure's `action` stands under the figure on its text edge (it covered the label "Fehler" at 390).
- The field's unit (`unit`) is no longer `aria-hidden`: it has an id in the input's `aria-describedby` (also the app's own `aria-describedby` is kept, added to the module's).

**New:**

- `NumberField` (Design.tsx): `value: number | null`, `onChange(number | null)`, `decimals` (shown at least, never rounded: 12500.5 with `decimals={2}` is "12’500.50"), `locale` (default de-CH), `integer`, `invalidText`, `unit`, `action`, the field frame. Text that is no number keeps the value at the last good one and shows `invalidText` with `aria-invalid`.
- `parseNumber(text, locale?)`, `formatNumberInput(value, { locale, decimals })` and `numberMarks(locale)` in design-core.ts, for an app's own number reading: "1’234.50", "1'234.50", "1234,50", "1.234,50", "1,234.50", "−84.60", "12.–", "CHF 120", "15 %"; `undefined` for an empty text or one that is no number (never a mark dropped: "1.23.4" is no number). A single mark is the decimal mark except the locale's own group mark before exactly three digits (de-DE "1.234" = 1234; de-CH "1.234" = 1.234).
- `SelectField options` (the list sheet's options): `value` is then the key and its label shows; `id`, `disabled`.
- `ChoiceCards`: a line icon given as `art` (`art={<Icon name="timer" />}`) is drawn as `icon` (it filled the 75 pt square).
- `Table onRow`: rows are Tab stops (focus ring), Enter or Space opens.
- `InfoTip`: the button is the popover's invoker (`popoverTarget`): a second tap closes it (it opened again).
- `Lightbox` keeps `onClose` in a ref: an inline handler no longer closes, refocuses and reopens it on every render of the parent.
- `Inspector`: closing it with the focus inside gives the focus back to what had it before.
- Toasts: a finger on a toast (touch, pen) holds the timers like a mouse over it, until the next press outside the toasts: an Undo stays reachable on a phone.
- App side (no module change needed, only when you use them): forms whose options are `Row check` (struck through when checked, it is a task) use `Row select` or `toggle`; an app with `<input type="number">` of its own moves to `NumberField` or reads with `parseNumber`.

### Keyboard module

- New registry module `keyboard` (soft keyboard, no React), required by `pwa-shell` and `sheet`: `go tool frontend-registry sync` adds `src/foundation/keyboard.ts`; `check` reports it missing until then. Found on an iPhone (iOS 26): a tapped field often stayed under the keyboard and its accessory bar. Cause: iOS shrinks only the visual viewport; the shell followed it, but nothing scrolled the field inside `<main>` or a sheet's body, and sheets stayed on the layout bottom, behind the keyboard. Lab tests: `examples/design-lab/e2e/keyboard.spec.ts` (visualViewport stood in, WebKit and Chromium at 390 px), `frontendregistry/testdata/keyboard_test.mjs`.
  - The focused field, with its label, help and error (`data-keyboard-reveal`, set by the design module's fields; else a wrapping `<label>`), is scrolled into the visible part of every scroller around it when the keyboard opens, when the focus moves on and when the visible height changes (again after the keyboard's animation). A field already in view stays; a moved one goes to the upper middle, 24 px clear of the edges. `scroll-padding` of a scroller is respected (sticky heads).
  - Sheets sit on the keyboard: `dialog[data-sheet]` and `dialog.ds-sheet` read `--keyboard-inset` (bottom) and `--keyboard-viewport-height` (max-height, the body scrolls); the centred dialog from 744 px also `--keyboard-viewport-top`. Set on `<html>` only while the keyboard is up.
  - `pwa-shell`'s `viewport.ts` re-exports `takesTyping`, `keyboardIsOpen`, `documentNeedsReset` and `KEYBOARD_MIN_HEIGHT` from `keyboard.ts`; imports keep working. An app's own position: fixed bottom bar can use `bottom: var(--keyboard-inset, 0px)` the same way.
  - A page without the shell and without a sheet calls `watchKeyboard()` once (it returns the stop function); the document is then scrolled like any other scroller and kept when the keyboard closes.

## v1.31.0

- Documentation and agent tools for the registry module `design`. No Go API change; no component, token or look change.
- Docs site: https://platform-upstream.github.io/app-foundation/ (every component with live examples, props, rules, do and don't; foundations, patterns, writing, accessibility). Every page is also Markdown (`<page>.md`), with `llms.txt`, `llms-full.txt`, `components.json`, `tokens.json` (W3C design tokens, modes in `modes/`), `icons.json` and `rules.json`.
- New module files of `design` (after the pin bump `go tool frontend-registry sync`):
  - `AGENTS.md`: a managed block `design` between `<!-- frontend-registry:begin design -->` and `<!-- frontend-registry:end design -->`, appended to the app's `AGENTS.md` at the registry target (for an app with `-target web`: `web/AGENTS.md`). The rest of the file stays the app's; `check` compares only the block. Agents that start at the repository root need a pointer: one line in the root `AGENTS.md` (or `CLAUDE.md`: `@web/AGENTS.md`). The image build that runs `frontend-registry check` needs `AGENTS.md` in its context (a `.dockerignore` with `*.md` or a `COPY` list without it fails the check with "missing").
  - `scripts/eslint-design.mjs` and `scripts/stylelint-design.mjs`: lint rules (raw controls, `type="number"`, unknown icon names, a second primary action, `alert()`, raw look values, undefined tokens, `position: fixed`). Optional: the setup is in each file's head (`pnpm add -D eslint @typescript-eslint/parser stylelint`); an app's own icons from `registerIcons` go into `design/icon-name`'s `extra` option. Stylelint needs Node 22.22+.
- MCP server for coding agents: `go run github.com/platform-upstream/app-foundation/cmd/design-mcp@v1.31.0` (stdio; tools `search_components`, `get_component`, `get_tokens`, `find_icon`, `get_guideline`, `check_snippet`).
- `frontend-registry`: a registry file may carry `"block"`, a managed block inside a file the app shares (docs/frontend-registry.md).

## v1.30.1

- `Trend` pill: corners like a small panel (`--ds-trend-radius`, the box radius, 10 px by default) instead of the circle's 50 %, which drew an ellipse on the wide pill. A rounder shape preset ends in a stadium, never an oval. Screenshots with a pill change. After the pin bump `go tool frontend-registry sync`; nothing to delete in the apps.

## v1.30.0

- `Trend` pill (Finanzguru's pill as the model): more air and a calmer figure. 8 px before the arrow (was 4), 6 px to the figure (was 4), 10 px after it (was 8), the figure at medium weight (was semibold), 26 px tall (was 24). New tokens `--ds-trend-pad-start`, `--ds-trend-pad-end`, `--ds-trend-gap`, `--ds-trend-weight`. A pill is about 8 px wider: in a tight row a long title may wrap one line earlier. Screenshots with a pill change. After the pin bump `go tool frontend-registry sync`; nothing to delete in the apps. Lab test `examples/design-lab/e2e/v130.spec.ts`.

## v1.29.0

- Five fixes from the v1.28.0 round, all in the registry module `design`: after the pin bump `go tool frontend-registry sync`. No Go change. Each fix has a lab test (`examples/design-lab/e2e/v129.spec.ts` in `frontendregistry/testdata/design_audit_test.mjs`); the contrast, StatBand, chip, title and audit tests failed before the fix. F178 and F179 have a case in the kit (section "Neu in v1.29").

**Breaking against v1.28.x** (an app that only bumps the pin meets these):

- Dark red: `--ds-hue-red-night`, the default of `--brand-negative-dark`, is Apple's accessible night red `#ff6961` (was systemRed `#ff453a`). Red text and a red `Trend` pill now hold 4.5:1 on the raised layer (toast, popover, menu) and on a fill on the page in dark too (measured in Chromium by the lab test): a red pill on `--ds-color-bg-raised` was 4.30:1 (text 4.50), on a fill 4.16:1 (text 4.36); now 4.79:1 at the lowest of every lab brand. A fill inside a box (a control in a group) stays darker: red text there is about 4.4:1 (no module part puts red text on it; register). Dark screenshots with red change slightly. The light image is unchanged (red, green, raised and fill keep their values; a test checks).
- `IconChip text` (also `LogoTile fallback={{ text }}`): the letters are generated content (`data-text` on `.ds-ichip`, drawn by `::before`), as `Avatar`'s initials, no longer a text node. A link or button named by `aria-label` around the chip ("Color öffnen" around "C Color") no longer fails axe `label-content-name-mismatch`. A test that reads the chip's text (`toHaveText('Fi')`) reads `data-text` instead (`toHaveAttribute('data-text', 'Fi')`). An app's own `::before` on `.ds-ichip` would replace the letter.
- `StatBand`: a figure with `aside` or `action` keeps its `delta` and `context` under the chart over the figure's full width (the chart's and the action's columns included; they stood in the first column beside an empty room and a context was cut after two lines at 46-83 px). Value and label stay beside the chart. Screenshots of such figures change: the context is wider and wraps less.

**Fixed without an API change:**

- `design-audit` `ds-glued-text`: a text scrolled out of a scroller above or below its edge (overflow other than visible on that axis) is no longer compared with the text beside it. A sheet's last row under the body's end no longer "touches" the foot's button (ferien "Ausgabe erfassen" at 375×667 with the deepest step: "two texts touch with 1.6px"). Findings that came only from this are gone; text cut at the side was already left out.
- `LargeTitle`: while the app loads (before the person's first pointer, key or history input) a head is fitted in its layout effect, before the first paint. A page that mounted in a commit after the frame's animation callbacks was painted with its title beside the logo and moved ~43 px a frame later (cls 0.05-0.08 on a 375 phone under CPU throttling, finance `/income`, `/wealth`, `/report`). After the first input every fit stays in the frame's animation callbacks: a navigation reads no layout of the head in its task. Lab: six cold loads of a stacked title at 320 under 4x throttling, cls 0 (was 0.064); a route switch 0.006.

**New:**

- `--brand-positive-dark` (default `--ds-hue-green-night`, `#4cc76b`): the green of text, marks and the green pill in dark, as `--brand-negative-dark` is the red's. A brand whose dark grounds are lighter than the module's sets lighter tones for both (the lab's Omni on `#3a3a37`: `#ff9088` and `#60d27e`; its old red `#ff7a70` was 4.17:1 as a pill on its raised layer, the module's green 4.34:1). In `BRAND_KEYS` for `/brand.json`.
- Kit contrast table: "negative on raised" and "positive on raised" (dark: the lightest ground).
- Lab test (F173 extended): every trend pill tone and red and green text on page, surface, nested, raised and fill, light and dark, every lab brand, at least 4.5:1. Pills on a fill only in dark: a fill is a control's ground (switch, segment, search, secondary button), no pill stands there, and in light they are 4.04-4.41:1 there; changing that would change the light image.

## v1.28.0

- The fixes and two owner decisions from the v1.27.0 round. Registry files change in `design`: after the pin bump `go tool frontend-registry sync`. Go: `appicon`, `profile`, `server`. Each frontend fix has a lab test (`examples/design-lab/e2e/v128.spec.ts`) that failed before it; the Go parts have tests in their packages, the audit rules in `frontendregistry/testdata/design_audit_test.mjs`.

**Breaking against v1.27.x** (an app that only bumps the pin meets these):

- `Row swipe` / `swipeRelease` / `swipeArmed`: a full swipe commits past **half** the row as in Mail (`SWIPE_COMMIT` 0.5, was 0.6), and never before the side's actions are fully out and a finger's slip of 24 px beyond (`swipeCommitLine(actionsWidth, rowWidth)`, `SWIPE_OVERSHOOT`: three actions wider than half a narrow phone row open first). A test that swipes to 50-60 % to open a row now runs the first action: swipe to the actions' width instead. `commit` still takes another share.
- `appicon.Serve`: an app without an icon (or an unknown key) gets **204 No Content** without a body instead of 404 `{"error":"no icon"}`. The `<img>` fails the same way (`LogoTile` shows its `fallback`), but the browser logs nothing; a 404 was one console error per tile. A test that expects 404 asks for 204.
- `profile.Handler`: any request of an Access service token other than GET is refused with 403, also when `identity.Middleware` resolved the token to a person (`identity.Options.ServiceTokens`; that mapping then decides who it is), and so is a token that acts for someone else (`X-Act-For`). Settings are the person's own; an agent only reads them.
- `--ds-trend-negative-bg`: a red `Trend` pill has a 6 % ground in light mode too (was 10 %; dark kept 6 %): the red holds 4.5:1 on the page and nested tones (on #f2f3f6 it was 4.47:1, in omni's palette 4.32:1). Screenshots of red pills change slightly.
- `design-audit` `ds-shadow-clip`: a scroller locked with `overflow: hidden` (a sheet's scroll lock on the page's main, `data-scroll-locked`) counts as a scroller (it clips at the end of what it scrolls, not at the window); the nearest scroller is the last ancestor asked; a modal `<dialog>` or an open popover ends the search (a sheet rendered inside a settings group was judged by the group). Findings that only came from these three cases are gone; real ones stay.

**Fixed without an API change:**

- `TopBar` / `PageTopBar`: the title's room (`--ds-topbar-need`, `data-title-fill`) is measured in the coming frame's animation callbacks, also the first time; a route that renders its own top bar no longer lays out the new page a second time in the middle of the commit.
- `Row swipe`: the row keeps its ground while it springs back (`data-settling`), so the actions no longer show through its title and meta line; once the row is back they hide at once (they stayed visible through the transparent row for one more `--ds-duration-spatial`).
- Deep shadows in the module's own scrollers and clips: new token `--ds-box-reach-side` (0 / 4 / 8 / 18 / 24 by elevation step, the room a box's shadow needs at its sides). At `flat` (the default) nothing changes. From `raised` on: `.ds-sheet__body` keeps `max(16, reach-side)` at its sides and `max(32, --ds-box-reach)` at its end; `.ds-disclosure__clip` has room for the shadow of a box inside (padding given back by a negative margin: nothing moves; only its content takes taps, the room over what follows does not); the panes of `SplitView panes` (from 1024) have `--ds-box-reach-side` at their outer side (given back by a negative margin: the content stays on the page's edge), at least that much at the hairline and `--ds-box-reach` at their end. With `floating`/`rounder` the lab shows no `ds-shadow-clip` in open sheets over a locked page, open disclosures with a box inside and both panes at 375 to 2560.

**New:**

- `server.Long(h, d)`: one route gets `d` to read its request and write its answer (`http.ResponseController` moves both deadlines when the handler starts); every other route keeps `server.New`'s 20 s. For a large upload, an export, an image computed on request.
- `profile.Handler.ServiceTokens`: an accepted Access service token's client ID → the id of the person it reads as (like `identity.Options.ServiceTokens`). GET `/api/me`, `/photo`, `/apps`, `/settings` answer for that person (with `Lookup` the directory person by that id, photo included; one named after the id only while directory cannot answer, a person directory does not know gets 401); anything but GET 403, unlisted tokens 401. The id is the one the handler keys the person by: the directory id with `Lookup` (or identity), the e-mail with `FromAccess` alone.
- `design-core`: `SWIPE_COMMIT`, `SWIPE_OVERSHOOT`, `swipeCommitLine`; token `--ds-box-reach-side`.
- `ds-glued-text` (on main since v1.23.0): its test now also covers read-out-only text (`.ds-sr`) as the element after the seam and inside the element before it (a sidebar count's label, "2 offen|Besorgungen").

## v1.27.0

- Radii and shadow as a person's choice and app icons for app lists. Registry files change in `design` and `profile` (`public/profile-theme.js` too): after the pin bump `go tool frontend-registry sync`; an app whose Dockerfile copies registry files into a check stage copies `public/profile-theme.js` there as before. New Go package `appicon`. Both are on the kit page (section "Neu in v1.27: Rundung und Schatten wählbar, App-Icons") and have lab tests (`examples/design-lab/e2e/v127-look.spec.ts`).

**Breaking against v1.26.x** (an app that only bumps the pin meets these):

- `/settings` (`ProfileSettings`): light and dark moved from "Allgemein" into a new group "Darstellung" (`profile.appearance`), together with "Rundung" and "Schatten". The row is now called "Erscheinungsbild" / "Mode" (`profile.theme`); a test that finds the segment by the name "Darstellung" asks for "Erscheinungsbild". "Allgemein" shows only the language and the app's `general` rows (none: no group). An app whose look is not the person's to change (kids' games) passes `look={false}`; light and dark stay with `themes`.
- `--brand-shape` / `data-ds-shape` has five steps: `sharp` (Eckig, boxes 6), `medium` (Knapp, 10, the default, unchanged), `soft` (Weich, **18 instead of 14**; controls, fields, segment and leads 12, tags 8, hover 12), `round` (Rund, 24) and `rounder` (Sehr rund, 28). The hover surface is exactly concentric everywhere (box minus 6): `sharp` hover 0 (was 2), max radius 6 (was 8). omni (`soft`) gets rounder boxes; to keep 14 there is no step.
- `--brand-elevation` / `data-ds-elevation`: `flat` (Aus, default, unchanged), `raised` (Leise: a 0.5 px hairline at 6 % and a soft drop, **was** a 1-2 px shadow), `medium` (Mittel), `deep` (Tief), `floating` (Schwebend, no line, a cool grey). A step now draws **in a grouped list too** (`data-ds-list="grouped"` used to drop the whole ring, shadow included). finance sets `data-ds-elevation="raised"` with `grouped`: its boxes had no shadow so far and get Leise now. To keep today's look (owner 2026-12-08: the standard stays today's picture) remove `data-ds-elevation="raised"` from `index.html` and `--brand-elevation: raised` from `brand.css`.
- The box ring is `--ds-group-ring: var(--ds-box-line), var(--ds-box-shadow)`; a grouped list empties `--ds-box-line-std` instead of setting the ring to `none`. App CSS that sets `--ds-group-ring` itself still wins (and then ignores the person's shadow: check, register F164 column "Übergänge"). In dark mode every step is the box line of today (no shadow).
- `.ds-content` and the list column of `SplitView panes` end at least `--ds-box-reach` below the last box (0 at `flat`: unchanged; up to 52 at `floating`) so the shadow is not cut.
- `LogoTile` stands in the skeleton tone (`.ds-ichip--loading`) until its picture has loaded; with `fallback` it shows that chip when the picture fails.
- `design-audit`: new rule `ds-shadow-clip` (a box's shadow cut by an ancestor that clips or scrolls, at 2 % opacity; the window's edge does not count). A box in the app's own scroller or `overflow: hidden` wrapper with too little room under or beside it trips it once a person picks a deeper step: give the wrapper padding of `var(--ds-box-reach)` (bottom) or let it overflow.
- New in `design`: `LookPicker` (a settings entry with steps as pictures; radio group with arrow keys), `LookSwatch`, `LogoTile fallback`, tokens `--ds-radius-*` per step, `--ds-shadow-quiet|medium|deep|floating`, `--ds-box-line`, `--ds-box-reach`; in `design-core` `LOOK_STEPS`, `LOOK_STORAGE`, `LOOK_ATTR`, `applyLook`, `lookDefault`. New in `profile`: `useLook`, `LookSettings` (the two pickers for an app with its own settings page), `ProfileSettings look`. `profile-theme.js` sets `data-ds-shape-choice` / `data-ds-elevation-choice` from localStorage `profile.shape` / `profile.elevation` before the first paint; these win over the brand preset. Nothing for the CSP: attributes, no inline style.
- What an app does: bump, sync, run its audit with a deeper step once (`localStorage` in an `addInitScript`: `profile.elevation = 'floating'`, `profile.shape = 'rounder'`) and fix own radii (`border-radius` with numbers in app CSS instead of `--ds-radius-*`) and own rings. omni: decide `soft` (18) or `medium`; finance: drop `raised` (above).

### App icons in app lists: directory and console

- `appicon.New(Options{Resolve, Dir})` fetches an app's icon inside the cluster, checks it, caches it (memory + `Dir`, a day, then refreshed in the background with the app's ETag) and `Serve(w, r, key)` answers `GET /api/v1/apps/{key}/icon` (ETag, 304, 404 without an icon). Only what `Resolve` returns is fetched; the dialer refuses loopback, link-local (metadata) and multicast; a redirect stays on its host. No CSP change: the browser loads `/api/...` of its own origin. In the frontend `LogoTile src={'/api/v1/apps/' + key + '/icon'} fill fallback={…}` (the list's glyph as fallback: same size, shown on 404).

**directory** (Start, Apps, Matrix):

1. `internal/kube/kube.go`: read each Ingress rule's backend (`spec.rules[].http.paths[].backend.service.name` and `.port.number`) into `exposure.Ingress` (`Service string`: `http://<name>.<namespace>.svc.cluster.local:<port>`, the path `/` or the first path; a named port: read the Service, or skip the icon).
2. Server: one `appicon.Icons` (Dir under the app's data volume, `Resolve` = key → that Service URL, the key the app id the API already hands out), route `GET /api/v1/apps/{key}/icon` behind the same identity middleware as the rest of `/api/`. A NetworkPolicy that limits directory's egress allows the app namespaces' Services (port of the web container).
3. Web: `components/ui.tsx` `AppIcon` renders `LogoTile` with the icon route and, as `fallback`, today's glyph from `lib/glyphs.ts` (`appLook`: glyph and colour, else the letter). The `<labelDomain>/icon` annotation stays only as that fallback glyph ("pot #6B8F5E"). Delete: the `GLYPHS` word list entries for apps that now show their icon only after checking each in the screenshot (keep the list as fallback).
4. Tests: a fake `Resolve` with `httptest` in the handler test; the web test checks the tile size equals the glyph size (no shift while loading).

**console** (Services, favourites on the overview; Applications/Jobs where an app is known):

1. `gateway/services.go`: read the backend Service of each annotated Ingress next to the annotations (same as directory, `ingressList` gets `http.paths[].backend.service`) and give `ServiceEntry` a `key` (the Ingress namespace/name, or the release) for the icon route; the hand-kept host entries (SERVICES_HOST) get none.
2. Gateway: `appicon.Icons` with `Resolve` from that list (refreshed with the directory list), route `GET /api/v1/services/{key}/icon` (or `/api/v1/apps/{key}/icon`).
3. Frontend `features/links/ServiceIcon.tsx`: `LogoTile` with the route when the entry has a key, `fallback` = today's Lucide choice (`BY_ICON` for the annotation, `BY_NAME`, `Globe2`) as an `IconChip` glyph of the same size; `BY_NAME` stays as the fallback table. The annotation `console.<labelDomain>/icon` keeps meaning the fallback glyph only (directory reads the same annotation as glyph + colour: one meaning, "a glyph name and an optional colour").

### Fixes from the v1.26.0 round (fundament register F157-F163)

- What the apps found after pinning v1.26.0. Registry files change in `design` and `pwa-shell`: after the pin bump `go tool frontend-registry sync`. Each fix has a lab test (`examples/design-lab/e2e/v127-fix.spec.ts`) that failed before it.

**Breaking against v1.26.x** (an app that only bumps the pin meets these):

- `StatBand`: the columns follow the band's own width (a container query on `.ds-stats`, `--ds-cq-stats` 552 = four figures at `--ds-stat-basis` and their gaps), no longer the window's (`width < 744px`). A band in a sheet or a side column on a desktop goes two a row like on a phone (four figures in a 450 sheet were three and one); a band wider than 552 in a window under 744 (a phone in landscape) puts its figures side by side. `.ds-stats` (not `inline`) is now an inline-size container: it takes its width from its parent, so a band inside a box that sizes to its content (an `inline-flex`, a float, an `auto` grid column) needs a width there.
- `StatBand loading`: the value's `.ds-stat__num` is there while loading too (the placeholder inside it) and one line of the value's type high, so its box does not move when the number comes (it was 17 px high and 5 px lower: a `cls` source in every band). App CSS that selects `.ds-stat__value >.ds-skel--stat` adds the level (`.ds-stat__num >.ds-skel--stat`).
- `Inspector window` below 900: details stand in the stop's height (half the room above the tab bar, `large` 82 %), not the content's, from the first frame; the page's bottom room (`--ds-inspector-block`) is written in the commit that shows the panel (one read of its height), not a frame later by the observer. A detail that fills in after the first paint (photos, an index, a trace) moves neither the panel nor the stage. Short details leave room under them; `fit` keeps a panel as high as its content (only for details complete at the first paint). At rest (`rest`) the panel stays as high as its content.
- `Inspector window` from 900: at most half the window (`--ds-inspector-max-window`, 50dvh) instead of up to the top bar; a long detail scrolls inside and no longer covers the stage's bar, chips and switches.
- `useSwipe` / `Row swipe`: the mouse swipes too (main button, a drag on a desktop or a trackpad click-drag); the click that ends a mouse swipe does not open the row, the text under it is not selected and its link not dragged.
- `Row swipe` as in Mail: a tap on an action runs it and closes the row at once (it stayed open until the next tap); the row follows the finger past its actions (no resistance) up to its width, the actions widen with it, and past the commit line (60 % of the row) the first action takes the whole width, its label at the row's edge (`data-armed`), and runs on release; the row springs back with the finger's speed (160 to 300 ms, `--ds-swipe-ms`; reduced motion: at once). While it springs back the row keeps the actions it showed (`data-settling`): an app that swaps an action on its run (read to unread, the other side and colour) shows the new one only once the row is closed. The widths are read once when the drag is decided, not on every move (a forced layout per move before). `useSwipe` returns `true` while the row settles (it returned nothing); `swipeOffset` follows the finger when given `rowWidth`. Screenshots of an open or swiping row change.

**Fixed without an API change:**

- `LargeTitle`, `TopBar` and `useLargeTitle`: no read of `document.fonts.ready` (in Chromium the getter lays out the whole new page in the commit: the head waits for the `loadingdone` event instead), and `useLargeTitle` takes its first look in the coming frame's animation callbacks instead of in the effect. A tap that opens a page with a large title lays out the page once (read: "back to Today" two full recalculations and a long task before).
- `Row checkButton` with `swipe`: the check slides with the row (it stayed and covered the start actions).
- `Inspector stops`: the grab button shows a pressed state (`--ds-color-bg-pressed`).
- `SplitView panes`: the list pane keeps its scroll position per history entry like the shell's main and restores it when the page comes back (Back), also while its rows still load (every frame for up to 1 s).

**New:**

- `Row liProps`: a class, a style and `data-*` on the entry's own `<li>` (keyboard navigation, a focus return or an animation finds the entry without `closest('li')`). Type `RowLiProps`.
- `Inspector fit` (see above).
- `useScrollMemory(ref, enabled, name)` (`pwa-shell`): another scroller of a page under its own name; a named scroller restores its entry's position when it mounts. All scrollers share one store (each hook wrote its own copy before, the last writer dropped the others' positions).
- Token `--ds-cq-stats` (552), `--ds-swipe-settle` (300); `swipeArmed`, `swipeSettleMs` in `design-core`.

## v1.26.0

- The building blocks the apps asked for in the v1.25.0 round. Registry files change in `design`, `pwa-shell` and `phone-audit`: after the pin bump `go tool frontend-registry sync`. Every new block is on the kit page (section "Neu in v1.26", at the top) and has a lab test (`examples/design-lab/e2e/v126.spec.ts`).

**Breaking against v1.25.x** (an app that only bumps the pin meets these):

- `StatBand`: the columns come from the count, no longer from the values. On a phone figures go two a row; up to three plain ones (no `aside`, no `action`) share one row (a band of five on a 375 phone wrapped by its contents before); from 744 each figure takes at least `--ds-stat-basis` (120) and grows. A value wider than its column makes all values of the band smaller together (down to 14 px of 22; a hero 18 of 34), never over the edge; below that it wraps. A context takes at most two lines (`--ds-stat-context-lines`) and holds both from the start (a loading band no longer grows when its contexts arrive; a band whose contexts are all short is one line taller than before). Loading, an `aside` keeps its column. The value sits in a new `.ds-stat__num` inside `.ds-stat__value`; app CSS that selects `.ds-stat__value > …` adds the level. The hairline before a figure that starts a row now lies in the gap (clipped) as intended, not at the figure's edge. Screenshots of stat bands on a phone change.
- `IconChip logo`: the corner is 22.5 % of the edge (`--ds-ichip-logo-radius`), not `min(22 %, lead radius)`; the hairline ring is gone. A logo on white (`logoFill` off) gets a ring of 1.25 px in a cool blue-grey at 20 % (`--ds-border-logo`, `--ds-color-line-logo`); a filling logo gets none unless `light` is set. New `LogoTile src fill size label onError` judges a filling picture's rim itself (light: the ring) and `lightRim(img)` is exported.
- `Inspector window`: on a phone the panel lies above the tab bar and the footer (it no longer covers them) and the page's scroller ends above it (`.app-shell-main` gets a bottom margin of the panel's height, `--ds-inspector-block` on `<html>`), so a stage that fills the page shrinks with it. From 900 it sits at the bottom right, as high as its content, no longer at the top under the top bar. Head and body have the page margin inside (20, was 16), as `ds-page-margin` asks. `<html data-ds-inspector>` is set in a layout effect (before the paint).
- `SettingRow`: `hint` wraps (`subtitleWrap`) instead of an ellipsis, as in the profile menu.
- `LargeTitle` fits its title in the frame's animation callbacks instead of the layout effect (still before the first paint, the frame's own layout); a head without logo and buttons reads no layout. `AppShell` writes `--shell-nav-height`/`--shell-footer-height` in a layout effect: a slot that leaves writes 0 at once, one that comes back its last height (the observer corrects). The tab bar no longer reads its style on every inline style write on `<html>`. A switch that shows the tab bar and drops a footer restyles the document once (was three times).
- A red `Trend` pill has a fainter ground in dark (`--ds-trend-negative-bg`, 6 % instead of 10 %): the night red on the old ground was 4.45:1 (axe color-contrast on a group in dark).
- `design-audit` `ds-overlap` skips the body of a closed `<details>` (and any text `checkVisibility()` calls hidden). `phone-audit` `text-overflow` skips a control that carries `content-visibility: auto` itself while its content is not drawn yet.

**New in `design`:**

- `Trend good="down"` (costs, debt, prices: a rise is red, the arrow keeps the direction), `text` (the change as the app writes it, an amount with its currency, instead of the percentage; `value` still gives the direction), `context` (a muted line beside the pill, "ggü. 2025", wraps under it).
- `Inspector rest` (`{ title?, label?, children }`: the panel stays while nothing is chosen and shows it; `open` swaps in the details, closing goes back to it without a fade) and `stops` (`{ grow, shrink }`: below 900 a medium and a large height, the grab line a 44 button that switches them, `data-stop="large"`).
- `LogoTile`, `IconChip light`.

## v1.25.0

- The building blocks the apps asked for in the v1.24.0 round (fundament register, wave "next"), and the docked sheet on a phone. Registry files change in `design`, `toast` and `phone-audit`: after the pin bump `go tool frontend-registry sync`. Every new block is on the kit page (section "Neu in v1.25", at the top) and has a lab test (`examples/design-lab/e2e/v125.spec.ts`).

**Breaking against v1.24.x** (an app that only bumps the pin meets these):

- Sheets on a phone are docked: bottom edge and sides of the screen, only the top corners round, the tab bar under the scrim; the home indicator's room is inside the sheet (the foot, or the end of the body without a foot). From 744 nothing changes (a centred dialog). Screenshots of open sheets on a phone change. An app that wants the floating card back sets `--ds-sheet-inset`, `--ds-sheet-gap` and `--ds-sheet-radius-bottom` in its brand file (with tokens); none of the apps does today.
- `design-check` reports `undefined token`: a `var(--ds-*)` without a fallback that no scanned file defines (`var(--ds-size-160)`: the scale has no 160, the browser drops the whole declaration). Fix the token (the nearest size of the scale) or mark a real exception (`design-allow:`). Known: chat `app.css` `--ds-size-160`, `-300`, `-400`, `-560`.
- `Group long` draws its first 24 rows at once; `content-visibility` starts at the 25th.
- `Row middle` takes up to two lines (`--ds-row-middle-lines`) instead of one with an ellipsis.
- `AddField`: a rejected `onAdd` no longer surfaces as an unhandled rejection; report the failure in the app (a toast) inside `onAdd` before throwing.
- `LargeTitle` fits its title before the first paint; a hidden head (width 0, under Suspense) keeps its fit. A count in the title no longer makes the title line taller: pages whose count arrives with the data do not move any more.
- `phone-audit` `covered-target`: on a page that scrolled itself on load (a calendar at the current month) the check also sweeps from the top, and a control covered only at the start position is unknown, not a finding.

**New in `design`:**

- `Row metaLine={true}`: name and amount on the first line, the subtitle (the category) under both to the row's end on a phone; with `middle` (the purpose) from 744 the middle and the amount centred beside name and category. A Finanzguru-calm booking row is `Row lead={logo} title={merchant} subtitle={category} metaLine middle={purpose} value={<Amount … signed tone="positive" />} unread swipe={…}` (the unread dot stays a mark; marking read is a swipe action, owner question open).
- `Row checkButton`: `color` (a person's colour or a token: ring and done fill), `paused` (a dashed ring with a pause sign, no button), `onToggle` optional (without it the done check is a mark that cannot be taken back; with it a done check in a history row takes it back).
- `Row option disabled` in a `Group choice`.
- `ChoiceCards compact` with `hint`: 8 from the tile's edge, a 12 px hint that may wrap; option `icon` instead of `art`: a line icon in icon size, no picture square.
- `AddField value/onChange` (controlled) and `optimistic`.
- `StatItem icon`, `aside` (`Spark`, new `Ticks`), `action`, `wide`, `loading`; `StatBand loading`.
- `SplitView panes` and `listRef`: from 1024 list and detail as two full-height columns with their own scrollers and a hairline between them.
- `Inspector lead`, a fade out on closing, `Inspector window` (fixed at the window's edge, `<html data-ds-inspector>`, stage controls keep clear via `--ds-inspector-room`).
- `MediaTile` titles hyphenate. Icon `pause`.
- New in `toast`: a press on a toast's button while a field outside the region holds the focus keeps the focus in the field (the footer composer stays open, the region does not move before the click).

## v1.24.0

- The building blocks the apps asked for in the v1.23.0 round (fundament register, wave "rc.8"), plus fixes from the v1.23.0 review. Registry files change in `design`, `profile`, `motion`, `toast`, `pwa-shell`, `phone-audit` and `sqlite` (Go): after the pin bump `go tool frontend-registry sync`. Every new block is on the kit page (section "Neu in v1.24", at the top) and has a lab test (`examples/design-lab/e2e/v124.spec.ts`).

**Breaking against v1.23.x** (an app that only bumps the pin meets these):

- `phone-audit`: new check `cls` (budget 0.05 per route, layout shifts without input); an app that shifts on load fails where it passed before. Causes the module removes itself: the settings page builds its full layout while the profile loads (only the person row waits, at its loaded height), the compact profile card keeps its 44 while loading, and the sidebar's room is reserved before the first render when index.html carries `data-ds-sidebar` on `<html>` (add it in apps with a sidebar).
- Profile card in the sidebar: name and role wrap to two lines instead of an ellipsis; the profile menu head wraps too. An app's own `white-space`/`text-overflow` overrides go.
- Profile menu: opened by a tap or click, the focus lands on the menu without a ring (keyboard opening still focuses the first entry). Tests that expect the first entry focused after a click change to a keyboard opening.
- `ProfileSettings` while loading or failing: a loading person row, or an error with "Erneut versuchen" (`useProfile().reload`); General, the app's groups and the account always render. New props `general` (rows that join language and appearance in the first group "Allgemein"), `logoutHref` and `onLogout` (as on `ProfileMenu`).
- `ContextMenu groups` is optional (`sections` with titles replaces it).
- `StatBand`: a figure that wraps to the next line has no leading hairline and starts on the first figure's edge (`--ds-clip-out` trick); an app's own separator fixes go.
- Toasts: inside an open dialog and while a field in the footer has the focus (`<html data-footer-typing>`, set by `AppShell`) they come at the top; the detail line (`toast(text, { detail })`) is visible under the text. App overrides of `.toast-region` for these cases go.
- `--brand-chip: regular | large` (`data-ds-chip`): `large` makes the row icon chips `md` and aligns the lead to the top. An app that set `--ds-ichip-size` in its brand file sets `--brand-chip: large` instead.
- `SettingsPage` marks `.app-shell` with `data-ds-page="form"` (as `.ds-page--form`): the head and content of a settings or form page are centred at the form width on wide screens (2560 no longer starts left).
- `TopBar back.phoneOnly` (and `PageTopBar`): Back only below 900; on desk, split and wide the page keeps its large head (the sidebar is the way back). Settings pages pass `phoneOnly`.
- Sidebar logo: one size in every app (`--ds-sidebar-logo`, the Logo's own size); `Logo small` in the sidebar brand line no longer changes it.
- `Row select` titles are not struck through (a pick, not a task); check rows (`check`) still are.

**New in `design` (kit section "Neu in v1.24"):**

- Floating controls on a picture, map or canvas: `Segment floating` (an opaque raised track with a shadow and a tinted thumb, `--ds-segment-float-*`), `.ds-float` for any button, `Stage` (the picture fills its box), `StageControls place` (top, bottom, top-end, bottom-end; they wrap, never overlap), `Inspector` (details beside the stage, not modal: no scrim, no focus trap, Escape closes; a bottom panel of at most half the height on a phone, a card at the right from 900). Like the iOS floating material and Material 3 floating toolbars, the control carries its own opaque surface, so its words keep 4.5:1 on light, dark and colourful pictures (lab test measures each option on all three, in light and dark).
- `SwitchButton`: a button that switches on and off (`role="switch"`, `aria-checked`, a small switch at its end, `floating` for a stage, `size`). Replaces knob buttons whose state was only the variant.
- `Segment options[].icon` (an icon over the word with `stacked`), `TextAction wrap`, `KeyValue dense`.
- `Group choice={{ value, onChange, label }}` with `Row option`: a radiogroup of rows, arrow keys move the choice, a check at the chosen row's end.
- `Row select` (multiple choice: check at the end, the lead stays), `Row checkButton` (its own round check in the lead column, 44 on touch, optional `ring` for a priority), `Row tags` (pills under the subtitle), `Row middle` (a middle column from 744), `Row actionsLast`.
- `SectionHead icon`, `status` (in the title line, the head keeps its height) and `hint` (a muted line under the title).
- `StatBand inline`, `StatItem href/onClick/context`, `StatBand link`.
- `ChoiceCards compact` (64 tiles with the word shown: four fit a phone sheet) and `allowEmpty` (a second tap clears).
- `AddField` (a field with an add button, Enter adds, empties after), `Stepper` (minus, value, plus without a slider), `Field action`.
- `ListOption hint` (a muted line under the option instead of abusing `count`).
- `ContextMenu sections` (titled groups) and `MenuItem checked` (a choice inside the menu, `menuitemradio` with a check).
- `MediaTile`, `Shelf`, `TileGrid`, `Lightbox` (a modal `<dialog>`), `ActionTiles` (one-tap entries from templates with a figures line), `.ds-flow` (block spacing for app blocks in `.ds-content`), `SplitView detailScroll` and `detailFoot` (a detail with its own scroller and foot).
- Select fields end a long value with an ellipsis; date fields in WebKit keep their value vertically centred (it no longer sticks to the top).
- New in `motion` (splash): `useFirstView(ready)` holds the session entrance until the first view's data is there (at most `FIRST_VIEW_MAX_MS`, 5 s; `<html data-first-view="loading">` meanwhile), `firstViewReady()` resolves then. `dismissSplash(el, { minMs, maxMs, quickMs, fadeMs })` keeps a splash at least `minMs` only while data is missing; with data already there (warm start) it goes after `quickMs`.
- New in `pwa-shell`: `lazyPage(…).preload()` returns a promise that resolves once the chunk is here (never rejects; a failed load is tried again on the next call). A router awaits it before it switches (`await Page.preload(); navigate(path)`): the first switch to a page shows the page instead of the Suspense fallback React holds for 300 ms. paper's own `chunk()` loader with `loaded()` and its promise beside `lazyPage` go.
- New in `profile`: `ProfileMenu onLogout` and `ProfileSettings onLogout` run (awaited) before the sign-out link is followed: clear caches and stores there. `useProfile().reload`.
- Settings route (recommendation, not enforced): the settings page lives at `/settings` (history routing) or `#/settings` (hash routing), is a sidebar entry on a desktop, opens from the profile card, and starts with the group "Allgemein" (`ProfileSettings general`). Its Back is `phoneOnly`.

**`phone-audit` and `design-audit`:**

- `cls` (above, Breaking): Chromium only, the finding names the shifting elements, `skip: ['cls']` per route turns it off; `perfAudit` measures `cls` per path with the same budget.
- `ds-text-on-image` no longer reports an absolutely placed badge picture over a face's initials (a crown, an app corner), and text under an ellipsis or a line clamp counts only where it is visible. `ds-contrast` and `ds-overlap` skip transparent text (the placeholder digit of a rolling number), `ds-glued-text` skips the parts of a `role="img"`.
- New rule `ds-table-reach`: a table wider than its box scrolls sideways, its last column is reachable, the end fades, the scrollbar is not hidden (with `useTableReach`).
- `TopBar` large mode: the bar with the copy of the head buttons is `inert` and hidden until the title collapses: neither Tab nor a tap reaches the copy. `openProfileMenu` lives in `phone-audit.ts` (re-exported by `phone-audit-tests.ts`) and clicks the card that is visible, not inert and hittable at its centre: an app's own copy of it goes.
- `design-codemod`: a spacing under 4 beside the grid (1, 3) and a radius more than 2 away from every role are kept and listed as `kept`, not rounded.
- Template: the viewport meta has no `interactive-widget` key any more (WebKit logs it as a console error on every load; the shell follows the keyboard through `visualViewport`). Apps delete `interactive-widget=resizes-content` from their index.html; the audit's console exception for it stays for apps that still carry it.
- `sqlite`: snapshots on their own connection, `OpenDB` with readers and `Generation`.
- `Snapshot` (and the periodic snapshots from `APP_SNAPSHOT_DIR`) now reads through a connection of its own on the database file, inside one read transaction: requests no longer wait for a running snapshot, writes go on (WAL), and the copy is the state at its start. Nothing to change.
- New: `sqlite.OpenDB(ctx, path, sqlite.Options{Readers: n})` returns a `*sqlite.DB` that embeds the `*sql.DB` `Open` returns (same writer, BEGIN IMMEDIATE, snapshots), so existing code keeps compiling on it. `db.Read()` is a read-only pool of `n` connections (the writer when `Readers` is 0): send a page's parallel queries there; keep reads that decide a write inside the write transaction. `db.Generation(ctx)` grows after every commit to the file, from any connection or process, and stays put otherwise. `Open` and `OpenReadOnly` reject `Readers`.
- Apps: a cache keyed by `total_changes()` plus `PRAGMA data_version` on the single connection is wrong once reads use a pool. Key it by `db.Generation(ctx)` instead, taken before the read it caches, and delete the old key query. Example: paper switches its catalogue cache key to `Generation`, opens with `OpenDB` and `Readers: 4`, and routes its list and detail queries through `db.Read()`.

## v1.23.0

- The first stable release of the design language (the v1.23.0 pre-releases are summed up here; an app on v1.22.x reads the whole section, an app on a pre-release the last block, "Last step of the series", with its delete list per app). After the bump: `go tool frontend-registry sync`.

**Breaking against v1.22.x** (an app that only bumps the pin meets these):

- `profile` now requires `design` (tokens, `Sheet`, `SettingsPage`): sync with `design` in the module list, or the module does not compile. The menu is slim; language, appearance and the app's settings live on `/settings` (`ProfileSettings`). `ProfileMenu sections` is a type error (and logs one at run time); `apps` (the other-apps launcher) is ignored.
- `ProfileMenu` adds "Abmelden" (`logoutHref`, default `/cdn-cgi/access/logout`) after the account entries; an app's own sign-out entry of that name is recognised and not doubled. An app without an access proxy sets `logoutHref` to its own sign-out or `false`.
- `profile-theme.js` is the one place that sets the inline `color-scheme` of `<html>`: an app with `themes` must load it in `<head>` (see "profile" below).
- `Sheet` renders its body only while open; a sheet that keeps its input takes `keepMounted`.
- `phone-audit`: `designAudit()` brings new rules (`ds-*`, listed in docs/design-language.md, "Checks"); an app's audit can find things it did not before. `designAudit({ ignore })` no longer ignores elements inside an open dialog. `PlatformRule.run(page, context)` gets the route's `ignore` (an app's own rules may read it; old rules without the parameter still work).
- `shell.css` declares the full layer order first: import it before any other CSS (see `pwa-shell` below).
- Look changes an app sees without code changes, once on `design`: flat logo tile (`--brand-logo-field`), segment hairlines and track ring, opaque sheets, 64 photo on the settings page.
- New registry module `design` (handbook 0006): the shared design language as tokens, components, React building blocks, a kit page, `scripts/design-check.mjs` and phone-audit rules; contract in docs/design-language.md, reference app `examples/design-lab/`. Registry file changes in `pwa-shell`, `sheet`, `toast`, `pull-refresh`, `profile` and `phone-audit`: `go tool frontend-registry sync` after the pin bump. Every module file now compiles under `noUncheckedIndexedAccess` (the lab's `tsconfig.foundation.json` checks it): an app that switched the option off for the registry code may switch it on again.
- `pwa-shell`: `AppShell` also publishes the footer slot's height as `--shell-footer-height` on `<html>` (0px without a footer). `shell.css` starts with the full layer order `@layer theme, base, foundation, design.tokens, design.brand, design.a11y, design.components;` (names only): as the first import it fixes the order in a merged bundle, so Tailwind's preflight in `base` sits below `foundation` as well. An app that imports another CSS file before `shell.css` moves `shell.css` first or puts the same statement at the top of that file.
- `toast`: the region sits above the nav and the footer, so an action bar under a toast stays tappable. A dismissed toast stays with `data-leaving` (inert, `aria-hidden`, no role) while a finite animation runs on its element, then goes; without such an animation it goes at once as before. An app with its own toast CSS may add an exit animation on `[data-leaving]`. Nothing to change unless the app placed toasts itself.
- `phone-audit`: covered-target scrolls half the scroller per step (up to 24 steps, `coverSteps`) and no longer reports a control first seen at the last step when the steps ran out before the end; WebKit's console notice about the template's `interactive-widget` viewport key is not a console error any more. `nav-on-focus` keeps the scroll position after each focus (WebKit ignores `preventScroll`) and waits until finite animations have run out before the next check, so axe no longer catches a large title half-way through its fade.
- `profile`: `profile-theme.js` is the one place that sets the inline `color-scheme` of `<html>`; it follows `data-theme` whoever writes it, and `profile.tsx` no longer sets it. An app with `themes` that does not load `profile-theme.js` loses the inline value: load it (index.html, in `<head>` before the stylesheets). New in the script: a `data-theme` already on `<html>` in index.html is the app's default while the person has not chosen (no light flash for a dark app; `profile.tsx` shows and keeps it and stores nothing until a choice is made); `data-theme="system"` resolves through `prefers-color-scheme` for the theme-color and follows the system live; `data-from="body"` on the theme-color meta takes the page's computed background (the design module's page token, a run-time brand with `data-brand`) instead of the fixed `data-light`/`data-dark`; `data-query-key="theme"` on the script tag lets `?theme=dark` override the stored choice for that page (previews, screenshots, tests). `profile.css` reads the design tokens with its old look as fallback: an app on `design` gets the menu in its look, light and dark; an app without it sees no change (the other-apps tiles keep their colours).
- Adopting `design` is per app and optional: docs/design-language.md, "Migrating an app". What an app on it does once:
  - Dockerfile: add `design` to the `frontend-registry check -target … -modules …` line. `scripts/foundation-sync.sh` reads the modules from that line; without it Renovate never syncs the design files and `check` does not cover them. The modules `design` requires (`sheet`, `toast`, `motion`, `touch`, `scroll-edges`, `pwa-shell`, `phone-audit`) are installed and checked with it; listing them is not needed. `design` also installs `scripts/design-check.mjs` and `scripts/design-codemod.mjs` into the target: a Dockerfile whose check stage copies only some folders (`src/foundation`, `e2e/foundation`) must copy `scripts/` too, or `check` fails in the image build. Run the real `docker build` once after the switch; a local `check` does not show it.
  - Brand file: start from the lab's block of the app's brand (`examples/design-lab/src/brand.css`, fonts in `src/fonts.css`) and put it on `:root` in `src/brand.css`. Presets the brand sets (`--brand-shape`, `--brand-head`, `--brand-nav` …) also go on `<html>` in `index.html` as `data-ds-*` attributes: `applyPresets()` runs when the `Sidebar` mounts, so without them the first paint shows the defaults.
  - Pages that render their own head and foot: `PageProvider` around the `AppShell`, `PageTopBar` in the `topBar` slot, `PageHead` in the page (before or inside `.ds-content`); no negative margins in the app. A page's phone action bar goes through `<PageFooter><ActionBar phoneOnly>…</ActionBar></PageFooter>` and the function form `<PageProvider>{({ footer }) => <AppShell footer={footer} …/>}</PageProvider>`; an app's own footer portal or save ref can go. `Tabs` with an `href` on every item render route links (`nav`, `aria-current="page"`, `link` for the router) instead of a tablist. Sidebar entries take `dot: { label, tone }`; canvas charts read `useChartPalette()` (hex, follows mode and brand) instead of hex copies; a brand moves a series with `--brand-data-N` / `--brand-data-N-text`. An accent tab in the docked bar no longer covers its label.
  - Phone top bar: a long title no longer runs under Back and the actions (measured, `--ds-topbar-need`); an app's own inset workaround can go. Count pills at icons read `--ds-badge-bg`/`--ds-badge-ink`, sidebar entries `--ds-sidebar-weight`/`-active`. `ViewSwitch` items take `value` as well as `id`; `data-drop` works on any table inside `.ds-table-wrap`.
  - Own geometry: `--ds-size-*` has every whole px from 0 to 64 and every 4 px up to 128; spacing reads `--ds-space-*`, type `--ds-type-*`, radii `--ds-radius-*`.
  - CSS layers: the design CSS declares `@layer theme, base, foundation, design.tokens, design.brand, design.a11y, design.components;` (in `design-tokens.css` and at the top of `shell.css`). Tailwind v4 (`@import 'tailwindcss'`) fills `theme` and `base` (its preflight) below the foundation and design layers and appends `components` and `utilities` after them, so the preflight resets neither `.ds-*` nor the shell, sheet and toast mechanics. Import `shell.css` first and the design CSS before Tailwind; map Tailwind's `@theme` onto `--ds-*` where the app keeps utilities. The brand file wraps its values in `@layer design.brand {:root { … } }`: unlayered overrides would beat the `prefers-contrast`, reduced-transparency and reduced-motion rules in `design.a11y`.
  - Old global CSS (`button {…}`, `h1 {…}`, resets) beats every layered rule while it is unlayered. During the migration put it into a layer `legacy` between Tailwind's `base` and `foundation`. The order is fixed by the first statement the bundle meets, and `shell.css` declares the full list without `legacy`: a `@layer legacy;` written later lands after `design.components` and wins. So the app's first CSS import (before `shell.css`) is a file with the whole list: `/* src/layers.css, the first import in main.tsx */ @layer theme, base, legacy, foundation, design.tokens, design.brand, design.a11y, design.components;` and the old CSS goes in with `@import './legacy.css' layer(legacy);` (or wrapped in `@layer legacy { … }`). Layers the app adds itself (`profile`, Tailwind's `components`, `utilities`) follow after `design.components`. Check in the built CSS that the first `@layer` statement is this list.
  - Build target: `light-dark()` must reach the browser, or `data-theme` on an element (a dark preview, the kit) has no effect. In `vite.config.ts`: `build: { cssTarget: ['safari17.5', 'chrome123', 'firefox120'] }` (the lab's config is the reference).
  - Look presets: medium corners (boxes 10, controls 8, hover 6) and flat lists with hairlines are the default; `data-ds-shape="sharp"` (6 / 4) or `"soft"` (14 / 10), `data-ds-list="grouped"` (also `data-ds-density="compact"`) on `<html>` in index.html, or the brand keys `--brand-shape`, `--brand-list`, `--brand-density` for a platform at run time (`applyBrand` maps them to the attributes; `applyPresets()` reads them from the brand file). There is no chip preset: chips follow the `--ds-chip-*` tokens. Further presets, each with its brand key: `data-ds-surface="v2"` (`--brand-surfaces`, the sidebar on the page tone and the main white; default `v1`: sidebar white, main tinted, boxes white), `data-ds-sel="bar"` (`--brand-sel`, a 3 px mark on the chosen entry), `data-ds-accent2="on"` (`--brand-accent2`, the main action in `--brand-accent-2`, default the ink), `data-ds-elevation="raised"` (`--brand-elevation`, a faint box shadow in light mode, `--ds-box-shadow`). `PRESETS` and `PRESET_KEYS` in `design-core.ts` list them.
  - Desktop presets: `--brand-head: inside` (`data-ds-head`, section heads inside their box from 900 px), `--brand-nav: top` (`data-ds-nav`, a top bar instead of the sidebar) and `--brand-content-max` (the content width beside the sidebar, default 1360). Omni sets `inside`, `top` and 1376 px.
  - Page and box: the page has a light tint (`--ds-color-bg-page`, per app `--brand-page` and `--brand-page-dark`), boxes are white with a 1 px line (`--ds-color-bg-surface`, in dark lighter than the page). The box is at least 3.5 L* lighter than the page, 6 in dark (`BOX_GAP`); the kit and the lab matrix check it per brand, so a brand page like `#f7f6f2` (3.1) needs a deeper tone. Control heights come from `--ds-control-lg` and `--ds-control-sm`; controls on one page share one, buttons included (page head, top bar, detail head and everything beside the sidebar `lg`; only the phone's `ActionBar` keeps `--ds-control-xl`).
  - Type: `--brand-tracking` (default -0.011em) is the body letter spacing; a face with its own spacing sets 0 (Omni, Manrope). Row weights are component tokens: `--ds-row-title-weight`, `--ds-row-title-weight-unread`, `--ds-row-subtitle-weight`, `--ds-row-meta-weight` (Omni 700 / 700 / 600 / 600). The chosen entry is a soft brand tone without a ring (the ring is keyboard focus); an app may still set `--ds-selected-ring` and `--ds-selected-ring-color`.
  - Building blocks for forms and details: `FieldRow` (fields side by side, aligned by subgrid), `ButtonRow` (a form's actions; from 744 px as wide as their words, at the end), `Button variant="text"`, `Group foot` (an action under the box instead of a crowded head), `Status pill`, `PageLayout variant="detail"`, `TableColumn.width` (fixed table layout). A filled button in a section head is drawn as secondary; on a `SuggestCard` the main action is `variant="primary"`. Breakpoints `huge` 1920 and `full` 2400 widen the content on large screens; from 1920 a box, table or head stops at `--ds-group-max` (1200), so a list page on a large screen wants columns or a side column (the split detail grows; its list is 440, 480 from 2400). `TableColumn.drop` (1, 2) lets a column step aside so the title column keeps `--ds-col-title-min`; `PageLayout extra` adds a third detail column from 1400 container width; `.ds-cols--flow` stacks boxes of different height without holes; `--brand-shape: soft` is the rounder shape (14/10) as a brand key. `PageLayout start` puts the side column first only once it stands beside the main (an app that passed `start` only from the split breakpoint can pass it always). `DesignKit extra` takes app content after the mode switch.
  - Section heads are in ink by default (`--ds-section-color: var(--ds-color-text)`); an app that wants them in its colour sets `var(--ds-color-text-accent)`.
  - theme-color: `<meta name="theme-color" content="…" data-light="…" data-dark="…" data-from="body">` before `profile-theme.js`, with `data-light`/`data-dark` the app's `--brand-page`/`--brand-page-dark` (the colours of the first paint). The manifest's `background_color` is the light page.
  - App icons in the shell (tab bar, more sheet, sidebar, head buttons): `registerIcons({ name: '<path d="…"/>' })` once at start-up. The value is the SVG's inner markup on the 24 grid (whole elements such as `<path d="…"/>`, `<circle …/>`), not a bare `d` string: a bare path draws nothing. An unknown name warns in development; every `icon` prop also takes a React element.
  - Sheets and toasts: `design` requires `sheet`, `toast` and `scroll-edges`. An app with its own sheets, dialogs or toasts (Omni) moves them onto `useSheet` and the toast store; two mechanisms side by side fight over focus, scroll lock and the toast region. Error toasts are `role="alert"`, the others `role="status"`: tests that look for `status` on an error change. A toast holds one action; a choice of two (update now / later) is a sheet or a row, not a toast. A `Sheet` `foot` stacks its buttons; a row of buttons is a `ButtonRow` in the foot. `--ds-sheet-inset` (16) is a component token the brand file may lower.
  - Segment options that size by their words (inline, small, any from 744) are at least `--ds-target` wide (44 on touch); an app's own min-width for "1M"-style labels can go. Own icon elements take `className="ds-i"` and are sized by the slot.
  - View transitions: the shell (sidebar, top bar, footer, tab bar, the page's large title) gets names of its own while a transition runs and shows the new state above the page at once. Apps drop their own names and animations for shell parts (`rail`, `nav` …), keep naming only their content (`page`, `main`), and drop standing names on marks inside the page (a segment pill named `dx-tab` covers its label during the fade). Page fades run 140 ms (`--ds-duration-fast`, root and groups); a router skips the transition for changes from inside a page (`from?.closest(IN_PAGE_SWITCH)`).
  - Top bar title: centred where it fits, else from Back's end to the actions with an ellipsis; an app's own title inset can go. Audit `ds-head-overlap`.
  - Tab bar (docked): the mark slides between tabs (`.ds-tabbar__mark`); apps with their own `::before` marks on `.ds-tab` drop them.
  - Sheets: `Sheet` takes `lead` and `subtitle`; the foot has no band, no line until the body scrolls, one bottom space. An app's own sheet with a grey foot, a "Cancel" button beside the ×, or an extra safe-area pad moves onto `Sheet`. Audit `ds-sheet-foot`.
  - Dialogs: `:where(dialog):focus { outline: none }` (no ring round a dialog). Date fields in `.ds-field` no longer grow past their box on iOS; audit `ds-field-overflow`.
  - Overlays: an app's own overlay (viewer, lightbox) is a `<dialog>` with `showModal()` (or a popover), or a body portal with `--ds-z-overlay`; never a fixed layer inside the page. The new audit rule `ds-overlay` fails when the head, tab bar, sidebar or footer lies on top of an open dialog or `[aria-modal]` layer. Layer order: docs/design-language.md, "Layers".
  - Shell structure as attributes, never `:has()` (a `:has()` on the shell restyled the whole document on every badge or row change; traced: style and layout per page change about halved): `AppShell` sets `data-sidebar` on `.app-shell` and `data-nav`/`data-footer` on `.app-shell-column`, `TabBar` sets `data-dock="docked|floating"` on the column, a phone-only `ActionBar` sets `data-phone-only` on the footer, `showSheet` sets `data-sheet-open` on `<html>`, `AppShell` writes the status bar style to `html[data-shell-statusbar]`. An app's own rules on `html:has(…)`, `:root:has(…)`, `body:has(…)` or `.app-shell…:has(…)` move to a class or attribute that the page or component sets (Paper: `.app-shell-main:has(.askpage)` becomes a class on `main`); design-check now reports them (`shell:has()`). A `:has()` inside the page (a group, a row) stays allowed.
  - Focus after a sheet: closed after a tap, the focus goes back to the opener without a ring (`data-quiet-focus` until the next key or blur); an app's own `data-pointer` workaround goes.

… 109 more notes in MIGRATING.md.

## Related

- [Apps](https://platform-upstream.github.io/app-foundation/getting-started/apps.md)
- [Contributing](https://platform-upstream.github.io/app-foundation/getting-started/contributing.md)
