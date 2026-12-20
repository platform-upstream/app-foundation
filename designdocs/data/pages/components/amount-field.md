# Amount field

> A money amount typed on the decimal keypad, with an optional sign button and currency switch.

Source: https://platform-upstream.github.io/app-foundation/components/amount-field/

Status: Stable · since v1.37.0 · last changed v1.44.3 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { AmountField } from './foundation/Design.js';
```

`AmountField` takes money. It reads what people type on any keyboard ("1234,50", "1.234,50",
"1'234.50", a pasted "CHF 1'234.50") with `parseNumber` and shows it as 1’234.50 once left. A
number goes in and a number comes out: `value` is `number | null`, and `onChange` fires on every
keystroke that is an amount, so Enter saves what is shown. Text it cannot read stays as typed,
with the reason under it, and it blocks a surrounding [`Form`](https://platform-upstream.github.io/app-foundation/components/form.md).

**Example: A signed amount with currency.** The −/+ button says expense or income; a typed minus sets it. The currency button switches between CHF and EUR. "12,345" asks back, "12,3456" is an error, the text stays.

```tsx
import { useState } from 'react';
import { AmountField } from './foundation/Design.js';

export default function Example() {
  const [amount, setAmount] = useState<number | null>(-84.6);
  const [currency, setCurrency] = useState('CHF');
  return (
    <AmountField
      large
      signed
      label="Betrag"
      value={amount}
      onChange={setAmount}
      currency={currency}
      currencies={['CHF', 'EUR']}
      onCurrencyChange={setCurrency}
      help="Komma oder Punkt, z. B. 1234,50"
    />
  );
}
```

## When to use

- Every amount of money: a booking, a price, a budget, a refund.
- `signed`: the sign matters (an expense or an income). The −/+ button sets it; a typed or pasted minus (`-`, `−`, `–`) sets it too and is never dropped.
- `currencies`: an amount may be in more than one currency; the unit becomes a button that switches to the next one.
- `large`: the amount is the point of the sheet (a new booking, a transfer). Once per screen.

## When not to use

- A quantity, a percentage or a number without money: `NumberField` (same parser, a unit, no sign button).
- A count changed in small steps: `Stepper`.
- Showing an amount: `Amount`.

**Example: An amount in a form row.** Without sign and in the field's normal size, beside a date.

```tsx
import { useState } from 'react';
import { AmountField, FieldRow } from './foundation/Design.js';
import { DatePicker } from './foundation/DesignForm.js';

