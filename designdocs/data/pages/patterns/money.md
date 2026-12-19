# Money

> Amounts as Amount in de-CH, with a real minus or a plus beside the colour, the currency once where it is the app's own, totals on the amount edge, and input in a NumberField with the currency in the field.

Source: https://platform-upstream.github.io/app-foundation/patterns/money/

Money is read, compared and added up. It is written one way everywhere: `Amount` for display,
`NumberField` for input, de-CH numbers (Content, Numbers).

**Example: Amounts in a list.** Every figure is an Amount on the amount edge: spending with a real minus, income with a plus and the positive tone. The head carries the sum, written the same way; the currency stands once.

```tsx
import { Amount, Group, IconChip, Row, SectionHead } from './foundation/Design.js';

export default function Example() {
  return (
    <div>
      <SectionHead title="Dezember" count={4} total={<Amount value={2462.85} unit="CHF" tone="positive" signed />} />
      <Group>
        <Row lead={<IconChip icon="wallet" color="accent" />} title="Lohn" subtitle="Acme AG" value={<Amount value={6200} tone="positive" signed />} />
        <Row lead={<IconChip icon="house" color={1} />} title="Miete" subtitle="Anna Muster" value={<Amount value={-2100} />} />
        <Row lead={<IconChip icon="zap" color={2} />} title="Stromrechnung" subtitle="Acme Energie" value={<Amount value={-1240.5} />} />
        <Row lead={<IconChip icon="plane" color={4} />} title="Hotel Lissabon" subtitle="Ferien" value={<Amount value={-396.65} alt="−420.00 €" />} />
      </Group>
    </div>
  );
}
```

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

**Do:** A minus for the expense, a plus and green for the refund.

```tsx
import { Amount, Group, Row } from './foundation/Design.js';

export default function Example() {
  return (
    <Group label="Buchungen">
      <Row title="Bahnbillett" value={<Amount value={-84.6} unit="CHF" />} />
      <Row title="Rückerstattung" value={<Amount value={84.6} unit="CHF" tone="positive" signed />} />
    </Group>
  );
}
```

**Don't:** Only the colour tells the expense from the refund.

```tsx
import { Amount, Group, Row } from './foundation/Design.js';

export default function Example() {
  return (
    <Group label="Buchungen">
      <Row title="Bahnbillett" value={<Amount value={84.6} unit="CHF" tone="negative" />} />
      <Row title="Rückerstattung" value={<Amount value={84.6} unit="CHF" tone="positive" />} />
    </Group>
  );
}
```

## Entering amounts

**Example: Entering an amount.** The amount in a NumberField with the currency inside its end; the direction is a choice, not a typed minus. The line under it shows the booking as it will appear.

```tsx
import { useState } from 'react';
import { Amount, FieldRow, Group, NumberField, Row, Segment } from './foundation/Design.js';

export default function Example() {
  const [kind, setKind] = useState('out');
  const [amount, setAmount] = useState<number | null>(84.6);
  const value = amount == null ? null : kind === 'out' ? -Math.abs(amount) : Math.abs(amount);
  return (
    <div className="ds-stack">
      <Segment label="Art" value={kind} onChange={setKind} options={[{ value: 'out', label: 'Ausgabe' }, { value: 'in', label: 'Einnahme' }]} />
      <FieldRow>
        <NumberField label="Betrag" value={amount} onChange={setAmount} decimals={2} unit="CHF" help="Komma oder Punkt, beides geht." invalidText="Bitte einen Betrag eingeben, z. B. 84.60." />
      </FieldRow>
      <Group label="Vorschau">
        <Row title="Wird gebucht als" value={value == null ? '–' : <Amount value={value} unit="CHF" tone={value > 0 ? 'positive' : undefined} signed={value > 0} />} />
      </Group>
    </div>
  );
}
```

- `NumberField` with `decimals={2}` and the currency as `unit` inside the field's end. It opens
  the decimal keypad and reads `84.6`, `84,60`, `1’240.50` and `1.240,50`.
- The direction (spending or income, debit or credit) is a `Segment` or the form's context, not a
  typed minus. The amount is entered as a positive number.
- Where the currency can change, a `SelectField` beside the amount in a `FieldRow`; the field's
  `unit` follows it.
- Show the result as it will appear (a preview row or the list after saving), not a second
  formatted copy of the field.

## Rules

- MUST `money.amount` Show every amount with `Amount` or `formatAmount`: de-CH grouping, real minus, two decimals for money.
- MUST `money.sign-and-colour` Mark income and spending by sign as well as colour: a real minus for spending, `signed` with `tone="positive"` for income.
- MUST `money.input` Take amounts with `NumberField` (`decimals={2}`, the currency as `unit`); the direction by a choice, not a typed minus.
- SHOULD `money.currency-once` Show the app's currency once (head or total), not on every row; a foreign amount shows the converted value and the original as `alt`.
- SHOULD `money.totals` Put totals in the section head (`total`), a `MonthHead`/`DayHead` or a `StatBand`, summing exactly what is shown.
- NEVER `money.no-colour-only` Never show an amount in red or green without a sign.

## Related

- [Amount and trend](https://platform-upstream.github.io/app-foundation/components/amount.md)
- [Numbers](https://platform-upstream.github.io/app-foundation/content/numbers.md)
- [Field](https://platform-upstream.github.io/app-foundation/components/field.md)
- [Lists](https://platform-upstream.github.io/app-foundation/patterns/lists.md)
- [Stat band and figure](https://platform-upstream.github.io/app-foundation/components/stat-band.md)
