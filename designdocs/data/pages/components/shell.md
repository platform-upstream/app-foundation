# App shell

> The frame around every page: top bar and tab bar on a phone, sidebar on a desktop.

Source: https://platform-upstream.github.io/app-foundation/components/shell/

Status: Stable · since v1.23.0 · last changed v1.54.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { TopBar, PageTopBar, LargeTitle, PageHead, PageProvider, PageFooter, Logo, HeadButton, TabBar, MoreSheet, Sidebar, SidebarProfile, SkipLink } from './foundation/DesignShell.js';
```

The shell is the part of the screen that stays while pages change. `DesignShell.tsx` draws it for
the slots of the `pwa-shell` module's `AppShell`: a `TopBar` (`topBar`), a `TabBar` (`nav`, on a
phone and tablet), a `Sidebar` (`sidebar`, from 900) and a `MoreSheet` for destinations without a
tab. Each page brings its own `LargeTitle` (or `PageHead`).

**Example: The shell around a page.** The parts on a phone: the TopBar with Back and a head button, the page between them, the TabBar docked at the bottom. In an app AppShell holds them (the page scrolls between the bars); from 900 the Sidebar replaces the TabBar.

```tsx
import { useState } from 'react';
import { Group, IconChip, Row } from './foundation/Design.js';
import { HeadButton, TabBar, TopBar, type TabItem } from './foundation/DesignShell.js';
import { toast } from './foundation/toast.js';

export default function Example() {
  const [current, setCurrent] = useState('mappen');
  const tab = (id: string, label: string, icon: string, extra: Partial<TabItem> = {}): TabItem => ({ id, label, icon, onClick: () => setCurrent(id), ...extra });
  return (
    <div>
      <TopBar mode="bar" title="Projekt Nord" back={{ label: 'Mappen', onClick: () => setCurrent('mappen') }}
        actions={<HeadButton label="Suchen" icon="search" onClick={() => toast('Suchen')} />} />
      <div className="ds-content">
        <Group label="Dokumente">
          <Row title="Stromrechnung" subtitle={['EW Nord', 'Dezember']} lead={<IconChip icon="zap" color={3} />} onClick={() => toast('Stromrechnung')} />
          <Row title="Mietvertrag" subtitle="Anna Muster" lead={<IconChip icon="house" color={1} />} onClick={() => toast('Mietvertrag')} />
        </Group>
      </div>
      <TabBar label="Bereiche" variant="docked" current={current} items={[
        tab('heute', 'Heute', 'house'),
        tab('eingang', 'Eingang', 'inbox', { badge: { count: 3, label: '3 neu' } }),
        tab('mappen', 'Mappen', 'folder'),
        tab('suche', 'Suche', 'search'),
      ]} />
    </div>
  );
}
```

**Example: TabBar with a More tab.** The docked bar: a mark slides over the chosen tab, its label turns bold without moving a neighbour. A badge counts new items, a dot in the app colour marks something new; More opens the MoreSheet.

```tsx
import { useState } from 'react';
import { TabBar, type TabItem } from './foundation/DesignShell.js';

export default function Example() {
  const [current, setCurrent] = useState('heute');
  const items: TabItem[] = [
    { id: 'heute', label: 'Heute', icon: 'house', onClick: () => setCurrent('heute') },
    { id: 'eingang', label: 'Eingang', icon: 'inbox', badge: { count: 3, label: '3 neu' }, onClick: () => setCurrent('eingang') },
    { id: 'mappen', label: 'Mappen', icon: 'folder', badge: { count: 1, label: 'Neue Mappe', dot: true }, onClick: () => setCurrent('mappen') },
    { id: 'suche', label: 'Suche', icon: 'search', onClick: () => setCurrent('suche') },
  ];
  return <TabBar label="Navigation" variant="docked" items={items} current={current} more={{ label: 'Mehr', onClick: () => setCurrent('mehr') }} />;
}
```

## When to use

- Every app of the design system: the shell parts in the `AppShell` slots, `LargeTitle` or `PageHead` on every top-level page.
- `HeadButton` for round buttons in a phone's head (search, profile with an `Avatar`); text `Button`s in the page head from 900.
- `MoreSheet` for destinations beyond the tab bar; on a desktop they are sidebar entries.

## When not to use

- Navigation inside a page (views of one list): `Tabs`, `Segment` or `ViewSwitch`.
- A detail's own head with over-line, tags and actions: `Hero`.
- A logo that links home: the way home is the first tab or sidebar entry; `Logo` is decoration.

## Composition

```tsx
import { AppShell } from './foundation/AppShell.js';
import { ActionBar, Button } from './foundation/Design.js';
import { PageProvider, PageTopBar, PageHead, PageFooter, TabBar, Sidebar, SidebarProfile, MoreSheet, Logo } from './foundation/DesignShell.js';

