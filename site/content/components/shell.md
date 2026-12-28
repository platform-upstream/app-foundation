---
title: App shell
group: Shell
summary: "The frame around every page: top bar and tab bar on a phone, sidebar on a desktop."
blurb: The frame around every page.
components: [TopBar, PageTopBar, LargeTitle, PageHead, PageProvider, PageFooter, Logo, HeadButton, TabBar, MoreSheet, Sidebar, SidebarProfile, SkipLink]
classes: [.ds-topbar, .ds-largetitle, .ds-dock, .ds-tabbar, .ds-tab, .ds-sidebar, .ds-logo, .ds-headbtn, .ds-skip]
related: [patterns/navigation, foundations/layout, components/page-layout, components/settings, components/sheet]
---

The shell is the part of the screen that stays while pages change. `DesignShell.tsx` draws it for
the slots of the `pwa-shell` module's `AppShell`: a `TopBar` (`topBar`), a `TabBar` (`nav`, on a
phone and tablet), a `Sidebar` (`sidebar`, from 900) and a `MoreSheet` for destinations without a
tab. Each page brings its own `LargeTitle` (or `PageHead`).

<!-- example: shell/frame -->

<!-- example: shell/tab-bar -->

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

<!-- example: shell/large-title -->

<!-- example: shell/more-sheet -->

<!-- example: shell/sidebar -->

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

::: do shell/do-tabs-few
Four tabs and More: every label stands whole, on one line.
:::

::: dont shell/dont-tabs-many
Seven tabs squeeze the labels and the targets; the person no longer sees the main places.
:::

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
