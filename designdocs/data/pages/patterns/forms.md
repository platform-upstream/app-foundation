# Forms

> Labels on top, help and errors at the field, one control height, money in an AmountField, other numbers in a NumberField, dates in a DatePicker, save in the page head on a desktop and in the action bar on a phone.

Source: https://platform-upstream.github.io/app-foundation/patterns/forms/

A form is a column of labelled fields, the module's controls and one main action. Everything a
person types or picks goes through `Field`, `TextArea`, `Select`/`SelectField`, `Stepper`,
`Slider`, `Segment`, `ChoiceCards` or a `Row check/toggle`; no raw inputs.

**Example: A form column.** Labels on top, fields side by side in a FieldRow, the amount in a NumberField, the date in a DatePicker, the actions in a ButtonRow at the end.

```tsx
import { useState } from 'react';
import { Button, ButtonRow, Field, FieldRow, NumberField, TextArea } from './foundation/Design.js';
import { DatePicker } from './foundation/DesignForm.js';

export default function Example() {
  const [name, setName] = useState('Stromrechnung');
  const [amount, setAmount] = useState<number | null>(1240.5);
  const [date, setDate] = useState<string | null>('2026-12-06');
  const [note, setNote] = useState('');
  return (
    <div className="ds-stack">
      <FieldRow>
        <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
        <NumberField label="Betrag" value={amount} onChange={setAmount} decimals={2} unit="CHF" help="Komma oder Punkt, beides geht." invalidText="Bitte einen Betrag eingeben." />
      </FieldRow>
      <FieldRow>
        <DatePicker label="Fällig am" value={date} onChange={setDate} />
        <Field label="Referenz" placeholder="z. B. 2026-118" />
      </FieldRow>
      <TextArea label="Notiz" value={note} onChange={(e) => setNote(e.target.value)} rows={3} />
      <ButtonRow>
        <Button>Abbrechen</Button>
        <Button variant="primary" icon="check">Speichern</Button>
      </ButtonRow>
    </div>
  );
}
```

## Layout

- Labels sit above their field, help under it, both left-aligned. Placeholders show an example
  ("z. B. Stromrechnung"), never the label.
- `FieldRow` puts fields side by side: columns from `--ds-fieldrow-min` (220), one under the
  other below that. Label, field and help each sit on their own grid line, so the fields of a
  row share their top edge and a help text under one of them moves nothing beside it.