<PageProvider>
  {({ footer }) => (
    <AppShell
      topBar={<PageTopBar />}
      nav={<TabBar label="Navigation" items={tabs} current={tab} more={{ label: 'Mehr', onClick: openMore }} />}
      sidebar={<Sidebar label="Seiten" brand={{ logo: <Logo>{glyph}</Logo>, name: 'Paper' }} sections={sections}
        foot={<SidebarProfile name={me.name} detail="Profil und Anzeige" onClick={openProfile} />} />}
      footer={footer}>
      <Routes />
    </AppShell>
  )}
</PageProvider>
<MoreSheet open={more} onClose={closeMore} title="Mehr" closeLabel="Schliessen" tiles={tiles} />

// in a page
<PageHead title="Eingang" count={12} logo={<Logo>{glyph}</Logo>} actions={…} />
<div className="ds-content">…</div>

// a form page with the phone's action bar
<PageFooter><ActionBar phoneOnly><Button variant="primary" block>Speichern</Button></ActionBar></PageFooter>
```

- `PageProvider` lets each page render its own head and foot: `PageHead` tells `PageTopBar` its title, `back` and whether the large title has scrolled away; `PageFooter` puts the page's `ActionBar` into the shell's footer slot only while the page is shown. Handlers stay in the page.
- Without `PageProvider` the shell renders `TopBar` itself with `collapsed` from `useLargeTitle()`, and the page renders `LargeTitle ref={titleRef}`.
- `TopBar mode="bar"` is for a detail page or a sub-page with `back` (the bar always shows, `titleFollows` brings the title in once the hero has scrolled away); `mode="large"` hides the bar until the large title collapses. `back.phoneOnly` hides Back from 900, where the sidebar is the way back.
- A badge at a tab, a More tile or a head button (`badge`, type `ShellBadge`) is a count or a
  dot with its spoken `label`. Its `tone` says what it means: `accent` (the app colour) for new or
  unread, `danger` (red) for errors, warnings and overdue items. Without `tone` a dot is accent
  and a count red, as before: `{ count: 1, label: 'Neue Belege', dot: true }` is an accent dot,
  `{ count: 1, label: 'Sync fehlgeschlagen', dot: true, tone: 'danger' }` a red one.
- An app without a More tab shows what is new on the profile button: `ProfileMenu badge` takes the
  same `ShellBadge`, drawn as at a tab; there a count is accent too unless `tone: 'danger'` is set,
  and its `label` follows the button's name ("Menü: Sam Lee, Neues seit dem letzten Besuch").
  On the initials (no photo; the avatar is the app colour) an accent badge is drawn the other way
  round, in the initials' colour with a ring of the avatar's, so it keeps 3:1 against the avatar.
- A sheet opened from inside the More sheet or the profile menu (`AppInfo` in `extra` or
  `ProfileMenu foot`) never opens inside it: the menu closes first and the sheet opens on the top
  level; closing it returns the focus to the More tab or the profile button. An app's own row
  there does the same with `useSheetHost()` (`host.handOff(…)`).
- `MoreSheet` tile labels never break inside a word: a word wider than its tile makes every
  label 12 px, and if it still does not fit, the grid drops a column (down to two). Short labels
  keep four columns at 14 px.
- With `--brand-nav: top` the same `Sidebar` renders as a bar over the content from 900; give it the main destinations only and the profile in `foot`.

**Example: LargeTitle with logo, count and head buttons.** The page's h1 with the app's Logo before it (hidden beside a sidebar) and round HeadButtons at the end. lead explains the page on a reading measure.

```tsx
import { Avatar, Icon } from './foundation/Design.js';
import { HeadButton, LargeTitle, Logo } from './foundation/DesignShell.js';

