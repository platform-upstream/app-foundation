# Field

> A text input with its label on top, help or error under it, an optional unit and an end button; NumberField takes amounts and numbers, FieldRow puts fields side by side, TextArea takes longer text, AddField adds entries to a list.

Source: https://platform-upstream.github.io/app-foundation/components/field/

Status: Stable · since v1.23.0 · last changed v1.34.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Field, NumberField, FieldRow, TextArea, AddField } from './foundation/Design.js';
```

A `Field` is a native `<input>` in the field frame: the label above, the input as high as a button
(`--ds-control-lg`), then a help text or an error. `unit` sits inside the field's end, `action`
puts a compact button on the same line. `TextArea` is the same frame around a `<textarea>`.
`NumberField` is a `Field` for amounts and numbers: text with `inputMode="decimal"`, read with
`parseNumber` (de-CH: comma, point, apostrophe; never a separator dropped in silence), shown in
de-CH on blur with at least `decimals` places; text it cannot read stays with `invalidText`.

**Example: Label, help, error and end button.** Help under the field; an error replaces it and marks the field invalid. action puts a compact button on the field's line.

```tsx
import { useState } from 'react';
import { Button, Field } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

export default function Example() {
  const [name, setName] = useState('');
  return (
    <div className="ds-stack">
      <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Stromrechnung" help="Erscheint in der Liste." autoComplete="off" />
      <Field label="IBAN" defaultValue="CH00" error="Die Prüfziffer stimmt nicht." />
      <Field label="Gutschein" placeholder="Code" action={<Button size="compact" onClick={() => toast('Gutschein geprüft')}>Prüfen</Button>} />
    </div>
  );
}
```

## When to use

- Short text a person types: a name, a mail address, an IBAN, a date.
- An amount or a number (CHF, %, kg): `NumberField` with `value: number | null` and `decimals`.
- Fields side by side (amount and date, first and last name): `FieldRow`. On a phone they stand one under the other; from `--ds-fieldrow-min` (220) a field they share a line and their top edge.
- Longer text (a note, a description): `TextArea` with `rows`.
- Adding entries to a list one by one (a shopping item, a tag): `AddField`. Enter or the button adds the trimmed text and empties the field.

## When not to use

- A choice from a fixed list: `Select` (short, native) or `SelectField` with a `ListSheet`.
- A count changed in small steps (portions, people): `Stepper`.
- A value on a range where the exact number matters less than the position: `Slider`.
- Searching or filtering a list: `Search`.
- An on/off answer: `Row toggle` or `SwitchButton`; one of a few answers: `Segment` or `Group choice`.

**Example: Amount with NumberField.** A number in, a number out: "1’240,50", "1'240.50" and "1240.5" read alike; on blur the field shows 1’240.50.

```tsx
import { useState } from 'react';
import { NumberField } from './foundation/Design.js';

export default function Example() {
  const [amount, setAmount] = useState<number | null>(1240.5);
  return (
    <NumberField
      label="Betrag"
      unit="CHF"
      decimals={2}
      value={amount}
      onChange={setAmount}
      invalidText="Bitte einen Betrag wie 1’240.50 angeben."
    />
  );
}
```

## Rules

- MUST `field.kit-only` Text inputs are `Field`, `TextArea`, `AddField`, `Search`, `Slider` or `Stepper`; never a raw `<input>` or `<textarea>` (ESLint `no-raw-input`, `no-raw-textarea`).
- NEVER `field.no-number` No `type="number"`: it loses the decimal comma on a German iPhone. Amounts and quantities take `NumberField` (`parseNumber` only where no field takes the text) from `design-core` (ESLint `no-number-input`). A `Field type="number"` already renders as such a text field.
- MUST `field.label` Every field has a visible `label`; a placeholder only shows an example ("z. B. Stromrechnung"), never the label or an instruction.
- MUST `field.error` A wrong value shows `error` under the field with what to do ("Die Prüfziffer stimmt nicht."); the field gets `aria-invalid` and the error replaces the help.
- MUST `field.row` Fields side by side stand in a `FieldRow`, never in an own flex box or grid.
- SHOULD `field.unit` A unit (CHF, %, kg) goes in `unit`, not in the label or the value.
- SHOULD `field.keyboard` Give the right keyboard and autofill: `type="email"`, `type="date"`, `inputMode="numeric"` for digits, `autoComplete`, `enterKeyHint`.
- SHOULD `field.add-optimistic` An `AddField` whose list saves in the background uses `optimistic`: it empties at once and takes the next entry while `onAdd` runs.

## Do and don't

**Do:** `NumberField` opens the number keypad with the comma and reads "1’240,50" and "1240.50" alike; the app gets a number.

```tsx
import { useState } from 'react';
import { NumberField } from './foundation/Design.js';

