# Tabs

> Text tabs with an underline for the views of one page, optionally with counts or route links.

Source: https://platform-upstream.github.io/app-foundation/components/tabs/

Status: Stable · since v1.23.0 · last changed v1.23.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Tabs } from './foundation/Design.js';
```

`Tabs` are text tabs for the views of one page: a tablist with arrow keys, the chosen tab
underlined, an optional `count` after the word. Many tabs scroll sideways with a fade at the
edge, and the chosen one scrolls into view. When every item has an `href`, the views are routes:
`Tabs` renders a `nav` of links instead (the current one `aria-current="page"`), through `link`
for the app's router.

**Example: Tabs with a panel.** A tablist with arrow keys; the app renders the panel with role="tabpanel" and the tab's id.

```tsx
import { useState } from 'react';
import { Group, Row, Tabs } from './foundation/Design.js';

const TABS = [
  { id: 'alle', label: 'Alle', count: 128 },
  { id: 'ein', label: 'Einnahmen' },
  { id: 'aus', label: 'Ausgaben' },
  { id: 'fix', label: 'Fixkosten' },
  { id: 'steuer', label: 'Steuern' },
  { id: 'plan', label: 'Plan' },
];

// What each view lists (a few rows each, as the app would show them)
const ROWS: Record<string, { title: string; subtitle: string; value: string }[]> = {
  alle: [{ title: 'Lohn Dezember', subtitle: 'Acme AG', value: "+6'250.00" }, { title: 'Miete', subtitle: 'Dauerauftrag', value: "−1'850.00" }, { title: 'Bahnbillett', subtitle: 'SBB', value: '−84.60' }],
  ein: [{ title: 'Lohn Dezember', subtitle: 'Acme AG', value: "+6'250.00" }],
  aus: [{ title: 'Miete', subtitle: 'Dauerauftrag', value: "−1'850.00" }, { title: 'Bahnbillett', subtitle: 'SBB', value: '−84.60' }],
  fix: [{ title: 'Miete', subtitle: 'Dauerauftrag', value: "−1'850.00" }],
  steuer: [{ title: 'Steuerrate Dezember', subtitle: 'Kanton', value: '−640.00' }],
  plan: [{ title: 'Ferien Sommer', subtitle: 'Sparziel', value: "2'400.00" }],
};

export default function Example() {
  const [tab, setTab] = useState('alle');
  return (
    <div>
      <Tabs label="Sichten" idBase="buchungen" value={tab} onChange={setTab} items={TABS} />
      <div role="tabpanel" aria-labelledby={`buchungen-${tab}`}>
        <Group>
          {(ROWS[tab] ?? ROWS.alle ?? []).map((r) => <Row key={r.title} title={r.title} subtitle={r.subtitle} value={r.value} />)}
        </Group>
      </div>
    </div>
  );
}
```

## When to use

- Views of one list or page that a person moves between: Alle, Einnahmen, Ausgaben, Fixkosten.
- Many views, or views with counts: tabs scroll sideways on a phone and keep their words.
- Views that are routes (each with its own URL): every item with `href`, and `link` for the router.
- Beside the sidebar on a desktop, the same views a phone shows as a segment: `ViewSwitch`.

## When not to use

- Two to five short views on a phone: `Segment` (or `ViewSwitch`, which switches by breakpoint).
- Filters that can combine: `ChipRow`.
- The app's main destinations: `TabBar` or `Sidebar` (shell).
- Content that opens in place: `Disclosure`.

**Example: Views that are routes.** Every item has an href: a nav of links, the current one aria-current="page". Pass link for the app's router link.

```tsx
import { useState } from 'react';
import { Tabs } from './foundation/Design.js';