export default function Example() {
  return (
    <LargeTitle title="Eingang" count={12}
      logo={<Logo><Icon name="inbox" /></Logo>}
      lead="Neue Dokumente, bevor sie in einer Mappe liegen."
      actions={(
        <>
          <HeadButton label="Suchen" icon="search" />
          <HeadButton label="Profil und Mehr"><Avatar name="Anna Muster" /></HeadButton>
        </>
      )} />
  );
}
```

**Example: MoreSheet with tiles.** The destinations that have no tab, as tiles (four a row), the profile row on top and app sections under them. A dot marks something new (app colour) or a fault (tone danger, red); a label never breaks inside a word. A tap on a tile closes the sheet.

```tsx
import { useState } from 'react';
import { Avatar, Button, Group, Row } from './foundation/Design.js';
import { MoreSheet } from './foundation/DesignShell.js';

export default function Example() {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState('–');
  const tiles = [
    { id: 'vertraege', label: 'Verträge', icon: 'fileCheck' },
    { id: 'belege', label: 'Belege', icon: 'receipt', badge: { count: 2, label: '2 neu' } },
    { id: 'kalender', label: 'Kalender', icon: 'calendar' },
    { id: 'archiv', label: 'Archiv', icon: 'archive', badge: { count: 1, label: 'Neu archiviert', dot: true } },
    { id: 'einstellungen', label: 'Einstellungen', icon: 'settings', badge: { count: 1, label: 'Sync fehlgeschlagen', dot: true, tone: 'danger' as const } },
  ].map((t) => ({ ...t, onClick: () => setPlace(t.label) }));
  return (
    <div className="ds-stack">
      <div className="ds-actions--row">
        <Button icon="grid" onClick={() => setOpen(true)}>Mehr</Button>
      </div>
      {place !== '–' && <p className="ds-muted">{place} geöffnet</p>}
      <MoreSheet open={open} onClose={() => setOpen(false)} title="Mehr" closeLabel="Schliessen" tiles={tiles}
        top={<Group><Row lead={<Avatar name="Anna Muster" />} title="Anna Muster" subtitle="Profil und Anzeige" chevron onClick={() => setPlace('Profil')} /></Group>} />
    </div>
  );
}
```

**Example: Sidebar with brand, sections and profile.** The desktop navigation from 900 px (below it the tab bar takes over), shown in a desktop frame. The chosen entry's pill slides to the next one.

```tsx
import { useState } from 'react';
import { Button, Icon } from './foundation/Design.js';
import { Logo, Sidebar, SidebarProfile, type SidebarItem, type SidebarSection } from './foundation/DesignShell.js';

export default function Example() {
  const [current, setCurrent] = useState('heute');
  const item = (id: string, label: string, icon: string, extra: Partial<SidebarItem> = {}): SidebarItem => ({ id, label, icon, current: current === id, onClick: () => setCurrent(id), ...extra });
  const sections: SidebarSection[] = [
    { id: 'main', items: [item('heute', 'Heute', 'house'), item('eingang', 'Eingang', 'inbox', { count: 3, countLabel: '3 neue Dokumente' }), item('mappen', 'Mappen', 'folder')] },
    { id: 'mehr', title: 'Mehr', collapsible: true, items: [item('vertraege', 'Verträge', 'fileCheck', { dot: { label: 'Frist läuft ab', tone: 'warning' } }), item('archiv', 'Archiv', 'archive'), item('einstellungen', 'Einstellungen', 'settings')] },
  ];
  return (
    <Sidebar label="Seiten" brand={{ logo: <Logo small><Icon name="inbox" /></Logo>, name: 'Paper' }}
      primary={<Button variant="primary" icon="scan" block>Scannen</Button>}
      sections={sections}
      foot={<SidebarProfile name="Anna Muster" detail="Profil und Anzeige" onClick={() => setCurrent('einstellungen')} />} />
  );
}
```

## Rules

- MUST `shell.slots` The shell parts go in the `AppShell` slots (`topBar`, `nav`, `sidebar`, `footer`); the nav is never `position: fixed` and the app sets no own bar heights.
- MUST `shell.one-title` Every top-level page has one `LargeTitle` or `PageHead` (its `h1`); the top bar's title is the same words or `barTitle`.
- MUST `shell.labels` `TabBar`, `Sidebar` and every `HeadButton` get a `label` in the app's language; a badge or count carries its spoken `label`.
- MUST `shell.viewport` `index.html` has `viewport-fit=cover` in the viewport meta, so the bars reach under the home indicator.
- SHOULD `shell.tabs-few` Three to five tabs, More included; the rest goes in the `MoreSheet`. On a desktop every destination is a sidebar entry, no More.
- SHOULD `shell.page-head` Apps whose routes draw their own title use `PageProvider` with `PageTopBar` and `PageHead`, not a title kept in the shell.
- SHOULD `shell.badge-tone` A badge for new or unread items keeps the accent dot (the default) or a count; red (`tone: 'danger'`, a count's default) is for errors, warnings and overdue items.
- SHOULD `shell.tile-labels` More tile labels are one or two short words ("Einstellungen", not "Benachrichtigungen"): a word wider than its tile shrinks every label and may cost a column.
- SHOULD `shell.dot` A "look here" mark on a sidebar entry is `dot` (with a spoken label), not a dot drawn into the icon; a number is `count`.
- SHOULD `shell.filled` At most one `HeadButton filled` per head, for the page's main action (add).
- NEVER `shell.logo-link` `Logo` is no link and no button.
- NEVER `shell.both-kinds` The page head holds round head buttons (phone) or text buttons (desktop), never both.

## Do and don't

**Do:** Four tabs and More: every label stands whole, on one line.

```tsx
import { TabBar } from './foundation/DesignShell.js';

