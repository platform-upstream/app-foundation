# Dates and periods

> Dates entered with the phone's picker, periods chosen with a Segment and named by MonthHead, recent times relative and everything else written out in de-CH.

Source: https://platform-upstream.github.io/app-foundation/patterns/dates/

Dates appear as input (a due date, a period of one's own), as the frame of a list (a month, a
year) and in rows (when something happened or is due). Each has its form.

**Example: A period and its list.** A Segment picks the kind of period; MonthHead names it with its count and sum, DayHead parts it by day. The heads are absolute dates.

```tsx
import { useState } from 'react';
import { Amount, DayHead, Group, MonthHead, Row, Segment } from './foundation/Design.js';

const TITLE: Record<string, string> = { woche: '14.–20. Dezember 2026', monat: 'Dezember 2026', jahr: '2026' };
const SUM: Record<string, number> = { woche: -146.9, monat: -3120.75, jahr: -38412.3 };
const COUNT: Record<string, number> = { woche: 3, monat: 24, jahr: 412 };

export default function Example() {
  const [period, setPeriod] = useState('monat');
  return (
    <div className="ds-stack">
      <Segment label="Zeitraum" value={period} onChange={setPeriod} options={[{ value: 'woche', label: 'Woche' }, { value: 'monat', label: 'Monat' }, { value: 'jahr', label: 'Jahr' }]} />
      <div>
        <MonthHead title={TITLE[period]} count={COUNT[period]} side={<Amount value={SUM[period]!} unit="CHF" />} />
        <DayHead title="Freitag, 18. Dezember" sum={<Amount value={-62.4} />} />
        <Group>
          <Row title="Supermarkt Beispiel" subtitle="Lebensmittel" value={<Amount value={-42.1} />} meta="17:41" />
          <Row title="Bahn" subtitle="Mobilität" value={<Amount value={-20.3} />} meta="07:12" />
        </Group>
      </div>
    </div>
  );
}
```

## Periods

- A `Segment` over the list picks the kind of period: Woche, Monat, Jahr (and "Eigener" for a
  range of one's own). It switches at once and keeps the list's place.
- `MonthHead` names the period shown with its count and its sum; `DayHead` parts a long list by
  day with the day's sum. Both write the date out: "Dezember 2026", "Freitag, 18. Dezember".
- The current period is the default; the chosen period lives in the address, like a filter
  (Patterns, Search and filter).
- A figure's own period (a chart, a `Figure`) takes an `inline` Segment beside its label.

## Entering dates

**Example: A period of its own.** Two date fields side by side with the phone's picker; values as YYYY-MM-DD, checked when the second is left.

```tsx
import { useState } from 'react';
import { Field, FieldRow } from './foundation/Design.js';

export default function Example() {
  const [from, setFrom] = useState('2026-12-01');
  const [to, setTo] = useState('2026-12-31');
  const [left, setLeft] = useState(false);
  const wrong = left && from && to && to < from;
  return (
    <FieldRow>
      <Field label="Von" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
      <Field label="Bis" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} onBlur={() => setLeft(true)}
        error={wrong ? 'Das Ende liegt vor dem Anfang. Bitte ein späteres Datum wählen.' : undefined} />
    </FieldRow>
  );
}
```

- A date is `<Field type="date">`: the phone's own picker, the value as `YYYY-MM-DD`, shown in the
  device's format. No typed date with a format hint, no own calendar.
- A range is two date fields in a `FieldRow` ("Von", "Bis"); `min` on the second keeps the picker
  after the first, and the check runs when the second is left (Patterns, Validation).
- A date that is almost always today or the due date is prefilled.

## Writing dates

**Example: Recent relative, older absolute.** What happened today or yesterday reads relative; older dates and every due date are written out, with the weekday where it helps.

```tsx
import { Group, Row, SectionHead, Status } from './foundation/Design.js';

export default function Example() {
  return (
    <div>
      <SectionHead title="Verlauf" />
      <Group>
        <Row title="Beleg hochgeladen" subtitle="Stromrechnung" meta="vor 5 Min." />
        <Row title="Zahlung ausgeführt" subtitle="Miete Projekt Nord" meta="gestern, 18:40" />
        <Row title="Rechnung erfasst" subtitle="Nebenkosten" meta="4. Dez. 2026" />
        <Row title="Wartung Heizung" subtitle="Fällig am Montag, 4. Jan. 2027" end={<Status tone="warning">in 16 Tagen</Status>} />
      </Group>
    </div>
  );
}
```

| When | Write | Example |
|---|---|---|
| the last hour | relative | vor 5 Min. |
| today, yesterday | the word and the time | heute, 09:41 · gestern, 18:40 |
| this year | day and short month | 4. Dez. |
| another year | with the year | 4. Jan. 2027 |
| a day head | weekday, day, month | Montag, 1. Dezember |
| a due date | absolute, a relative count beside it | Fällig am 4. Jan. 2027 · in 16 Tagen |

- Format with `Intl.DateTimeFormat('de-CH')` and `Intl.RelativeTimeFormat('de-CH')` (Content,
  Numbers); never `04.01.2027`, `2027-01-04` or an English month in the UI.
- Times are 24 h ("14:05"). Weekdays and months are written out in heads and abbreviated in rows.
- A deadline counts relative ("in 3 Tagen") only beside the absolute date, so it can be checked.

## Rules

- MUST `dates.native-picker` Take a date with `<Field type="date">` (value `YYYY-MM-DD`) and a range with two of them in a `FieldRow`; no typed dates, no own calendar.
- MUST `dates.de-ch` Write dates in de-CH words ("4. Jan. 2027", "Montag, 1. Dezember"), times in 24 h; never `04.01.2027` or ISO dates in the UI.
- SHOULD `dates.period-segment` Pick a period with a `Segment` over the list and name it with a `MonthHead` (count, sum); the chosen period lives in the address.
- SHOULD `dates.relative-recent` Write the last hours and yesterday relative; everything older and every due date absolute.
- NEVER `dates.no-relative-alone` Never show a due date only as a relative count; the absolute date stands beside it.

## Related

- [Numbers](https://platform-upstream.github.io/app-foundation/content/numbers.md)
- [Field](https://platform-upstream.github.io/app-foundation/components/field.md)
- [Segment](https://platform-upstream.github.io/app-foundation/components/segment.md)
- [Section head](https://platform-upstream.github.io/app-foundation/components/section-head.md)
- [Money](https://platform-upstream.github.io/app-foundation/patterns/money.md)
