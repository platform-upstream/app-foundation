# Amount and trend

> Money and quantities in de-CH numbers, and a change shown as a coloured pill.

Source: https://platform-upstream.github.io/app-foundation/components/amount/

Status: Stable · since v1.23.0 · last changed v1.44.1 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Amount, Trend } from './foundation/Design.js';
```

`Amount` formats a number the Swiss way: an apostrophe (’) groups the thousands, a real minus
(−) marks money out, figures are tabular, and a three-letter currency code stands before the
number (`CHF 1’240.50`) while a symbol or a word follows it (`84.60 €`, `12 pro Monat`). `Trend`
shows a change as a pill with an arrow.

**Example: Amounts.** Swiss grouping with ’, a real minus, a currency code before the number and a symbol after it; signed, tone, decimals, alt and masked, and a change as a Trend pill.

```tsx
import { Amount, Group, Row, Trend } from './foundation/Design.js';

export default function Example() {
  return (
    <Group label="Beträge">
      <Row title="Code vor der Zahl" value={<Amount value={1240.5} unit="CHF" />} />
      <Row title="Symbol nach der Zahl" value={<Amount value={84.6} unit="€" />} />
      <Row title="Ausgabe" value={<Amount value={-3120.75} unit="CHF" />} />
      <Row title="Einnahme" value={<Amount value={6250} unit="CHF" tone="positive" signed />} />
      <Row title="Mit Trend" value={<Amount value={48210.35} unit="CHF" />} meta={<Trend value={5.95} label="Rendite" context="seit Januar" />} />
      <Row title="Ohne Rappen" value={<Amount value={48200} unit="CHF" decimals={0} />} />
      <Row title="Fremdwährung" value={<Amount value={-92.4} unit="CHF" alt="−98.00 €" />} />
      <Row title="Verborgen" value={<Amount value={8240.1} unit="CHF" masked />} />
    </Group>
  );
}
```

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

**Example: A hero amount.** hero sets the amount large, for the balance at the head of an account.

```tsx
import { useState } from 'react';
import { Amount, Button } from './foundation/Design.js';

export default function Example() {
  const [masked, setMasked] = useState(false);
  return (
    <div className="ds-stack">
      <Amount value={18240.1} unit="CHF" hero masked={masked} />
      <div className="ds-actions--row">
        <Button size="compact" icon="eyeOff" onClick={() => setMasked((m) => !m)}>{masked ? 'Beträge zeigen' : 'Beträge verbergen'}</Button>
      </div>
    </div>
  );
}
```

**Example: Trends.** A change as a pill: green up, red down, muted at zero. good="down" for costs and debt; text for an amount; context for the comparison.

```tsx
import { Amount, Group, Row, Trend } from './foundation/Design.js';

export default function Example() {
  return (
    <Group label="Konten">
      <Row title="Depot" subtitle="Wertschriften" value={<Amount value={48210.35} unit="CHF" />} meta={<Trend value={5.95} label="Rendite" context="seit Januar" />} />
      <Row title="Nebenkosten" subtitle="Projekt Nord" value={<Amount value={-1234} unit="CHF" decimals={0} />} meta={<Trend value={12.4} good="down" label="Kosten" text="CHF 134" context="ggü. 2025" />} />
      <Row title="Hypothek" subtitle="Restschuld" value={<Amount value={-412000} unit="CHF" decimals={0} />} meta={<Trend value={-3.1} good="down" label="Schulden" />} />
      <Row title="Sparkonto" subtitle="Zins" value={<Amount value={12500} unit="CHF" />} meta={<Trend value={0} label="Veränderung" />} />
    </Group>
  );
}
```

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

**Do:** `Amount`: CHF before the number, real minus, ’ grouping, two decimals, the column lines up.

```tsx
import { Amount, Group, Row } from './foundation/Design.js';

export default function Example() {
  return (
    <Group label="Fixkosten">
      <Row title="Miete" value={<Amount value={-1850} unit="CHF" />} />
      <Row title="Strom" value={<Amount value={-142.3} unit="CHF" />} />
    </Group>
  );
}
```

**Don't:** Strings: hyphen instead of minus, no grouping, one and two decimals mixed.

```tsx
import { Group, Row } from './foundation/Design.js';