export default function Example() {
  return (
    <TabBar label="Navigation mit vier Zielen" variant="docked" current="heute" more={{ label: 'Mehr', onClick: () => undefined }} items={[
      { id: 'heute', label: 'Heute', icon: 'house' },
      { id: 'eingang', label: 'Eingang', icon: 'inbox' },
      { id: 'mappen', label: 'Mappen', icon: 'folder' },
      { id: 'suche', label: 'Suche', icon: 'search' },
    ]} />
  );
}
```

**Don't:** Seven tabs squeeze the labels and the targets; the person no longer sees the main places.

```tsx
import { TabBar } from './foundation/DesignShell.js';

export default function Example() {
  return (
    <TabBar label="Navigation mit sieben Zielen" variant="docked" current="heute" items={[
      { id: 'heute', label: 'Heute', icon: 'house' },
      { id: 'eingang', label: 'Eingang', icon: 'inbox' },
      { id: 'mappen', label: 'Mappen', icon: 'folder' },
      { id: 'suche', label: 'Suche', icon: 'search' },
      { id: 'vertraege', label: 'Verträge', icon: 'fileCheck' },
      { id: 'kalender', label: 'Kalender', icon: 'calendar' },
      { id: 'einstellungen', label: 'Einstellungen', icon: 'settings' },
    ]} />
  );
}
```

## Accessibility

- `TabBar` and `Sidebar` render a `<nav>` named by `label`; the current entry carries `aria-current="page"`. The More tab has `aria-haspopup="dialog"`.
- `LargeTitle` renders the page's `h1` with `tabIndex={-1}` (`headingId` for the focus after navigation).
- In `mode="large"` the top bar is inert until the title collapses, so Tab and screen readers do not meet its copy of the head.
- `HeadButton` is 44 on touch (36 visible) with `label` as its name; `pressed` sets `aria-pressed`.
- `Logo` is hidden from assistive technology unless it gets a `label`.
- Collapsible sidebar groups are buttons with `aria-expanded` and remember their state per id.
- `SkipLink` before `AppShell` is the first stop of the Tab key and leads past the sidebar to the content (`id="main-content"`, `tabIndex={-1}` on the main); it shows only with the focus.
- Tab and sidebar marks move only with `prefers-reduced-motion: no-preference`.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves through the head buttons, the tabs or the sidebar entries in order |
| Enter, Space | Opens the tab or entry; on the More tab opens the MoreSheet |
| Escape | Closes the MoreSheet |

## Content

- Tab and sidebar labels are one noun each: "Heute", "Eingang", "Mappen"; no verbs, no two words where one does.
- The page title is the tab's label or the object's name; `count` takes the number, never the title ("Eingang" with 12, not "Eingang (12)").
- `back.label` is the previous page's title: "Dokumente", not "Zurück".
- `SidebarProfile detail` says what the row opens: "Profil und Anzeige".

## Props

### TopBar

The bar at the top of a phone or tablet page: back link, title and actions. `PageTopBar` fills it from the `PageHead`.

German search terms: Kopfleiste, Titelleiste, oben, Zurück, Navigation.

| Prop | Type | Default | Description |
|---|---|---|---|
| `title` (required) | `ReactNode` |  | The page title (shown centred in the band once the large title is gone). |
| `collapsed` | `boolean` | `false` | From useLargeTitle (pages with a large title) or from the hero's position (detail pages). |
| `mode` | `'large' \| 'bar'` | `'large'` | "bar": a detail page; the bar is always there, the title follows the hero (`titleFollows`). "large" hides the whole bar, Back included, until the title collapses: a sub-page with `back` takes "bar". |
| `titleFollows` | `boolean` |  | In bar mode: hide the title until `collapsed` (the hero title scrolled away). |
| `back` | `{ label: string; href?: string; onClick?: () => void; phoneOnly?: boolean }` |  | Back with the previous page's name. `phoneOnly`: only below 900 (a page that is a sidebar entry on a desktop, such as the settings: there the sidebar is the way back). |
| `actions` | `ReactNode` |  | Header buttons (HeadButton, avatar). On a page with a large title they belong to LargeTitle. |
| `tools` | `ReactNode` |  | Wide screens: tools in the band (period, currency, "as of"). |
| `link` | `LinkComponent` |  | The router's link component for Back with an href (default a plain <a>). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### PageTopBar

The shell's top bar for pages with a `PageHead`: title, back and `collapsed` come from the page; `title` and `back` given here are the fallback while no page has published.

German search terms: Kopfleiste, Titelleiste, Zurück, oben.

| Prop | Type | Default | Description |
|---|---|---|---|
| `mode` | `'large' \| 'bar'` |  | "bar": a detail page; the bar is always there, the title follows the hero (`titleFollows`). "large" hides the whole bar, Back included, until the title collapses: a sub-page with `back` takes "bar". |
| `titleFollows` | `boolean` |  | In bar mode: hide the title until `collapsed` (the hero title scrolled away). |
| `back` | `{ label: string; href?: string; onClick?: () => void; phoneOnly?: boolean }` |  | Back with the previous page's name. `phoneOnly`: only below 900 (a page that is a sidebar entry on a desktop, such as the settings: there the sidebar is the way back). |
| `actions` | `ReactNode` |  | Header buttons (HeadButton, avatar). On a page with a large title they belong to LargeTitle. |
| `tools` | `ReactNode` |  | Wide screens: tools in the band (period, currency, "as of"). |
| `link` | `LinkComponent` |  | The router's link component for Back with an href (default a plain <a>). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |
| `title` | `ReactNode` |  | The band's title while no page has published its own (default empty). |

### LargeTitle

The page's large title with count, subtitle and actions; it scrolls away and the `TopBar` shows it small. Most pages use `PageHead`.

German search terms: großer Titel, Titel, Überschrift, Seitentitel.

| Prop | Type | Default | Description |
|---|---|---|---|
| `title` (required) | `ReactNode` |  | The page title, the page's heading (h1 unless a HeadingLevel says otherwise). |
| `count` | `ReactNode` |  | A muted number after the title (how many entries the page lists). |
| `logo` | `ReactNode` |  | The app logo (Logo) before the title; hidden on wide screens (the sidebar shows it). |
| `subtitle` | `ReactNode` |  | A muted line under the title (a period, a status). |
| `lead` | `ReactNode` |  | A sentence or two that explain the page, under the title (16, a reading measure, 8 below it). |
| `actions` | `ReactNode` |  | Header buttons at the end of the title line (HeadButton, avatar). |
| `headingId` | `string` |  | Focus target after navigation. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### PageHead

A page's large title, rendered by the page itself: before its `.ds-content` or as the first child inside it (the head takes back the content's side padding, so both keep edge A). It follows the scroller like `useLargeTitle` and tells `PageTopBar` (through `PageProvider`) its title, back and whether it has collapsed. Without a provider it is a plain LargeTitle.

German search terms: Titel, Seitentitel, großer Titel, Überschrift.

| Prop | Type | Default | Description |
|---|---|---|---|
| `title` (required) | `ReactNode` |  | The page title, the page's heading (h1 unless a HeadingLevel says otherwise). |
| `barTitle` | `ReactNode` |  | The band's title when it differs from the large title (a short form, plain text). |
| `back` | `TopBarProps['back']` |  | Back with the previous page's name, shown in the top bar (see TopBar `back`). |
| `count` | `ReactNode` |  | A muted number after the title (how many entries the page lists). |
| `logo` | `ReactNode` |  | The app logo (Logo) before the title; hidden on wide screens (the sidebar shows it). |
| `subtitle` | `ReactNode` |  | A muted line under the title (a period, a status). |
| `lead` | `ReactNode` |  | A sentence or two that explain the page, under the title (16, a reading measure, 8 below it). |
| `actions` | `ReactNode` |  | Header buttons at the end of the title line (HeadButton, avatar). |
| `headingId` | `string` |  | Focus target after navigation. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### PageProvider

For apps whose pages render their own head and foot (a route component draws its title and its phone action bar): wrap the AppShell in it. Head: `PageTopBar` in the topBar slot, `PageHead` in the page (title, back, `collapsed` go to the bar). Foot: render the AppShell from the function child and pass `footer` on; a page's `<PageFooter><ActionBar phoneOnly>…</ActionBar></PageFooter>` then lands in the shell's footer slot, which is open only while a page holds one. <PageProvider>{({ footer }) => <AppShell topBar={<PageTopBar />} footer={footer} …>…</AppShell>}</PageProvider>

German search terms: Seite, Kopf, Fuß, Rahmen.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` (required) | `ReactNode \| ((slots: PageSlots) => ReactNode)` |  | The content. |

