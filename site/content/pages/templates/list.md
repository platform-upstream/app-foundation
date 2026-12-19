---
title: List
summary: "A list screen to start from: the app shell, a large title with the main action, search with filter chips, rows grouped by month, the empty search."
blurb: Search, filter chips and rows by month.
order: 2
related: [patterns/lists, patterns/search-filter, components/list, components/search, components/shell]
---

<!-- screen: templates/list -->

## What it shows

- The shell from the `pwa-shell` and `design` modules: a sidebar from 900 px with the main action
  on top, below it a tab bar and the action as a head button beside the large title.
- A sticky `Search` and a `ChipRow` that filter in place; the count stays in the title.
- `MonthHead` over each month's `Group`; amounts with `Amount` (credits signed and green).
- No result: an `EmptyState` that says what was searched and offers to clear it.

## Adapt it

Replace the rows and the destinations; keep one main action and the search above the list.
A row that opens a detail pushes it on a phone and shows it beside the list from 1024 px: start
from the [List and detail](../list-detail/) template.