export default function Example() {
  const [amount, setAmount] = useState<number | null>(1240.5);
  return <NumberField label="Betrag" unit="CHF" decimals={2} value={amount} onChange={setAmount} />;
}
```

**Don't:** `type="number"` with a Swiss amount: the browser drops the value, shows spin arrows, and the iPhone keypad has no usable comma.

```tsx
import { Field } from './foundation/Design.js';

export default function Example() {
  return <Field label="Betrag" unit="CHF" type="number" placeholder="1’240,50" />;
}
```

**Example: FieldRow and TextArea.** Fields in a FieldRow share their top edge; a help text under one moves nothing. One under the other on a phone.

```tsx
import { Field, FieldRow, NumberField, TextArea } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-stack">
      <FieldRow>
        <NumberField label="Betrag" unit="CHF" decimals={2} value={84.6} onChange={() => undefined} />
        <Field label="Datum" type="date" defaultValue="2026-12-06" />
      </FieldRow>
      <FieldRow>
        <Field label="Vorname" defaultValue="Anna" autoComplete="given-name" />
        <Field label="Nachname" defaultValue="Muster" autoComplete="family-name" />
      </FieldRow>
      <TextArea label="Notiz" rows={4} placeholder="Was soll man später noch wissen?" />
    </div>
  );
}
```

**Example: AddField.** Enter or the button adds the trimmed text and empties the field; the button is off while the field is empty. optimistic takes the next entry at once.

```tsx
import { useState } from 'react';
import { AddField, Group, Row } from './foundation/Design.js';