### PageFooter

A page's foot (its phone ActionBar) in the shell's footer slot (PageProvider), as a direct child of the footer, so the module's footer rules apply. Without a provider it renders in place.

German search terms: Fuß, Fußleiste, unten, Aktionen.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` (required) | `ReactNode` |  | The content. |

### Logo

The app mark: a rounded square in the app colour (gradient to the partner) with a white glyph (an <svg> with fill="currentColor", or an <img>).

German search terms: Logo, App-Symbol, Marke, Zeichen.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` (required) | `ReactNode` |  | The glyph: an <svg> with fill="currentColor", or an <img>. |
| `small` | `boolean` |  | The small size (28 instead of 36; --ds-logo-size-sm). |
| `label` | `string` |  | The app's name, read out (role img); without it the mark is hidden from assistive tech. |

### HeadButton

A 44 header button (36 visible), flat.

German search terms: Kopfknopf, Knopf, oben, Kopfleiste.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `string` |  | The button's accessible name (it shows only the icon). |
| `icon` | `IconLike` |  | The icon (a name from icons.ts or an element). |
| `children` | `ReactNode` |  | Instead of an icon (an Avatar). |
| `onClick` | `() => void` |  | Called on a tap; with `href`, called as the link is followed. |
| `href` | `string` |  | Makes it a link to this address instead of a button. |
| `pressed` | `boolean` |  | A toggle's state (aria-pressed); buttons only. |
| `filled` | `boolean` |  | A round accent ground under the icon, for the page's one main action (add). |
| `badge` | `ShellBadge` |  | A count or dot on the icon, with its words for a screen reader (ShellBadge: a dot is accent, a count red unless `tone` says otherwise). |
| `link` | `LinkComponent` |  | The router's link component for the links here (default a plain <a>). |

