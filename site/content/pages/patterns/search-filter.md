---
title: Search and filter
summary: A Search over the list and chips under it filter in place while the person types, the head counts the hits, nothing found names the query and resets it, and the query survives Back and a reload.
blurb: Search and chips filter while typing.
order: 13
related: [components/search, components/chips, patterns/lists, patterns/empty-states, components/section-head]
---

Search and filters narrow the list that is already on the page. They start no page transition,
open no results page and keep everything else where it was.

<!-- example: patterns-search-filter/search -->

## Search

- `Search` stands over the list it searches, with a sentence as placeholder ("Rechnungen
  durchsuchen") and a clear button; over a long list it is `sticky`.
- The list filters as the person types (debounced for a server search, about 250 ms), without
  Enter and without a button. A server search keeps the old hits until the new ones are there
  and shows a small cue meanwhile (Patterns, Loading).
- It searches what the row shows (title, second line, amount) and finds parts of words, umlauts
  as typed or as "ae", "oe", "ue".

## Filters

- Chips under the search (`ChipRow`): toggle chips combine with each other and with the search;
  a menu chip opens a `ListSheet` for one of many values. A chip carries its count where it helps.
- A recognised search word (a year, an account) may become a removable chip.
- A period is not a chip: it is a `Segment` over the list (Patterns, Dates and periods).

## Count and nothing found

- The section head counts the hits (`count`) and says it is a result ("Treffer"); a sum in the
  head sums the hits.
- Nothing found: the search and the chips stay; in the list's place an `EmptyState` names the
  query and the filter and offers one action that clears them.

::: do patterns-search-filter/do-keep
The search stays and the way back is one tap.
:::

::: dont patterns-search-filter/dont-lost
"Keine Ergebnisse" without the query or a way back.
:::

## Keeping the query

The query and the filters live in the address (`?q=strom&offen=1`): Back from a detail, a reload
and a shared link show the same hits at the same place. Leaving the list for another tab and
coming back keeps them too; only the clear button and the reset action empty them.

## Rules

- MUST `search-filter.in-place` Filter the list in place as the person types; no search button, no results page, no page transition.
- MUST `search-filter.count` Count the hits in the section head while a search or filter is active.
- MUST `search-filter.no-results` With nothing found keep the search and chips and show an `EmptyState` that names the query and offers to clear it.
- MUST `search-filter.keep-query` Keep the query and filters in the address, so Back, a reload and a shared link show the same hits.
- SHOULD `search-filter.chips` Put filters as chips under the search; a choice of many values as a menu chip with a `ListSheet`.
- NEVER `search-filter.no-blank-while-searching` Never empty the list while a server search runs; keep the old hits until the new ones are there.
