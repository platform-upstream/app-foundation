---
title: Table
group: Lists
summary: Rows of the same columns on a wide screen, with a sticky head and columns that drop when narrow.
blurb: Rows of the same columns on a wide screen.
components: [Table]
classes: [.ds-table-wrap, .ds-table, .ds-table__wrap]
related: [components/list, components/amount, components/section-head, foundations/layout, patterns/lists]
---

`Table` shows many entries with the same columns where there is room: a month of bookings on a
desktop. Column widths come from tokens, so two tables of one kind line up; the head stays in
view while the page scrolls, and a table wider than its box scrolls sideways inside it.

<!-- example: table/basic -->

## When to use

- Entries that people compare column by column (date, title, category, account, amount), on a tablet or desktop.
- The same data a phone shows as `Row`s: switch on `useBreakpoint()` and render `Table` from the desk breakpoint.
- Rows that open a detail: `onRow`.

## When not to use

- On a phone: a `Group` of `Row`s (`metaLine` for bookings) carries the same data.
- Facts of one thing: `KeyValue`.
- Two or three columns: a `Group` with `Row value meta` reads better.
- A layout grid: tables are for data, never for placing things.

## Rules

- MUST `table.module-only` Data tables use `Table` (or an app's own markup inside `.ds-table-wrap` with the module's classes), never a raw `<table>`: the lint rule `no-raw-table` warns.
- MUST `table.label` Every table has a `label` that names its content ("Buchungen Dezember").
- MUST `table.num` Columns of figures set `num` (right aligned, tabular figures) and render an `Amount`.
- SHOULD `table.widths` Every column except the title has a `width` (`date`, `amount`, `short`, `medium`); the title column takes the rest and keeps at least `--ds-col-title-min`.
- SHOULD `table.drop` Columns whose data also show elsewhere (the detail, a side column) get `drop: 1` or `drop: 2`, so the title keeps its room on a narrow table.
- SHOULD `table.wrap` A column with long text (a purpose, a description) sets `wrap`; others stay on one line.
- NEVER `table.phone` No `Table` as the only view on a phone: show the rows as a `Group`.

## Do and don't

::: do table/do-num
Amounts in a `num` column with `Amount`: right aligned, de-CH grouping, real minus, one decimal format.
:::

::: dont table/dont-text-amounts
Amounts as strings in a plain column: left aligned, hyphen as minus, digits that do not line up.
:::

## Accessibility

- The table is a native `<table>` with `aria-label` from `label`; head cells are `<th scope="col">`.
- `onRow` makes each row focusable (`tabindex="0"`) and opens it on a click, Enter or Space. The row keeps the role of a table row, so a screen reader hears its cells but not that it opens something: where a row leads to a page of its own, also give the title cell a link.
- Columns that step aside (`drop`) are hidden, not only narrowed: their data must be reachable in the detail.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves to the next row with `onRow`, or the next link or button in a cell |
| Enter, Space | Opens the focused row (`onRow`) |

## Content

- Column heads: one noun, sentence case, no unit in the head when the cell shows it ("Betrag", not "Betrag (CHF)" with CHF in every cell).
- Dates in one format per table; amounts with `Amount`, never typed by hand.
- Title cells: the thing, as in a row title.