### TabBar

The tabs at the bottom of a phone: the app's three to five main pages, the last one can open the `MoreSheet`.

German search terms: Tableiste, Navigation, unten, Menü, Reiter, Hauptnavigation.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `string` |  | The nav's accessible name. |
| `items` (required) | `TabItem[]` |  | The tabs, in this order. |
| `current` (required) | `string \| null` |  | The id of the active tab; null (or an id no tab has) when a page under More is open: the More tab is then marked active (or say so with `more.active`). |
| `more` | `{ label: string; icon?: IconLike; onClick: () => void; active?: boolean; badge?: ShellBadge }` |  | The More tab (opens MoreSheet); leave out when More opens from the avatar. `badge` sums up what is new under More (ShellBadge: a dot is accent, a count red unless `tone` is set). |
| `onReselect` | `(id: string) => void` |  | A tap on the tab that is already active (scroll to top, back to the list root). |
| `variant` | `TabBarStyle` |  | docked (opaque, full width, a mark over the active icon; the standard) or capsule (floating glass, kept for old apps). Without it the tokens decide (--ds-tabbar-style). |
| `filled` | `boolean` |  | The active tab's icon gets a soft fill of its own colour, so it stands out by more than its colour. For icons that enclose an area (a house, a calendar, a book). |
| `link` | `LinkComponent` |  | The router's link component for the tabs (default a plain <a>). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### MoreSheet

