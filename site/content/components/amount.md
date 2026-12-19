---
title: Amount and trend
group: Figures
summary: Amount writes money and quantities in de-CH numbers (’ grouping, real minus, CHF before the number); Trend shows a change as a coloured pill.
components: [Amount, Trend]
classes: [.ds-amount, .ds-amount--hero, .ds-amount__value, .ds-amount__unit, .ds-amount__alt, .ds-trend, .ds-trendline]
related: [components/list, components/stat-band, components/table, content/numbers, components/charts]
---

`Amount` formats a number the Swiss way: an apostrophe (’) groups the thousands, a real minus
(−) marks money out, figures are tabular, and a three-letter currency code stands before the
number (`CHF 1’240.50`) while a symbol or a word follows it (`84.60 €`, `12 pro Monat`). `Trend`
shows a change as a pill with an arrow.

<!-- example: amount/basic -->

## When to use

- Every amount of money and every figure with a unit, in rows, tables, heads and figures: `Amount value unit`.
- Money in: `tone="positive"` and `signed` (a plus); money out stays ink with the minus. `tone="auto"` makes a positive value positive.
- Whole francs (budgets, balances in an overview): `decimals={0}`.
- A booking in a foreign currency: `alt` with the original amount on a second line.
- Privacy mode: `masked` (dots instead of digits, the unit stays).
- A change in percent or as an amount: `Trend value`, with `good="down"` where a fall is good (costs, debt, prices).

## When not to use

- Counts without a unit in a heading: `SectionHead count`.
- A share of a whole as a bar: `Progress`.
- A course over time: `Spark` or the app's chart.
- A number in running text: write it in the sentence with the same format ("CHF 84.60"); `Amount` is for figures that stand alone.

<!-- example: amount/hero -->

<!-- example: amount/trend -->

## Rules

- MUST `amount.component` Every amount on screen goes through `Amount` (or `formatAmount` from design-core for text), never `toFixed` or a hand-written string.
- MUST `amount.unit-code` Currencies are written as their code (`unit="CHF"`, before the number) or their symbol (`unit="€"`, after it); leave `unitFirst` to the default unless the app has a reason.
- MUST `amount.minus` Negative values come in as negative numbers; the module writes the real minus (−). Never prepend a hyphen.
- MUST `amount.not-colour-only` Money in and out differ by sign and side, not only by colour: `signed` for income, the minus for spending.
- SHOULD `amount.decimals` One number of decimals per list: all with rappen (default 2) or all whole (`decimals={0}`).
- SHOULD `amount.trend-good-down` A trend of costs, debt or prices sets `good="down"`, so a rise is red while the arrow still points up.
- SHOULD `amount.trend-label` A `Trend` gets a `label` ("Rendite", "Kosten"), so it is read out as "Rendite: plus 5.95 %" and not as a bare number.
- NEVER `amount.locale-mix` No other `locale` than the app's in one screen: mixed separators read as different numbers.

## Do and don't

::: do amount/do-amount
`Amount`: CHF before the number, real minus, ’ grouping, two decimals, the column lines up.
:::

::: dont amount/dont-string
Strings: hyphen instead of minus, no grouping, one and two decimals mixed.
:::

## Accessibility

- `Amount` is text; screen readers read the minus sign and the unit. With `masked` they read the dots, so say near the switch that amounts are hidden.
- The tone is a colour only; the sign carries the meaning.
- `Trend` hides its pill from screen readers and reads a sentence beside it instead: the `words` ("plus", "minus" by default) and the number, after `label` when given ("Rendite: plus 5.95 %").
- `hero` changes the size only; put the hero amount under a heading that says what it is.

## Content

- Currency code before the number with a space: `CHF 1’240.50`; a symbol after it: `84.60 €`. In a field the code stands at the field's end (`unit`), as the field's unit.
- Thousands with ’ (typographic apostrophe), decimals with a point: `81’446.20`.
- Minus as − (U+2212), plus only for income (`signed`).
- `alt`: the original amount and currency as the bank writes it ("−98.00 €").
- Trend `context`: the comparison in a few words ("seit Januar", "ggü. 2025").