export default function Example() {
  return (
    <Group label="Fixkosten">
      <Row title="Miete" value="-1850 CHF" />
      <Row title="Strom" value="-142.3 CHF" />
    </Group>
  );
}
```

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

## Props

### Amount

An amount or quantity in de-CH numbers: grouping, a real minus, fixed decimals, tabular digits and the unit beside it. `tone="auto"` makes income green, `masked` hides the figure.

German search terms: Betrag, Geldbetrag, Summe, Preis, Zahl, Währung, Franken, Euro, Saldo, Kontostand, anzeigen.

| Prop | Type | Default | Description |
|---|---|---|---|
| `value` (required) | `number` |  | The amount; a negative one gets a minus (−). Not finite shows "–". |
| `unit` | `ReactNode` |  | The unit ("CHF", "€", "pro Monat"); smaller and muted. |
| `unitFirst` | `boolean` |  | The unit before the number. Default: before for a three-letter currency code ("CHF 320.00"), after for a symbol or a word ("320,00 €", "12 pro Monat"). |
| `tone` | `AmountTone \| 'auto'` |  | positive \| negative \| neutral \| accent; "auto" makes income positive (the app decides). |
| `masked` | `boolean` | `false` | Privacy: dots instead of digits (the unit stays). |
| `alt` | `ReactNode` |  | A second line, e.g. the foreign currency. |
| `hero` | `boolean` | `false` | The large display size (34) for the page's key figure, as in a Hero. |
| `decimals` | `number` |  | Digits after the decimal mark (default 2). |
| `signed` | `boolean` |  | A plus before a positive amount (a minus is always shown). |
| `locale` | `string` |  | The number format's locale (default "de-CH": 1’234.50). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |
| `children` | `(text: string) => ReactNode` |  | Render the number yourself (an app's own roles), the frame stays. |

### Trend

A change as a pill: a circled arrow and the percentage ("↑ 5.95 %"), green up, red down, muted at zero. Written in the locale's numbers (de-CH); read out as "plus 5.95 %" or "minus …". `label` replaces the spoken words before the number (e.g. "seit Vormonat"). `good="down"`: a fall is good (costs, debt, prices): up is red, down green, the arrow still shows the direction. `text`: the change as the app writes it (an amount, "1’234 €", with the app's own currency and sign rules) instead of the percentage; `value` still gives the direction. `context`: a muted line beside the pill ("ggü. 2025"), wrapping under it when narrow.

German search terms: Trend, Veränderung, Prozent, Anstieg, Rückgang, Pfeil.

| Prop | Type | Default | Description |
|---|---|---|---|
| `value` (required) | `number` |  | The change, signed (5.95 for +5.95 %); its sign gives the arrow and the colour. |
| `decimals` | `number` | `2` | Digits after the decimal mark (default 2); a value that rounds to 0 is flat. |
| `locale` | `string` |  | The number format's locale (default de-CH). |
| `unit` | `string` | `'%'` | The unit after the number (default "%"). |
| `label` | `string` |  | Spoken before the change ("seit Vormonat: plus 5.95 %"). |
| `words` | `{ up: string; down: string }` | `{ up: 'plus', down: 'minus' }` | The spoken words for the direction (default plus and minus). |
| `good` | `'up' \| 'down'` | `'up'` | Which direction is good: up (default) is green when rising, down (costs, debt) green when falling. |
| `text` | `string` |  | The change as the app writes it (an amount) instead of the percentage; `value` still gives the direction. |
| `context` | `ReactNode` |  | A muted line beside the pill ("ggü. 2025"), under it when narrow. |

## Changes

- v1.44.1: A `Trend` with `context` at a row's end (`Row` `value`/`meta`) now ends flush with the amount above it, also when the context wraps under the pill on a phone.
- v1.38.0: `Amount`: the unit sits 0.25em from the figure (was 0.2em, `--ds-ratio-unit-gap`).
- v1.36.0: `Trend`: no longer stretches to the width of a flex column.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [List](https://platform-upstream.github.io/app-foundation/components/list.md)
- [Stat band and figure](https://platform-upstream.github.io/app-foundation/components/stat-band.md)
- [Table](https://platform-upstream.github.io/app-foundation/components/table.md)
- [Numbers](https://platform-upstream.github.io/app-foundation/content/numbers.md)
- [Small charts](https://platform-upstream.github.io/app-foundation/components/charts.md)