export default function Example() {
  const [items, setItems] = useState(['Milch', 'Brot']);
  return (
    <div className="ds-stack">
      <AddField label="Einkauf" placeholder="Was fehlt?" addLabel="Hinzufügen" optimistic onAdd={(text) => setItems((xs) => [...xs, text])} />
      <Group>
        {items.map((item, i) => <Row key={`${item}-${i}`} title={item} />)}
      </Group>
    </div>
  );
}
```

## Accessibility

- The label is a `<label for>` tied to the input; `help` or `error` is linked with `aria-describedby`, so it is read after the label.
- `error` sets `aria-invalid` and shows an alert icon with the words; never mark an error by colour alone.
- `unit` is hidden from screen readers (`aria-hidden`); when the unit matters, name it in the label too ("Sollzins in %").
- `AddField` turns its button off while the field is empty and shows `busy` while `onAdd` runs (not with `optimistic`); `hideLabel` keeps the label for screen readers only, where a heading above already names the list.
- Every input attribute (`autoComplete`, `inputMode`, `enterKeyHint`, `required`) passes through to the `<input>`.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves to the next field or the field's end button |
| Enter | In an `AddField`: adds the entry; in a form: submits it when a `Button type="submit"` is there |

## Content

- Labels are nouns in sentence case without a colon: "Betrag", "Mail für die Quittung".
- A help text says what the field needs in one short sentence: "Tag, Monat und Jahr, z. B. 06.12.2026".
- An error says what is wrong and how to fix it, without blame: "Bitte eine Mailadresse mit @ angeben."
- Amounts show in de-CH (`1’240.50`); accept comma, point and apostrophe as the person types them.

## Anatomy and tokens

Marked on the example Label, help, error and end button. Values light / dark.

| # | Part | Element | Tokens it reads |
|---|---|---|---|
| 1 | Label: Always above the field, never a placeholder instead | `.ds-field__label` | `margin`: `--ds-space-0`, `margin`: `--ds-space-6`, `font-size`: `--ds-type-14`, `font-weight`: `--ds-weight-medium`, `color`: `--ds-color-text-muted` |
| 2 | Input: As high as a button; the border thickens on focus and turns red on error | `.ds-field__control` | – |
| 3 | Help: One short line under the field | `.ds-field__help` | `margin`: `--ds-space-6`, `margin`: `--ds-space-0`, `font-size`: `--ds-type-14`, `color`: `--ds-color-text-muted` |
| 4 | Error: Replaces the help: what is wrong and what to do | `.ds-field__error` | `gap`: `--ds-space-6`, `margin`: `--ds-space-6`, `margin`: `--ds-space-0`, `font-size`: `--ds-type-14`, `font-weight`: `--ds-weight-medium`, `color`: `--ds-color-text-negative` |
| 5 | End button: Optional compact button on the field's line | `.ds-field__action` | – |

Component tokens:

- `--ds-field-height` = `44px`
- `--ds-field-area` = `112px`

## Props

### Field

German search terms: Eingabe, Eingabefeld, Textfeld, Formularfeld, Datum, Datum wählen, Datumsfeld, Uhrzeit, Name, E-Mail, eingeben, eintippen, ausfüllen, Formular.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `ReactNode` |  | The visible label above the field (also its accessible name); never only a placeholder. |
| `help` | `ReactNode` |  | A sentence under the field that helps to fill it ("Komma oder Punkt, beides geht."). |
| `error` | `ReactNode` |  | The error under the field, a sentence with the way out ("Bitte einen Betrag eingeben."); it replaces the help, marks the field invalid and is linked to it (aria-describedby). |
| `className` | `string` |  | Classes on the field's frame (its width in a layout); never a look of its own. |
| `unit` | `ReactNode` |  | A unit inside the field's end (number fields: "CHF", "%"); read with the field. |
| `action` | `ReactNode` |  | A button at the field's end on the same line (Add, Search): a Button size="compact". |
| `locale` | `string` |  | `type="number"` only: the locale the typed text is read in (default de-CH). |

Also takes the native <input> attributes.

### NumberField

A number or amount field: a text input with the decimal keypad, never the native number input. It reads de-CH and de-DE input alike, shows the number grouped once the field is left ("12’500.50") and keeps what is typed while it is typed. A number in, a number out.

German search terms: Betrag, Zahl, Zahlenfeld, Dezimalzahl, Komma, Menge, Preis, Betrag eingeben, Zahl eingeben, eingeben.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `ReactNode` |  | The visible label above the field (also its accessible name); never only a placeholder. |
| `value` (required) | `number \| null` |  | The number, null when the field is empty. |
| `onChange` (required) | `(value: number \| null) => void` |  | Every typed text that is a number (null when emptied); text that is no number is not passed on: the value stays the last good one and the field shows `invalidText`. |
| `help` | `ReactNode` |  | A sentence under the field that helps to fill it ("Komma oder Punkt, beides geht."). |
| `error` | `ReactNode` |  | The error under the field, a sentence with the way out ("Bitte einen Betrag eingeben."); it replaces the help, marks the field invalid and is linked to it (aria-describedby). |
| `className` | `string` |  | Classes on the field's frame (its width in a layout); never a look of its own. |
| `unit` | `ReactNode` |  | The unit inside the field's end ("CHF", "%", "kg"); read with the field. |
| `action` | `ReactNode` |  | A compact button at the field's end on the same line. |
| `decimals` | `number` | `0` | Fraction digits shown at least once the field is left (2 for an amount: "12’500.50"). Typed digits beyond them stay: the field never rounds. |
| `locale` | `string` | `'de-CH'` | The locale the text is read and written in (default de-CH, "1’234.50"). Every keyboard's decimal mark is read: "1234,50", "1.234,50", "1'234.50" (`parseNumber`). |
| `integer` | `boolean` |  | Whole numbers only: the digit keypad, a decimal is no number. |
| `invalidText` | `ReactNode` |  | The error under the field while the text is no number ("Bitte eine Zahl eingeben."). |

Also takes the native <input> attributes.

### FieldRow

Fields side by side: the fields of a row share their top edge (label, field and help each on a row of their own), a help text under one moves nothing; one under the other on a phone.

German search terms: Felder, nebeneinander, Formular, Zeile, Von bis, Datum.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` (required) | `ReactNode` |  | The fields side by side (Field, NumberField, SelectField …); one under the other on a phone. |
| `className` | `string` |  | Classes on the row (its place in a layout). |

### TextArea

