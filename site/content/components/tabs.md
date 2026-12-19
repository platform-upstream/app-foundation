---
title: Tabs
group: Selection
summary: Text tabs with an underline for the views of one page, optionally with counts or route links.
blurb: Text tabs for the views of one page.
components: [Tabs]
classes: [.ds-tabs, .ds-tabs-wrap]
related: [components/segment, components/chips, components/shell, patterns/navigation]
---

`Tabs` are text tabs for the views of one page: a tablist with arrow keys, the chosen tab
underlined, an optional `count` after the word. Many tabs scroll sideways with a fade at the
edge, and the chosen one scrolls into view. When every item has an `href`, the views are routes:
`Tabs` renders a `nav` of links instead (the current one `aria-current="page"`), through `link`
for the app's router.

<!-- example: tabs/basic -->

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

<!-- example: tabs/routes -->

## Rules

- MUST `tabs.label` Give `label`: it names the tablist or the nav ("Sichten").
- MUST `tabs.panel` With a tablist the app renders the panel with `role="tabpanel"` and `aria-labelledby` set to `${idBase}-${id}` of the chosen tab, and passes that `idBase` to `Tabs`.
- MUST `tabs.routes` Views that are routes give every item an `href` (and `link`), so each view has a URL; never a tablist whose change pushes a route.
- MUST `tabs.count` A number goes in `count`, never in the label.
- SHOULD `tabs.instant` A tab switch starts no page transition: a router checks `IN_PAGE_SWITCH` and updates at once.
- NEVER `tabs.own` No own tab row of buttons or links: `Tabs` or `ViewSwitch`.

## Do and don't

::: do tabs/do-count
Counts in `count`; the words stay short.
:::

::: dont tabs/dont-long
Long labels with numbers inside: the row runs off the phone and the words read as one.
:::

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