- Every field on a page has the same height (`--ds-control-lg`: 44 on touch, 36 with a mouse):
  text, amount, date and select. Segment, search and a `compact` button share it; a default
  button is 50 on a phone (the form's main action) and comes to 44 from 900 and in a page head.
- On a desktop the form stands in `.ds-form-col` (760 from the content edge); a form never
  stretches across a 1440 screen.
- Long forms are sections: a `SectionHead` per group, at most a sentence of help behind an
  `InfoTip`.

## Amounts, counts and dates

- Money takes `AmountField` (sign, currency), other numbers `NumberField`: `value` is a `number | null`, the decimal keypad
  opens, every way of typing is read (`1’240.50`, `1240,50`, `1.240,50`) and the number is shown
  in de-CH once the field is left (`decimals={2}` for an amount). Never write an own parser and
  never `type="number"` (it loses the decimal comma on a German iPhone and accepts `e`).
- The unit sits inside the field's end (`unit="CHF"`, `unit="%"`).
- Small whole counts with a unit (months, portions, people) take a `Stepper` that writes the value
  with its unit ("12 Mt.", "3 Portionen").
- A date takes a `DatePicker`: segments typed on the digit keypad, the calendar in a sheet on a
  phone, the value as `YYYY-MM-DD` (`"2026-12-06"`); `min`/`max` are checked as typed, in German.
  A `Form` shows every error under its field and focuses the first one.

**Example: A count with a unit.** Months, portions or people take a Stepper at the row's end; the value is written with its unit.

```tsx
import { useState } from 'react';
import { Group, Row, Stepper } from './foundation/Design.js';

export default function Example() {
  const [months, setMonths] = useState(12);
  return (
    <Group>
      <Row
        title="Laufzeit"
        subtitle="Monatliche Rate"
        end={<Stepper label="Laufzeit" value={months} min={1} max={60} onChange={setMonths} less="Ein Monat weniger" more="Ein Monat mehr" text={(v) => `${v} Mt.`} />}
      />
    </Group>
  );
}
```

## Errors

Validate when the person leaves a field or presses Save, not on every keystroke. The error
stands under its field as a sentence that says what to do ("Bitte einen Betrag eingeben."); the
field gets `aria-invalid` and the message is linked to it. A failed save also reports with a
toast ("Bitte die markierten Felder prüfen."). Server errors become a sentence in the app's
language with the way out, never the raw text.

**Do:** The error stands under the field it belongs to and says what to enter.

```tsx
import { Field, FieldRow, NumberField } from './foundation/Design.js';

export default function Example() {
  return (
    <FieldRow>
      <Field label="Name" defaultValue="Projekt Nord" />
      <NumberField label="Betrag" value={null} onChange={() => undefined} decimals={2} unit="CHF" error="Bitte einen Betrag eingeben." />
    </FieldRow>
  );
}
```

**Don't:** A banner above the form says something is wrong but not where; the person searches.

```tsx
import { Banner, Field, FieldRow, NumberField } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-stack">
      <Banner tone="negative" icon="alert">Das Formular enthält Fehler.</Banner>
      <FieldRow>
        <Field label="Name" defaultValue="Projekt Nord" />
        <NumberField label="Betrag" value={null} onChange={() => undefined} decimals={2} unit="CHF" />
      </FieldRow>
    </div>
  );
}
```

## Actions

- One filled main action per form. A form's actions stand in a `ButtonRow`: on a phone they share
  the width, from the tablet on they are as wide as their words, at the end.
- Desktop: Save sits in the page head (or the form's `ButtonRow` at its end).
- Phone: Save sits in an `ActionBar phoneOnly`, rendered by the page into the shell's footer slot
  (`<PageFooter><ActionBar phoneOnly>…</ActionBar></PageFooter>`), above the tab bar and clear of
  the keyboard. The handlers stay in the page.
- While saving, the button shows `busy`; afterwards a toast confirms ("Gespeichert", with undo
  where it makes sense) and the page stays where it was.
- A form in a sheet follows the sheet rules: the × cancels, so no second "Abbrechen" on a phone.

## Rules

- MUST `forms.labels-on-top` Give every field a visible label above it; a placeholder is an example, never the label.
- MUST `forms.error-at-field` Show an error under its field as a sentence with the way out (`error` prop), not only in a banner or toast.
- MUST `forms.one-height` Keep every field, select, segment and search of a page at one control height (`--ds-control-lg`) and buttons at the size the module gives them; never set a control's height of your own.
- MUST `forms.decimal` Take money with [`AmountField`](https://platform-upstream.github.io/app-foundation/components/amount-field.md) and other numbers with `NumberField` (`value: number | null`, `decimals`); never an own parser.
- SHOULD `forms.date` Take a date with [`DatePicker`](https://platform-upstream.github.io/app-foundation/components/date-picker.md) (or `DateField` without calendar, `DateRangePicker` for a period; value `YYYY-MM-DD`), not `<Field type="date">` and not a typed text with a format hint.
- MUST `forms.save-place` Put Save in the page head on a desktop and in an `ActionBar phoneOnly` on a phone.
- SHOULD `forms.field-row` Put related short fields side by side in a `FieldRow`, not in an own grid.
- SHOULD `forms.stepper` Use a `Stepper` for small whole counts with a unit (months, portions, people).
- SHOULD `forms.form-col` Keep a desktop form in `.ds-form-col`.
- NEVER `forms.no-number` No `type="number"` inputs.

## Related

- [Field](https://platform-upstream.github.io/app-foundation/components/field.md)
- [Select](https://platform-upstream.github.io/app-foundation/components/select.md)
- [Stepper](https://platform-upstream.github.io/app-foundation/components/stepper.md)
- [Button](https://platform-upstream.github.io/app-foundation/components/button.md)
- [Sheets](https://platform-upstream.github.io/app-foundation/patterns/sheets.md)
- [Validation](https://platform-upstream.github.io/app-foundation/patterns/validation.md)
- [Numbers](https://platform-upstream.github.io/app-foundation/content/numbers.md)