export default function Example() {
  const [amount, setAmount] = useState<number | null>(null);
  const [date, setDate] = useState<string | null>('2026-12-06');
  return (
    <FieldRow>
      <AmountField label="Rückerstattung" currency="CHF" value={amount} onChange={setAmount} placeholder="0.00" />
      <DatePicker label="Datum" value={date} onChange={setDate} />
    </FieldRow>
  );
}
```

## Rules

- MUST `amount.field` Money is typed in `AmountField` (or `NumberField` for other numbers); never `type="number"`, never an own parser (ESLint `no-number-input`).
- MUST `amount.no-silent-change` Text that is no amount stays as typed with its error and blocks the form; the field never rounds, never drops a separator and never falls back to the old value.
- MUST `amount.sign` With `signed`, an expense is a negative `value`; the sign follows the value (a reset shows the reset's sign), never a separate flag.
- SHOULD `amount.ask-back` "1.234" or "12,345" (one mark and three digits) asks back ("Meinst du 1’234?") instead of guessing.
- SHOULD `amount.large-once` At most one `large` amount per screen, at its top.

## Accessibility

- The input is a text field with `inputMode="decimal"` named by the label; the currency and, with `signed`, the sign are read with it (`aria-describedby`).
- The sign button is named by its state and what it does ("Ausgabe, zu Einnahme wechseln"); the currency button names the currency ("Währung CHF, wechseln").
- An error sets `aria-invalid` and replaces the help; the field's own check (`setCustomValidity`) is what a `Form` counts.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves to the sign button, the input, then the currency button |
| Enter | Takes the typed amount and submits the form |
| -, −, –, + | At the start: set the sign (signed fields) |

## Content

- The label names what the amount is ("Betrag", "Rückerstattung"), never "CHF".
- The help gives an example with the de-CH format: "Komma oder Punkt, z. B. 1234,50".
- Errors say what to do: "Höchstens zwei Nachkommastellen.", "Meinst du 1’234? …".

## Props

### AmountField

An amount: the decimal keypad, every keyboard's mark ("1234,50", "1.234,50", "1'234.50", pasted "CHF 1'234.50"), shown as 1’234.50 once left. Consistent with NumberField: a number in, a number out, the typed text kept while it is no amount.

German search terms: Betrag, Betrag eingeben, eingeben, Geldbetrag, Preis, Währung, Franken, Euro, Ausgabe, Einnahme, Vorzeichen, Minus.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `ReactNode` |  | The visible label above the field (also its accessible name); never only a placeholder. |
| `value` (required) | `number \| null` |  | The amount, null while the field is empty. With `signed` an expense is negative. |
| `onChange` (required) | `(value: number \| null) => void` |  | Every typed text that is an amount (at once, not on blur: Enter saves what is shown), null when emptied. Text that is no amount is not passed on; the field shows why and blocks the form. |
| `help` | `ReactNode` |  | A sentence under the field that helps to fill it ("Komma oder Punkt, beides geht."). |
| `error` | `ReactNode` |  | The error under the field, a sentence with the way out ("Bitte einen Betrag eingeben."); it replaces the help, marks the field invalid and is linked to it (aria-describedby). |
| `className` | `string` |  | Classes on the field's frame (its width in a layout); never a look of its own. |
| `currency` | `string` |  | The currency or unit shown at the number ("CHF", "€", "%"). |
| `currencies` | `readonly string[]` |  | Several currencies: the unit becomes a button that switches to the next one. |
| `onCurrencyChange` | `(code: string) => void` |  | Called with the next currency when the unit button is pressed (with `currencies`). |
| `signed` | `boolean` |  | A −/+ button before the number: an expense or an income. A typed minus (also − or –) sets it, a typed plus too; the sign follows the value (a reset shows the reset's sign). |
| `large` | `boolean` |  | Large and centred, the currency right at the number (the top of a booking sheet). |
| `decimals` | `number` | `2` | Fraction digits allowed and shown (default 2); more is an error, never rounded. |
| `locale` | `string` | `'de-CH'` | The locale the amount is shown in once left (default de-CH, "1’234.50"); every keyboard's mark is read. |
| `name` | `string` |  | The input's name: a Form's errors by name reach it. |
| `id` | `string` |  | The element's id (a label elsewhere, aria-controls, tests). |
| `placeholder` | `string` |  | The muted text in the empty field; default 0 in the field's format ("0.00"). |
| `disabled` | `boolean` |  | Shows the amount but cannot be edited. |
| `required` | `boolean` |  | An empty field blocks the form's submit. |
| `autoFocus` | `boolean` |  | Takes the focus when it appears (the top of a booking sheet). |
| `onBlur` | `() => void` |  | Called when the field is left. |
| `onValidityChange` | `(error: string \| null) => void` |  | The field's own error while its text is no amount (null when it is again). |
| `text` | `Partial<FormText>` |  | This field's own words over the FormTextProvider's (errors, the sign button). |

## Changes

- v1.44.3: `AmountField` large: the currency button spans the field's height (was 22 px with a mouse).
- v1.37.0: `AmountField` shows a stored value with more fraction digits than `decimals` as it is and without an error until the person edits it (never rounded).

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Field](https://platform-upstream.github.io/app-foundation/components/field.md)
- [Form](https://platform-upstream.github.io/app-foundation/components/form.md)
- [Date picker](https://platform-upstream.github.io/app-foundation/components/date-picker.md)
- [Numbers](https://platform-upstream.github.io/app-foundation/content/numbers.md)
- [Forms](https://platform-upstream.github.io/app-foundation/patterns/forms.md)
