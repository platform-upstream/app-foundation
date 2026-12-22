# Field

> A labelled text input with help or error text, an optional unit and an end button.

Source: https://platform-upstream.github.io/app-foundation/components/field/

Status: Stable · since v1.23.0 · last changed v1.48.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Field, NumberField, FieldRow, TextArea, AddField } from './foundation/Design.js';
```

A `Field` is a native `<input>` in the field frame: the label above, the input 44 high on touch and 36 with a
mouse (`--ds-field-height`, from `--ds-control-lg`; a `compact` button's height), then a help text or an error. `unit` sits inside the field's end, `action`
puts a compact button on the same line. `TextArea` is the same frame around a `<textarea>`.
`NumberField` is a `Field` for amounts and numbers: text with `inputMode="decimal"`, read with
`parseNumber` (de-CH: comma, point, apostrophe; never a separator dropped in silence), shown in
de-CH on blur with at least `decimals` places; text it cannot read stays with `invalidText`.
Neither checks a range: `Field type="number"` is a text input too (since v1.32) and drops `min`,
`max` and `step`, and `NumberField` takes none. Nothing clamps the value; the app checks its bounds.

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

- Short text a person types: a name, a mail address, an IBAN. A date is a [`DatePicker`](https://platform-upstream.github.io/app-foundation/components/date-picker.md).
- Money: [`AmountField`](https://platform-upstream.github.io/app-foundation/components/amount-field.md) (sign, currency). Another number (%, kg, a count): `NumberField` with `value: number | null` and `decimals`.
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
- NEVER `field.no-number` No `type="number"`: it loses the decimal comma on a German iPhone. Amounts take `AmountField`, other numbers `NumberField` (`parseNumber` from `design-core` only where no field takes the text) (ESLint `no-number-input`). A `Field type="number"` already renders as such a text field.
- MUST `field.label` Every field has a visible `label`; a placeholder only shows an example ("z. B. Stromrechnung"), never the label or an instruction.
- MUST `field.error` A wrong value shows `error` under the field with what to do ("Die Prüfziffer stimmt nicht."); the field gets `aria-invalid` and the error replaces the help.
- MUST `field.row` Fields side by side stand in a `FieldRow`, never in an own flex box or grid.
- MUST `field.range` A number with bounds (1 to 14 days, at most 100 %) is checked by the app: `error` under the field while it is out of range ("Höchstens 14 Tage."), and the save clamps or refuses it. `min`, `max` and `step` on `Field type="number"` do nothing (no browser check, no spinner, no clamping); a small count in steps takes `Stepper`, which stops at `min` and `max`.
- SHOULD `field.unit` A unit (CHF, %, kg) goes in `unit`, not in the label or the value.
- SHOULD `field.keyboard` Give the right keyboard and autofill: `type="email"`, `type="tel"`, `inputMode="numeric"` for digits, `autoComplete`, `enterKeyHint`.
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
import { DateField } from './foundation/DesignForm.js';

export default function Example() {
  return (
    <div className="ds-stack">
      <FieldRow>
        <NumberField label="Betrag" unit="CHF" decimals={2} value={84.6} onChange={() => undefined} />
        <DateField label="Datum" value="2026-12-06" onChange={() => undefined} />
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
- `unit` is read after the label (`aria-describedby`); when the unit matters, name it in the label too ("Sollzins in %").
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
| 2 | Input: 44 on touch, 36 with a mouse (a compact button); the border thickens on focus and turns red on error | `.ds-field__control` | – |
| 3 | Help: One short line under the field | `.ds-field__help` | `margin`: `--ds-space-6`, `margin`: `--ds-space-0`, `font-size`: `--ds-type-14`, `color`: `--ds-color-text-muted` |
| 4 | Error: Replaces the help: what is wrong and what to do | `.ds-field__error` | `gap`: `--ds-space-6`, `margin`: `--ds-space-6`, `margin`: `--ds-space-0`, `font-size`: `--ds-type-14`, `font-weight`: `--ds-weight-medium`, `color`: `--ds-color-text-negative` |
| 5 | End button: Optional compact button on the field's line | `.ds-field__action` | – |

Component tokens:

- `--ds-field-height` = `44px`
- `--ds-field-area` = `112px`

## Props

### Field

A native input in the field frame: label, input, help or error, `unit`, `action`. With `type="number"` it is a text input with the decimal keypad (since v1.32): `min`, `max` and `step` are dropped, so nothing checks or clamps the range. An app with bounds checks them itself (an `error` while out of range, clamp or refuse on save), or takes `Stepper` (stops at `min`/`max`) or `Slider`. Prefer `NumberField` for numbers.

German search terms: Eingabe, Eingabefeld, Textfeld, Formularfeld, Uhrzeit, Name, E-Mail, eingeben, eintippen, ausfüllen, Formular.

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

A number or amount field: a text input with the decimal keypad, never the native number input. It reads de-CH and de-DE input alike, shows the number grouped once the field is left ("12’500.50") and keeps what is typed while it is typed. A number in, a number out. It takes no `min`/`max`/`step` and never clamps: the app checks a range (an `error`) itself.

German search terms: Zahl, Zahlenfeld, Dezimalzahl, Komma, Menge, Prozent, Zahl eingeben, eingeben.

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
| `grouping` | `boolean` | `true` | Group the thousands once the field is left (default true); false for years and codes ("1985", not "1’985"). |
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

A labelled text field of several lines with help or error text, as `Field` for one line.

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
| `label` (required) | `ReactNode` |  | The field's label (also its accessible name). |
| `addLabel` (required) | `string` |  | The Add button's word ("Hinzufügen"). |
| `onAdd` (required) | `(text: string) => void \| Promise<void>` |  | Called with the trimmed text on Enter or the button; a rejected promise keeps (or brings back) the text. |
| `placeholder` | `string` |  | A muted example in the empty field ("Milch, Brot …"). |
| `value` | `string` |  | The draft text (controlled, with `onChange`); default: the field keeps its own. |
| `onChange` | `(text: string) => void` |  | Called with the draft on every keystroke and when the field empties. |
| `optimistic` | `boolean` |  | Empties at once and takes the next entry while `onAdd` runs; without it the button shows busy until it is done. |
| `hideLabel` | `boolean` |  | The label only for screen readers (a list with its own heading). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Changes

- v1.44.2: `Field type="number"` does not check or clamp `min`, `max` or `step`, and has not since v1.32 (it became a text input with the decimal keypad; that entry said the attributes are no longer on the element).
- v1.37.0: `NumberField grouping={false}`: no thousands mark once left (years, codes: "1985"); `formatNumberInput(…, { grouping })`.
- v1.37.0: `NumberField` sets `setCustomValidity` while its text is no number: a plain `<form>` without `noValidate` now stops at it with the browser's bubble (use `Form`).
- v1.32.0: `Field type="number"` renders `type="text"` with `inputmode="decimal"` (the app's `inputMode` wins).

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Amount field](https://platform-upstream.github.io/app-foundation/components/amount-field.md)
- [Date picker](https://platform-upstream.github.io/app-foundation/components/date-picker.md)
- [Form](https://platform-upstream.github.io/app-foundation/components/form.md)
- [Select](https://platform-upstream.github.io/app-foundation/components/select.md)
- [Stepper](https://platform-upstream.github.io/app-foundation/components/stepper.md)
- [Slider](https://platform-upstream.github.io/app-foundation/components/slider.md)
- [Search](https://platform-upstream.github.io/app-foundation/components/search.md)
- [Button](https://platform-upstream.github.io/app-foundation/components/button.md)
- [Forms](https://platform-upstream.github.io/app-foundation/patterns/forms.md)
- [Numbers](https://platform-upstream.github.io/app-foundation/content/numbers.md)