export default function Example() {
  const [view, setView] = useState('offen');
  return (
    <Tabs
      label="Aufgaben"
      value={view}
      onChange={setView}
      link={({ href, className, children, 'aria-current': current, onClick }) => (
        <a href={href} className={className} aria-current={current} onClick={(e) => { e.preventDefault(); onClick?.(); }}>{children}</a>
      )}
      items={[
        { id: 'offen', label: 'Offen', count: 12, href: '#offen' },
        { id: 'woche', label: 'Diese Woche', href: '#woche' },
        { id: 'erledigt', label: 'Erledigt', href: '#erledigt' },
      ]}
    />
  );
}
```

## Rules

- MUST `tabs.label` Give `label`: it names the tablist or the nav ("Sichten").
- MUST `tabs.panel` With a tablist the app renders the panel with `role="tabpanel"` and `aria-labelledby` set to `${idBase}-${id}` of the chosen tab, and passes that `idBase` to `Tabs`.
- MUST `tabs.routes` Views that are routes give every item an `href` (and `link`), so each view has a URL; never a tablist whose change pushes a route.
- MUST `tabs.count` A number goes in `count`, never in the label.
- SHOULD `tabs.instant` A tab switch starts no page transition: a router checks `IN_PAGE_SWITCH` and updates at once.
- NEVER `tabs.own` No own tab row of buttons or links: `Tabs` or `ViewSwitch`.

## Do and don't

**Do:** Counts in `count`; the words stay short.

```tsx
import { useState } from 'react';
import { Tabs } from './foundation/Design.js';

export default function Example() {
  const [tab, setTab] = useState('offen');
  return <Tabs label="Rechnungen" value={tab} onChange={setTab} items={[{ id: 'offen', label: 'Offen', count: 4 }, { id: 'bezahlt', label: 'Bezahlt', count: 31 }, { id: 'alle', label: 'Alle' }]} />;
}
```

**Don't:** Long labels with numbers inside: the row runs off the phone and the words read as one.

```tsx
import { useState } from 'react';
import { Tabs } from './foundation/Design.js';

