# Table

> Rows of the same columns on a wide screen, with a sticky head and columns that drop when narrow.

Source: https://platform-upstream.github.io/app-foundation/components/table/

Status: Stable · since v1.23.0 · last changed v1.48.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Table } from './foundation/Design.js';
```

`Table` shows many entries with the same columns where there is room: a month of bookings on a
desktop. Column widths come from tokens, so two tables of one kind line up; the head stays in
view while the page scrolls, and a table wider than its box scrolls sideways inside it.

**Example: Bookings as a table.** Fixed column widths from the tokens, the amount right aligned; Konto, Kategorie and Datum step aside on a narrow table (drop), so the amount stays in view.

```tsx
import { Amount, Table } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

interface Booking { id: string; day: string; title: string; cat: string; account: string; value: number }

const BOOKINGS: Booking[] = [
  { id: 'b1', day: '01.12.2026', title: 'Supermarkt Beispiel', cat: 'Lebensmittel', account: 'Privatkonto', value: -42.1 },
  { id: 'b2', day: '01.12.2026', title: 'Bahn, Halbtax-Abo Verlängerung', cat: 'Mobilität', account: 'Privatkonto', value: -20.3 },
  { id: 'b3', day: '28.11.2026', title: 'Lohn November', cat: 'Einkommen', account: 'Privatkonto', value: 6200 },
  { id: 'b4', day: '27.11.2026', title: 'Miete Dezember', cat: 'Wohnen', account: 'Gemeinschaftskonto', value: -1850 },
];

export default function Example() {
  return (
    <Table<Booking>
      label="Buchungen Dezember"
      rows={BOOKINGS}
      rowKey={(r) => r.id}
      onRow={(r) => toast(r.title)}
      columns={[
        { id: 'day', head: 'Datum', width: 'date', drop: 2, cell: (r) => r.day },
        { id: 'title', head: 'Buchung', wrap: true, cell: (r) => r.title },
        { id: 'cat', head: 'Kategorie', width: 'medium', drop: 2, cell: (r) => r.cat },
        { id: 'account', head: 'Konto', width: 'short', drop: 1, cell: (r) => r.account },
        { id: 'value', head: 'Betrag', num: true, width: 'amount', cell: (r) => <Amount value={r.value} tone={r.value > 0 ? 'positive' : undefined} /> },
      ]}
    />
  );
}
```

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

**Do:** Amounts in a `num` column with `Amount`: right aligned, de-CH grouping, real minus, one decimal format.

```tsx
import { Amount, Table } from './foundation/Design.js';

interface Item { id: string; title: string; value: number }
const ROWS: Item[] = [
  { id: 'a', title: 'Miete', value: -1850 },
  { id: 'b', title: 'Strom', value: -142.3 },
  { id: 'c', title: 'Internet', value: -59.9 },
];

export default function Example() {
  return (
    <Table<Item> label="Fixkosten" rows={ROWS} rowKey={(r) => r.id} columns={[
      { id: 'title', head: 'Posten', cell: (r) => r.title },
      { id: 'value', head: 'Betrag', num: true, width: 'amount', cell: (r) => <Amount value={r.value} /> },
    ]} />
  );
}
```

**Don't:** Amounts as strings in a plain column: left aligned, hyphen as minus, digits that do not line up.

```tsx
import { Table } from './foundation/Design.js';

interface Item { id: string; title: string; value: string }
const ROWS: Item[] = [
  { id: 'a', title: 'Miete', value: '-1850' },
  { id: 'b', title: 'Strom', value: '-142.3' },
  { id: 'c', title: 'Internet', value: '-59.90' },
];

export default function Example() {
  return (
    <Table<Item> label="Fixkosten" rows={ROWS} rowKey={(r) => r.id} columns={[
      { id: 'title', head: 'Posten', cell: (r) => r.title },
      { id: 'value', head: 'Betrag', cell: (r) => r.value },
    ]} />
  );
}
```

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

## Props

### Table

A table in a box (wide screens; a phone shows the same data as rows). The head stays in view while the page scrolls; a wide table scrolls sideways in its box (useTableReach). With `onRow` every row is a stop of the Tab order: Enter or Space opens it as a click does.

German search terms: Tabelle, Spalten, Zeilen, Daten, Liste.

| Prop | Type | Default | Description |
|---|---|---|---|
| `columns` (required) | `TableColumn<R>[]` |  | The columns: id, head, cell renderer, and optional num, wrap, width and drop. |
| `rows` (required) | `R[]` |  | The data, one row each. |
| `rowKey` (required) | `(row: R) => string` |  | A row's stable key. |
| `label` (required) | `string` |  | The table's name for screen readers ("Buchungen"). |
| `foot` | `Partial<Record<string, ReactNode>>` |  | A last row of sums that belongs to the columns: a cell per column id ("Total", an Amount). |
| `onRow` | `(row: R) => void` |  | Called with the row on a click, Enter or Space; makes every row a Tab stop. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Changes

- v1.38.0: `Table`: never narrower than its kept columns plus `--ds-col-title-min` for the title; a narrower box scrolls sideways (before, a phone tore the title into single letters).
- v1.32.0: `Table onRow`: rows are Tab stops (focus ring), Enter or Space opens.
- v1.23.0: Wide tables: a `Table` wider than its box scrolls sideways in it (thin bar, fading end; `data-wide` from `useTableReach`, also exported for an app's own `.ds-table-wrap`); a table that fits keeps its head sticky to the page as before.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [List](https://platform-upstream.github.io/app-foundation/components/list.md)
- [Amount and trend](https://platform-upstream.github.io/app-foundation/components/amount.md)
- [Section head](https://platform-upstream.github.io/app-foundation/components/section-head.md)
- [Layout](https://platform-upstream.github.io/app-foundation/foundations/layout.md)
- [Lists](https://platform-upstream.github.io/app-foundation/patterns/lists.md)
