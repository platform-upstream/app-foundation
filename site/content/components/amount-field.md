---
title: Amount field
group: Inputs
summary: A money amount typed on the decimal keypad with every keyboard's mark, shown as 1’234.50, with an optional sign button (expense or income), a currency switch and a large variant for the top of a booking.
components: [AmountField]
classes: [.ds-amountfield, .ds-amountfield--large]
related: [components/field, components/form, components/date-picker, content/numbers, patterns/forms]
---

`AmountField` takes money. It reads what people type on any keyboard ("1234,50", "1.234,50",
"1'234.50", a pasted "CHF 1'234.50") with `parseNumber` and shows it as 1’234.50 once left. A
number goes in and a number comes out: `value` is `number | null`, and `onChange` fires on every
keystroke that is an amount, so Enter saves what is shown. Text it cannot read stays as typed,
with the reason under it, and it blocks a surrounding [`Form`](../form/).

<!-- example: amount-field/signed -->

## When to use

- Every amount of money: a booking, a price, a budget, a refund.
- `signed`: the sign matters (an expense or an income). The −/+ button sets it; a typed or pasted minus (`-`, `−`, `–`) sets it too and is never dropped.
- `currencies`: an amount may be in more than one currency; the unit becomes a button that switches to the next one.
- `large`: the amount is the point of the sheet (a new booking, a transfer). Once per screen.

## When not to use

- A quantity, a percentage or a number without money: `NumberField` (same parser, a unit, no sign button).
- A count changed in small steps: `Stepper`.
- Showing an amount: `Amount`.

<!-- example: amount-field/plain -->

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
| `-` `−` `–` `+` at the start | Set the sign (signed fields) |

## Content

- The label names what the amount is ("Betrag", "Rückerstattung"), never "CHF".
- The help gives an example with the de-CH format: "Komma oder Punkt, z. B. 1234,50".
- Errors say what to do: "Höchstens zwei Nachkommastellen.", "Meinst du 1’234? …".
