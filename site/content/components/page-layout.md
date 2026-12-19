---
title: Page layout
group: Layout
summary: "The page's columns: PageLayout for an overview or a detail with a side column, SplitView for a list beside its detail, Stacks for boxes in balanced columns, Prose for running text."
components: [PageLayout, SplitView, Stacks, Prose]
classes: [.ds-layout, .ds-split, .ds-cols, .ds-stacks, .ds-prose, .ds-measure, .ds-form-col]
related: [foundations/layout, components/shell, components/stage, components/hero, components/list]
---

Four blocks lay out a page's content inside `.ds-content`. They take their columns from the
content's width (container queries on `.ds-content`), not from the window, so the same page works
beside a sidebar, in a split detail and on a phone.

<!-- example: page-layout/overview -->

## When to use

- An overview with a main list and a few facts or figures beside it: `PageLayout main aside`; `start` puts the side column on the left.
- A detail page with text and facts: `PageLayout variant="detail"` (reading column, facts column, `extra` for history or links).
- A list whose entries open beside it on a desktop: `SplitView`; `variant="wide"` for a reader (`1fr : 1.12fr`), `panes` for two scrolling columns as in Mail.
- Several boxes of different height on a wide screen: `Stacks`.
- Running text (help, a note, a description): `Prose`.

## When not to use

- A picture, map or canvas with controls on it: `Stage`.
- A form: the form column `.ds-form-col` (760), not a `PageLayout`.
- A table with many columns: `Table` in a page marked `.ds-page--wide`.
- Side by side fields: `FieldRow`.

<!-- example: page-layout/detail -->

<!-- example: page-layout/split -->

<!-- example: page-layout/stacks -->

<!-- example: page-layout/prose -->

## Rules

- MUST `page-layout.no-empty-aside` Leave `aside` out when it has nothing; the main then takes the whole width. Never an empty side column.
- MUST `page-layout.split-selected` In a `SplitView` from 1024 the shown entry's row carries `selected`; below 1024 the detail is a pushed page (`detailOnly`) with a way back.
- SHOULD `page-layout.stacks` Boxes of different height in columns go in `Stacks`; each child is a whole section (head and box).
- SHOULD `page-layout.urgent-first` In one column the most urgent box comes first; `Stacks` keeps the reading order left to right, top to bottom.
- SHOULD `page-layout.measure` Running text keeps its measure (`Prose`, `.ds-measure`); more room means more columns, not longer lines.
- NEVER `page-layout.flow` No `.ds-cols--flow` (CSS columns): the browser cuts a box at the column edge and starts the next column lower.
- NEVER `page-layout.own-grid` No own grid, flex or `gap` around the module's blocks: they space themselves by sibling margins (`--ds-group-gap`, `--ds-gutter`).

## Do and don't

::: do page-layout/do-stacks
`Stacks` keeps each section whole and starts every column level at the top.
:::

::: dont page-layout/dont-own-grid
CSS columns split a box at the column edge, and the next column starts lower.
:::

## Accessibility

- `PageLayout` renders the side column as `<aside>`; give it a section head, so it has a heading.
- `SplitView` renders the detail as a `<section>` named by `label` ("Gewähltes Dokument"). Below 1024 the list is hidden while the detail stands alone; move the focus to the detail's title after a push.
- `Stacks` places by grid lines and keeps the DOM order, so the reading and tab order stay the source order. With `label` it is a named `group`.
- `Prose` keeps headings, lists and links as real elements; use `h2`/`h3` in order under the page's `h1`.

## Content

- Side column: facts and figures that support the main column, not a second list of the same kind.
- `SplitView label` names what the detail shows ("Gewähltes Dokument", "Gewählte Mail").
- `Prose`: short paragraphs, one idea each; links say where they go.
