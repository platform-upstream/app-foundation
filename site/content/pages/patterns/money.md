---
title: Money
summary: Amounts as Amount in de-CH, with a real minus or a plus beside the colour, the currency once where it is the app's own, totals on the amount edge, and input in an AmountField with the currency in the field.
blurb: Amounts in de-CH, with a real minus.
order: 14
related: [components/amount, content/numbers, components/field, patterns/lists, components/stat-band]
---

Money is read, compared and added up. It is written one way everywhere: `Amount` for display,
`AmountField` for input, de-CH numbers (Content, Numbers).

<!-- example: patterns-money/list -->

## Showing amounts

- Every amount is an `Amount` (or `formatAmount` where a component takes text): `1’240.50`, a
  real minus `−84.60`, two decimals for money. Never `toFixed` or string concatenation.
- Spending is negative and plain; income is `signed` (`+6’200.00`) with `tone="positive"`.
  Colour never stands alone: the sign says it too, for people who do not see the colour and in
  print.
- The currency stands once where it is the app's own: in the section head's total or the page
  head, not on every row. A foreign amount shows the converted one and the original under it
  (`alt="−420.00 €"`).
- Figures end on the amount edge of the rows; sums and totals stand in the section head
  (`total`), in a `MonthHead`/`DayHead` or a `StatBand`, written the same way as the rows.
- A total is the sum of what is shown. When the list is filtered, the total sums the hits.

::: do patterns-money/do-sign
A minus for the expense, a plus and green for the refund.
:::

::: dont patterns-money/dont-colour
Only the colour tells the expense from the refund.
:::

## Entering amounts

<!-- example: patterns-money/input -->

- `AmountField` with the currency as `currency` inside the field's end (`currencies` to switch).
  It opens the decimal keypad and reads `84.6`, `84,60`, `1’240.50` and `1.240,50`; "12,345" asks
  back instead of guessing.
- The direction (spending or income) is the form's context, or `signed`: a −/+ button in the
  field that a typed minus sets too (never dropped).
- Where the currency can change, a `SelectField` beside the amount in a `FieldRow`; the field's
  `unit` follows it.
- Show the result as it will appear (a preview row or the list after saving), not a second
  formatted copy of the field.

## Rules

- MUST `money.amount` Show every amount with `Amount` or `formatAmount`: de-CH grouping, real minus, two decimals for money.
- MUST `money.sign-and-colour` Mark income and spending by sign as well as colour: a real minus for spending, `signed` with `tone="positive"` for income.
- MUST `money.input` Take amounts with `AmountField` (the currency as `currency`); the direction by the context or `signed`, never lost.
- SHOULD `money.currency-once` Show the app's currency once (head or total), not on every row; a foreign amount shows the converted value and the original as `alt`.
- SHOULD `money.totals` Put totals in the section head (`total`), a `MonthHead`/`DayHead` or a `StatBand`, summing exactly what is shown.
- NEVER `money.no-colour-only` Never show an amount in red or green without a sign.
