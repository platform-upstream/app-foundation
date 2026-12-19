---
title: List and detail
summary: "A list whose entries open a detail: pushed on a phone with Back named after the list, beside the list from 1024 px with the shown row selected."
blurb: A list that opens a detail beside it.
order: 3
related: [patterns/list-detail, components/page-layout, components/hero, templates/list]
---

<!-- screen: templates/list-detail -->

## What it shows

- `SplitView` with `detailOnly` while the phone shows the pushed detail; `selected` on the shown row from 1024 px.
- The pushed detail swaps the large title for a `TopBar mode="bar"` with Back and hides the tab bar; its main action sits in the `ActionBar` above it.
- From 1024 px the main action stands in the `Hero`'s actions, beside the title.

## Adapt it

Keep the list's scroll position when the detail closes. A detail that edits opens a sheet or a form page, never inline fields in the hero.
