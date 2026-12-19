# Numbers

> de-CH formats for amounts, percentages, dates and times, written by the module's helpers and read back by NumberField (comma, point and apostrophe alike).

Source: https://platform-upstream.github.io/app-foundation/content/numbers/

All numbers follow de-CH: the apostrophe groups thousands, the point separates decimals, a
negative number has a real minus sign. `Amount` and `Trend` write them; code that formats on its
own uses `formatAmount` from `design-core.ts` or `Intl.NumberFormat('de-CH')`.

**Example: Amounts.** Apostrophe grouping, a real minus, a currency code before the number, a symbol after it.

```tsx
import { Amount, Group, Row } from './foundation/Design.js';

export default function Example() {
  return (
    <Group>
      <Row title="Kontostand" value={<Amount value={81446.2} unit="CHF" />} />
      <Row title="Bahnbillett" value={<Amount value={-84.6} unit="CHF" />} />
      <Row title="Gutschrift" value={<Amount value={1240.5} unit="CHF" tone="positive" signed />} />
      <Row title="Hotel in Lyon" value={<Amount value={84.6} unit="€" />} />
      <Row title="Aufgaben" value={<Amount value={12} decimals={0} unit="offen" />} />
    </Group>
  );
}
```

## Formats

| What | Write | Not |
|---|---|---|
| grouping | 81’446 (typographic apostrophe U+2019) | 81'446, 81 446, 81.446 |
| decimals | 84.60 | 84,60 |
| negative | −84.60 (minus U+2212) | -84.60 |
| plus for a change or income | +1’240.50 (`signed`) | 1’240.50 + |
| currency code | CHF 84.60 (code before) | 84.60 CHF |
| currency symbol | 84.60 € (symbol after) | €84.60 |
| percentage | 31 % (non-breaking space) | 31% |
| date in a row | 4. Jan. 2027 | 04.01.2027, 2027-01-04 |
| date as a head | Montag, 1. Dezember | Mo 01.12. |
| time | 14:05 | 2:05 PM |
| relative | vor 5 Min., gestern, in 3 Tagen | 0.0035 Tage |

`Amount` puts a three-letter currency code before the number and a symbol or word after it
(`unitFirst` overrides); it writes two decimals unless `decimals` says otherwise. Figures are
tabular, so columns line up and changing values do not shift. Show the currency only where it
differs from the app's own; a list in CHF does not repeat "CHF" on every row if the head says it.

## In code

```ts
import { formatAmount } from './foundation/design-core.js';

formatAmount(81446.2);                    // "81’446.20"
formatAmount(-84.6);                      // "−84.60"
formatAmount(1240.5, { signed: true });   // "+1’240.50"
formatAmount(12, { decimals: 0 });        // "12"

new Intl.DateTimeFormat('de-CH', { day: 'numeric', month: 'short', year: 'numeric' }).format(date); // "4. Jan. 2027"
new Intl.DateTimeFormat('de-CH', { weekday: 'long', day: 'numeric', month: 'long' }).format(date);  // "Montag, 1. Dezember"
new Intl.RelativeTimeFormat('de-CH', { numeric: 'auto' }).format(-1, 'day');                        // "gestern"
```

`Intl.NumberFormat('de-CH')` groups with a straight apostrophe in some engines; `formatAmount`
replaces it with the typographic one and writes the real minus.

## Changes

**Example: Changes.** Trend writes the percentage in de-CH and reads it out with a word; good="down" makes a fall green (costs).

```tsx
import { Trend } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-stack">
      <Trend value={5.95} label="seit Vormonat" />
      <Trend value={-2.4} label="seit Vormonat" />
      <Trend value={-8.1} good="down" decimals={1} label="Kosten seit Vorjahr" context="ggü. 2025" />
      <Trend value={312} good="down" text="CHF 312.00" label="Mehrkosten" />
    </div>
  );
}
```

`Trend` shows a change as a pill: an arrow and the percentage, green up and red down, muted at
zero, read out as "plus 5.95 %". For costs, debt and prices `good="down"` turns the colours: a
rise is red, the arrow still shows the direction. `text` writes an amount instead of a percentage;
`context` adds "ggü. 2025".

## Reading input

A person types amounts in many ways: `1240.50`, `1240,50`, `1’240.50`, `1'240,5`. `NumberField`
reads all of them (never `type="number"`): apostrophes and spaces dropped, the last comma or
point read as the decimal mark, the value written back in de-CH when the field loses focus. The
app gets a `number | null`; `parseNumber` from `design-core` is the same reader for text that
does not come from a field.

## Rules

- MUST `numbers.de-ch` Write numbers in de-CH: apostrophe grouping, decimal point, real minus sign.
- MUST `numbers.currency-place` Put a currency code before the number ("CHF 84.60") and a symbol after it ("84.60 €"). In an input the code sits at the field's end (`unit`, `currency`): there it names the field, not a written figure.
- MUST `numbers.module-format` Format with `Amount`, `Trend` or `formatAmount`, not with `toFixed` or string concatenation.
- MUST `numbers.parse` Parse typed amounts with comma, point and apostrophe; never `type="number"`.
- SHOULD `numbers.absolute` Show absolute values beside percentages and changes, so a figure can be checked.
- SHOULD `numbers.dates` Write dates as "4. Jan. 2027" or "Montag, 1. Dezember" and recent times relatively ("gestern").
- NEVER `numbers.no-colour-only` Never mark negative or positive by colour alone; the sign or the arrow says it too.

## Related

- [Amount and trend](https://platform-upstream.github.io/app-foundation/components/amount.md)
- [Language](https://platform-upstream.github.io/app-foundation/content/language.md)
- [Forms](https://platform-upstream.github.io/app-foundation/patterns/forms.md)
- [Typography](https://platform-upstream.github.io/app-foundation/foundations/typography.md)