export default function Example() {
  const [tab, setTab] = useState('offen');
  return <Tabs label="Rechnungen" value={tab} onChange={setTab} items={[{ id: 'offen', label: 'Noch offene Rechnungen (4)' }, { id: 'bezahlt', label: 'Bereits bezahlte Rechnungen (31)' }, { id: 'alle', label: 'Alle Rechnungen' }]} />;
}
```

## Accessibility

- Without `href`: a `role="tablist"` named by `label`, each tab a `role="tab"` button with `aria-selected`; only the chosen tab is in the tab order (roving `tabIndex`), the arrow keys move and choose.
- With `href` on every item: a `<nav>` named by `label`, links in the tab order, the current one `aria-current="page"`.
- The chosen label turns bold without moving its neighbours (each label reserves its bold width).
- The panel is the app's: `role="tabpanel"`, `aria-labelledby` the chosen tab's id.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves into the tablist (the chosen tab), then on to the panel |
| Arrow right, Arrow left | Chooses the next or previous tab (wraps around) |
| Home, End | Chooses the first or last tab |
| Enter | Follows the link (route tabs) |

## Content

- One or two words per tab, nouns in sentence case: "Alle", "Einnahmen", "Fixkosten".
- The first tab is the whole ("Alle", "Übersicht").
- `count` holds the bare number; no brackets.

## Anatomy and tokens

Marked on the example Tabs with a panel. Values light / dark.

| # | Part | Element | Tokens it reads |
|---|---|---|---|
| 1 | Tab list: Text tabs on a line; scrolls sideways when they do not fit | `.ds-tabs` | `gap`: `--ds-tabs-gap`, `box-shadow`: `--ds-border-hair`, `box-shadow`: `--ds-color-line`, `padding-inline`: `--ds-space-0` |
| 2 | Tab: One view; the chosen one underlined in the app colour | `.ds-tabs__tab` | `min-width`: `--ds-target`, `min-height`: `--ds-control-lg`, `border-radius`: `--ds-radius-control`, `color`: `--ds-color-text-muted`, `font-size`: `--ds-type-16`, `font-weight`: `--ds-weight-medium`, `outline-offset`: `--ds-border-2` |

Component tokens:

- `--ds-tabs-underline` = `2px`
- `--ds-tabs-gap` = `20px`
- `--ds-tab-ink` = `#1d1d1f` / `#f5f5f7`
- `--ds-tab-ink-active` = `#081e54` / `#80a0e1`
- `--ds-tab-label-active` = `#1d1d1f` / `#f5f5f7`
- `--ds-tab-lens` = `#e0e9f9f0` / `#1f2d4df0`
- `--ds-tab-lens-edge` = `inset 0 0 0 0.5px rgb(0 0 0 / 0.06)` / `inset 0 0 0 0.5px rgb(255 255 255 / 0.1)`
- `--ds-tab-fill-active` = `0.32`
- `--ds-tab-docked-ink` = `#555b65` / `#a7adb6`
- `--ds-tab-docked-ink-active` = `#1f4fc1` / `#80a0e1`
- `--ds-tab-docked-mark` = `#1f4fc1` / `#5f86d7`
- `--ds-tab-pad-inline` = `4px`
- `--ds-tab-icon` = `24px`
- `--ds-tab-label` = `11px`: not scaled with text size, as iOS keeps tab labels
- `--ds-tab-label-weight` = `500`: tab labels; the chosen one bold, its width reserved (no shift)
- `--ds-tab-label-weight-active` = `700`
- `--ds-tab-accent-width` = `56px`
- `--ds-tab-accent-height` = `32px`
- `--ds-tab-docked-icon` = `26px`
- `--ds-tab-docked-label` = `12px`
- `--ds-tab-docked-label-few` = `13px`: four tabs or fewer
- `--ds-tab-docked-pad-top` = `8px`: the icon sits this far under the hairline
- `--ds-tab-docked-gap` = `2px`
- `--ds-tab-docked-pad-inline` = `0px`: the label may use the whole tab: "Formular" at 11 px on a 320 phone
- `--ds-tab-docked-mark-height` = `3px`
- `--ds-tab-docked-accent-height` = `calc(26px + 4px)`: the accent pill: 4 over the icon line
- `--ds-tab-docked-mark-width` = `calc(26px + 12px)`
- `--ds-tab-docked-badge-overlap` = `calc(-1 * 2px)`: negative: a 2 px gap between the icon and the badge

## Props

### Tabs

Text tabs for views (a tablist with arrow keys); the app renders the panel with role=tabpanel and aria-labelledby = `${idBase}-${id}`. When every item has an `href` the views are routes: a nav of links (the current one `aria-current="page"`, through `link` for the app's router), no tablist, `onChange` optional.

German search terms: Reiter, Registerkarte, Ansicht, Ansichten, wechseln, Navigation.

| Prop | Type | Default | Description |
|---|---|---|---|
| `items` (required) | `TabsItem[]` |  | The tabs: id, label, an optional muted count, and `href` on every item to make them route links. |
| `value` (required) | `string` |  | The id of the current tab. |
| `label` (required) | `string` |  | The tab list's (or nav's) name for screen readers. |
| `onChange` | `(id: string) => void` |  | Called with the tab's id on a press or arrow key; optional when the tabs are links. |
| `idBase` | `string` |  | The prefix of the tab ids (`${idBase}-${id}`) the panels name in aria-labelledby; default a generated id. |
| `link` | `TabsLink` |  | The app router's link component for `href` items; default a plain <a>. |

## Related

- [Segment](https://platform-upstream.github.io/app-foundation/components/segment.md)
- [Chips](https://platform-upstream.github.io/app-foundation/components/chips.md)
- [App shell](https://platform-upstream.github.io/app-foundation/components/shell.md)
- [Navigation](https://platform-upstream.github.io/app-foundation/patterns/navigation.md)