German search terms: Notiz, Kommentar, Beschreibung, mehrzeilig, Text, eingeben, schreiben.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `ReactNode` |  | The visible label above the field (also its accessible name); never only a placeholder. |
| `help` | `ReactNode` |  | A sentence under the field that helps to fill it ("Komma oder Punkt, beides geht."). |
| `error` | `ReactNode` |  | The error under the field, a sentence with the way out ("Bitte einen Betrag eingeben."); it replaces the help, marks the field invalid and is linked to it (aria-describedby). |
| `className` | `string` |  | Classes on the field's frame (its width in a layout); never a look of its own. |

Also takes the native <textarea> attributes.

### AddField

A field with an Add button on its line (a shopping item, a tag): Enter or the button adds the trimmed text and empties the field; the button is off while the field is empty. `value` and `onChange` make it controlled (a draft kept per list by the app). `optimistic`: the field empties at once and takes the next entry while `onAdd` runs; if it fails (rejects) the text comes back, unless something new was typed meanwhile.

German search terms: hinzufügen, Eintrag, Einkaufsliste, Tag, neu, eingeben.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `ReactNode` |  |  |
| `addLabel` (required) | `string` |  |  |
| `onAdd` (required) | `(text: string) => void \| Promise<void>` |  |  |
| `placeholder` | `string` |  |  |
| `value` | `string` |  |  |
| `onChange` | `(text: string) => void` |  |  |
| `optimistic` | `boolean` |  |  |
| `hideLabel` | `boolean` |  |  |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Changes

- v1.34.0: Every component has a status (`stable`, `beta`, `deprecated`), the release it came in (`since`) and the newest release whose notes name it (`changed`): in the page head, as a badge in the menu, in `components.json` and in the MCP tool `get_component` (Go: `designdocs.Component` gains the fields Status, Replacement, Since and Changed). `NumberField` and `HeadingLevel` are `beta`. New components without an entry in `site/content/component-status.yaml` count as new in the next release.
- v1.33.0: MCP (`cmd/design-mcp`, package `designdocs`): one synonym table for everyday words in English and German (`site/content/synonyms.yaml`: checkbox, Dropdown, modal, Fehlermeldung, spinner, Abstand, Fehler, Formulare, Zahlen, writing …) used by `search_components`, `get_tokens`, `get_guideline` and the docs search; several words score as a sum (any word may miss). `check_snippet` also reports a missing required prop (`IconButton` without `label`), an empty `label`/`aria-label`, two fields side by side in an own flex or grid box instead of `FieldRow`, and an unknown capitalised tag. Go: `designdocs.Contrast` gains `Text` and `On` (an "on" token against its own fill).
- v1.33.0: Docs: amounts and numbers take `NumberField` (rule `forms.decimal`), dates `<Field type="date">` (new rule `forms.date`); `components-index.json` and `synonyms.json` beside `components.json`.
- v1.32.0: `Field type="number"` renders `type="text"` with `inputmode="decimal"` (the app's `inputMode` wins). The app's `onChange`/`onBlur`/`onInput` get `e.target.value` as the plain number text ("1234.5" for "1'234.50", "1234,50" or "1.234,50"; "" when the text is no number), as a native number input gives it; the field keeps the typed text. `min`, `max` and `step` are no longer on the element (no browser check, no spinner, no wheel). Better: `NumberField` (below).
- v1.32.0: `NumberField` (Design.tsx): `value: number | null`, `onChange(number | null)`, `decimals` (shown at least, never rounded: 12500.5 with `decimals={2}` is "12’500.50"), `locale` (default de-CH), `integer`, `invalidText`, `unit`, `action`, the field frame. Text that is no number keeps the value at the last good one and shows `invalidText` with `aria-invalid`.
- v1.32.0: App side (no module change needed, only when you use them): forms whose options are `Row check` (struck through when checked, it is a task) use `Row select` or `toggle`; an app with `<input type="number">` of its own moves to `NumberField` or reads with `parseNumber`.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Select](https://platform-upstream.github.io/app-foundation/components/select.md)
- [Stepper](https://platform-upstream.github.io/app-foundation/components/stepper.md)
- [Slider](https://platform-upstream.github.io/app-foundation/components/slider.md)
- [Search](https://platform-upstream.github.io/app-foundation/components/search.md)
- [Button](https://platform-upstream.github.io/app-foundation/components/button.md)
- [Forms](https://platform-upstream.github.io/app-foundation/patterns/forms.md)
- [Numbers](https://platform-upstream.github.io/app-foundation/content/numbers.md)
