---
title: Field
group: Inputs
summary: A labelled text input with help or error text, an optional unit and an end button.
blurb: A text input with its label on top.
components: [Field, NumberField, FieldRow, TextArea, AddField]
classes: [.ds-field, .ds-fieldrow, .ds-input]
related: [components/amount-field, components/date-picker, components/form, components/select, components/stepper, components/slider, components/search, components/button, patterns/forms, content/numbers]
---

A `Field` is a native `<input>` in the field frame: the label above, the input 44 high on touch and 36 with a
mouse (`--ds-field-height`, from `--ds-control-lg`; a `compact` button's height), then a help text or an error. `unit` sits inside the field's end, `action`
puts a compact button on the same line. `TextArea` is the same frame around a `<textarea>`.
`NumberField` is a `Field` for amounts and numbers: text with `inputMode="decimal"`, read with
`parseNumber` (de-CH: comma, point, apostrophe; never a separator dropped in silence), shown in
de-CH on blur with at least `decimals` places; text it cannot read stays with `invalidText`.
Neither checks a range: `Field type="number"` is a text input too (since v1.32) and drops `min`,
`max` and `step`, and `NumberField` takes none. Nothing clamps the value; the app checks its bounds.

<!-- example: field/states -->

## When to use

- Short text a person types: a name, a mail address, an IBAN. A date is a [`DatePicker`](../date-picker/).
- Money: [`AmountField`](../amount-field/) (sign, currency). Another number (%, kg, a count): `NumberField` with `value: number | null` and `decimals`.
- Fields side by side (amount and date, first and last name): `FieldRow`. On a phone they stand one under the other; from `--ds-fieldrow-min` (220) a field they share a line and their top edge.
- Longer text (a note, a description): `TextArea` with `rows`.
- Adding entries to a list one by one (a shopping item, a tag): `AddField`. Enter or the button adds the trimmed text and empties the field.

## When not to use

- A choice from a fixed list: `Select` (short, native) or `SelectField` with a `ListSheet`.
- A count changed in small steps (portions, people): `Stepper`.
- A value on a range where the exact number matters less than the position: `Slider`.
- Searching or filtering a list: `Search`.
- An on/off answer: `Row toggle` or `SwitchButton`; one of a few answers: `Segment` or `Group choice`.

<!-- example: field/amount -->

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

::: do field/do-decimal
`NumberField` opens the number keypad with the comma and reads "1’240,50" and "1240.50" alike; the app gets a number.
:::

::: dont field/dont-number
`type="number"` with a Swiss amount: the browser drops the value, shows spin arrows, and the iPhone keypad has no usable comma.
:::

<!-- example: field/row -->

<!-- example: field/add -->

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