The sheet behind the More tab: tiles for the other pages, then the app's own rows and `AppInfo`.

German search terms: Mehr, Menü, weitere Seiten, Navigation, Mehr-Blatt.

| Prop | Type | Default | Description |
|---|---|---|---|
| `open` (required) | `boolean` |  | Whether the sheet is shown (controlled). |
| `onClose` (required) | `() => void` |  | Called to close it: the close button, Escape, a tap on a tile. |
| `title` (required) | `ReactNode` |  | The sheet's title. |
| `closeLabel` (required) | `string` |  | The accessible name of the close button ("Schliessen"). |
| `tiles` (required) | `MoreTile[]` |  | Destinations as tiles (4 per row, 3 below 360 px, or `columns`). |
| `top` | `ReactNode` |  | Above the tiles: the profile row or a menu anchor. |
| `extra` | `ReactNode` |  | Under the tiles: app sections (people, areas, settings, a status line). |
| `children` | `ReactNode` |  | The content. |
| `columns` | `3 \| 4` |  | Tiles per row: 3 or 4 (default 4, 3 below 360 px). |
| `tall` | `boolean` | `true` | Opens in the large stop (default true). |
| `link` | `LinkComponent` |  | The router's link component for tiles with an href (default a plain <a>). |

### Sidebar

The navigation beside the page from the desktop on: brand, main action, sections of pages and the person at the foot.

German search terms: Seitenleiste, Navigation, Menü, links.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `string` |  | The nav's accessible name. |
| `brand` (required) | `{ logo?: ReactNode; name: ReactNode }` |  | The app's mark (Logo) and name on top. |
| `sections` (required) | `SidebarSection[]` |  | The entries in groups, in this order. |
| `primary` | `ReactNode` |  | A main action on top (scan, new). |
| `foot` | `ReactNode` |  | At the bottom: status, profile. |
| `link` | `LinkComponent` |  | The router's link component for the entries (default a plain <a>). |

### SidebarProfile

The profile row at the bottom of the sidebar (Sidebar `foot`): photo or initials, the name and a short line; opens the person's sheet (profile, appearance). On a desktop every other destination is a sidebar entry, so there is no More button. A top bar shows only the avatar; name and detail stay in the accessible name.

German search terms: Profil, Konto, Person, Abmelden, Seitenleiste.

| Prop | Type | Default | Description |
|---|---|---|---|
| `name` (required) | `string` |  | The person's name; also the initials when there is no photo. |
| `onClick` (required) | `() => void` |  | Called on a tap: opens the person's sheet. |
| `photo` | `string` |  | URL of the person's photo (default the initials). |
| `detail` | `ReactNode` |  | A short muted line under the name ("Profile and display"). |

### SkipLink

The first stop of the Tab key: past the sidebar straight to the content. Seen only with the focus. Before <AppShell>, never inside it.

German search terms: Sprungmarke, überspringen, Inhalt, Tastatur, Fokus.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` | `ReactNode` | `'Zum Inhalt'` | Its words (default "Zum Inhalt"). |
| `target` | `string` | `'main-content'` | The id of what it goes to (default "main-content": AppShell's `mainProps={{ id: 'main-content', tabIndex: -1 }}`). |

## Changes

- v1.54.0: `HeadButton filled`: the accent ground for the page's one main action.
- v1.54.0: `TabBar filled`: a soft fill in the active tab's icon.
- v1.44.0: `TabBar` (`items[].badge`, `more.badge`), `MoreSheet` (`tiles[].badge`) and `HeadButton` (`badge`) take one badge type, `ShellBadge`: `{ count, label, dot?, tone? }` with `tone: 'accent' | 'danger'`.
- v1.44.0: `MoreSheet` tile labels never break inside a word (no `hyphens: auto`, no `break-word`; `text-wrap: balance`, whole words on up to two lines).
- v1.29.0: `LargeTitle`: while the app loads (before the person's first pointer, key or history input) a head is fitted in its layout effect, before the first paint.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Navigation](https://platform-upstream.github.io/app-foundation/patterns/navigation.md)
- [Layout](https://platform-upstream.github.io/app-foundation/foundations/layout.md)
- [Page layout](https://platform-upstream.github.io/app-foundation/components/page-layout.md)
- [Settings](https://platform-upstream.github.io/app-foundation/components/settings.md)
- [Sheet](https://platform-upstream.github.io/app-foundation/components/sheet.md)
