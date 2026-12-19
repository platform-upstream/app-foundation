# Key-value

> Label and value pairs of one thing (a bill, an account, a task) in a box, a row may edit its value or open more.

Source: https://platform-upstream.github.io/app-foundation/components/key-value/

Status: Stable · since v1.23.0 · last changed v1.24.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { KeyValue } from './foundation/Design.js';
```

`KeyValue` shows the facts of one thing as rows of label and value: the sender of a bill, its due
date, its amount. A row with `onClick` or `href` becomes a button or a link with a chevron, or a
pen with `edit`.

**Example: Facts of one thing.** Label left, value right; stack puts a long value under its label; edit shows a pen and makes the row a button.

```tsx
import { Amount, KeyValue } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

export default function Example() {
  return (
    <KeyValue
      label="Rechnung"
      items={[
        { label: 'Absender', value: 'Energie Nord' },
        { label: 'Fällig', value: '4. Januar 2027' },
        { label: 'Betrag', value: <Amount value={142.3} unit="CHF" /> },
        { label: 'Notiz', value: 'Zählerstand vom 30. November', edit: true, onClick: () => toast('Notiz bearbeiten') },
        { label: 'Verwendungszweck', value: 'Rechnung 2026-1204, Kundennummer 40 118 233, Projekt Nord', stack: true },
      ]}
    />
  );
}
```

## When to use

- The facts on a detail page, under its `Hero`: `KeyValue items`.
- A value the person may change in place: `edit: true` with `onClick` (opens a sheet or a field).
- A value that leads to its own page: `href` (a chevron at the end).
- A long value (an address, a reference, a sentence): `stack: true`, label above, value below.
- Facts in a narrow panel or an inspector: `dense`.

## When not to use

- A list of several things, each with its own title: `Group` with `Row`s.
- A form to fill in: `Field`, `Select` and friends in a form; `KeyValue edit` is for one value at a time.
- Figures that compare at a glance: `StatBand`.
- Many rows of the same columns: `Table`.

**Example: Dense facts in a panel.** dense rows are 44 high with a 14 label, for a narrow column or a panel beside a stage.

```tsx
import { KeyValue } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-pane">
      <KeyValue
        dense
        label="Stromkreis"
        items={[
          { label: 'Stromkreis', value: 'F12' },
          { label: 'Kabel', value: 'NYM 3×1.5' },
          { label: 'Raum', value: 'Küche Ost' },
          { label: 'Gerät', value: 'Kühlschrank' },
        ]}
      />
    </div>
  );
}
```

## Rules

- MUST `key-value.one-thing` All rows describe the one thing the page or panel shows; a list of things is a `Group`.
- MUST `key-value.stack-long` A value that would wrap beside its label (more than a few words) takes `stack: true`.
- MUST `key-value.edit-action` `edit: true` only together with `onClick` or `href`; without one the pen does not show and the row does nothing.
- SHOULD `key-value.amount` Money in a value is an `Amount`, a state a `Status`; not a hand-written string.
- SHOULD `key-value.label` Give the box a `label` (or a `SectionHead` above it) when the page has more than one.
- NEVER `key-value.empty` No row with an empty value or a dash placeholder: leave the row out.

## Do and don't

**Do:** The long value stands under its label and reads as one line of text.

```tsx
import { KeyValue } from './foundation/Design.js';

export default function Example() {
  return (
    <KeyValue items={[
      { label: 'Leitung', value: 'Anna Muster' },
      { label: 'Ziel', value: 'Neue Startseite, Shop und Hilfe in einem Auftritt bis Ende Januar', stack: true },
    ]} />
  );
}
```

**Don't:** The long value wraps in a narrow column beside its label.

```tsx
import { KeyValue } from './foundation/Design.js';

export default function Example() {
  return (
    <KeyValue items={[
      { label: 'Leitung', value: 'Anna Muster' },
      { label: 'Ziel', value: 'Neue Startseite, Shop und Hilfe in einem Auftritt bis Ende Januar' },
    ]} />
  );
}
```

## Accessibility

- With `label` the box is `role="group"` with that name.
- A row with `onClick` is a `<button>`, with `href` an `<a>`; its name is label and value read together. The chevron or pen is decorative: say in the label what the row changes, if the value alone does not.
- Plain rows are not focusable.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves to the next row that edits or opens |
| Enter | Opens a link row or presses an edit row |
| Space | Presses an edit row |

## Content

- Label: a noun, sentence case, no colon ("Fällig", "Absender").
- Value: the fact itself, without repeating the label ("4. Januar 2027", not "Fällig am 4. Januar 2027").
- Dates in full where there is room, amounts with their currency code (`CHF 142.30`).

## Props

### KeyValue

`dense`: rows 44 high (the target) with a 14 label, for facts in a panel or a narrow column.

German search terms: Fakten, Eigenschaften, Details, Angaben, Schlüssel, Wert, Liste.

| Prop | Type | Default | Description |
|---|---|---|---|
| `items` (required) | `KeyValueItem[]` |  |  |
| `label` | `string` |  |  |
| `dense` | `boolean` |  |  |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Changes

- v1.24.0: `Segment options[].icon` (F27, an icon over the word with `stacked`), `TextAction wrap`, `KeyValue dense` (F25).
- v1.24.0: haus: knob buttons and `.ds-switch` markup → `SwitchButton`; `.detail`, `.cab-panel`, `.h3d-float` → `Stage`, `StageControls`, `Inspector`, `Segment floating`; own `StatBand`, `TextAction` and `KeyValue` overrides → `StatBand inline`, `TextAction wrap`, `KeyValue dense`.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [List](https://platform-upstream.github.io/app-foundation/components/list.md)
- [Hero](https://platform-upstream.github.io/app-foundation/components/hero.md)
- [Section head](https://platform-upstream.github.io/app-foundation/components/section-head.md)
- [Amount and trend](https://platform-upstream.github.io/app-foundation/components/amount.md)
