# Date picker

> A date typed in segments or picked in a calendar, with quick picks and a range variant.

Source: https://platform-upstream.github.io/app-foundation/components/date-picker/

Status: Stable · since v1.37.0 · last changed v1.47.1 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { DatePicker, DateField, DateRangePicker } from './foundation/DesignForm.js';
```

`DatePicker` is a date in the field frame: day, month and year are segments typed on the digit
keypad (↑/↓ step them), the button at the end opens the calendar. On a phone the calendar opens in
the module's [`Sheet`](https://platform-upstream.github.io/app-foundation/components/sheet.md), from 744 in a popover at the field; it is loaded only when the
field is focused or pointed at, so it is not part of the first bundle. Quick picks (Heute, Gestern,
Monatsende) sit under it, only those between `min` and `max`. The value is an ISO date string.

**Example: A date with its calendar open.** The field and the calendar its button opens (a sheet on a phone, a popover from 744), shown open in place. Days after today (max) are greyed; Heute and Gestern pick at once.

```tsx
import { useEffect, useState, useSyncExternalStore } from 'react';
import { I18nProvider } from 'react-aria-components';
import { getLocalTimeZone, parseDate, today, type CalendarDate } from '@internationalized/date';
import { DatePicker } from './foundation/DesignForm.js';
import CalendarPanel from './foundation/DesignCalendar.js';

const never = () => () => {};
const iso = (back = 0) => today(getLocalTimeZone()).subtract({ days: back }).toString();

export default function Example() {
  const [date, setDate] = useState<string | null>('2026-12-06');
  // Today only in the browser (a prerendered page can be from another day): no max until then
  const max = useSyncExternalStore(never, () => iso(), () => undefined);
  // The panel takes the focus as it opens; shown in place it stays inert for that first moment
  const [live, setLive] = useState(false);
  useEffect(() => { if (max) setLive(true); }, [max]);
  return (
    <>
      <DatePicker label="Datum" value={date} onChange={setDate} max={max} quick={['today', 'yesterday']} help="Wann die Buchung belastet wurde" />
      <I18nProvider locale="de-CH">
        <div className="ds-calpop" inert={!live}>
          <CalendarPanel key={max ?? 'later'} value={date ? parseDate(date) : null} onChange={(d) => setDate((d as CalendarDate).toString())}
            maxValue={max ? parseDate(max) : null} quickLabel="Schnellwahl"
            quick={[{ label: 'Heute', onPick: () => setDate(iso()) }, { label: 'Gestern', onPick: () => setDate(iso(1)) }]} />
        </div>
      </I18nProvider>
    </>
  );
}
```

**Example: A date, typed or picked.** Day, month and year are typed in segments (the digit keypad); the button opens the calendar (a sheet on a phone, a popover from 744) with quick picks.

```tsx
import { useState } from 'react';
import { DatePicker } from './foundation/DesignForm.js';

export default function Example() {
  const [date, setDate] = useState<string | null>('2026-12-06');
  return <DatePicker label="Datum" value={date} onChange={setDate} quick={['today', 'yesterday']} help="Wann die Buchung belastet wurde" />;
}
```

**Example: A date ahead.** A due date starts today (min): the quick picks look ahead (Heute, Morgen, Monatsende) and the calendar greys the past. A date years ahead ("Zinsbindung bis") gets no quick picks.

```tsx
import { useEffect, useState } from 'react';
import { DatePicker } from './foundation/DesignForm.js';

const iso = (days: number) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);

export default function Example() {
  // Today is the browser's (the prerendered page has no date yet)
  const [today, setToday] = useState<string>();
  const [due, setDue] = useState<string | null>(null);
  const [fixed, setFixed] = useState<string | null>('2031-05-30');
  useEffect(() => { setToday(iso(0)); setDue(iso(14)); }, []);
  return (
    <div className="ds-stack">
      <DatePicker label="Fällig am" value={due} onChange={setDue} min={today} help="Wann die Rechnung bezahlt sein muss" />
      <DatePicker label="Zinsbindung bis" value={fixed} onChange={setFixed} min={today} quick={[]} />
    </div>
  );
}
```

## When to use

- A date near today: a booking date, a due date, an appointment: `DatePicker`.
- A date far back or one people know by heart (a birthday, a contract start): `DateField`, the segments without calendar.
- A period from–to (a statement, a holiday): `DateRangePicker`. In the calendar the first tap sets the start, the second the end.

## When not to use

- A month (a budget, a statement month): `MonthHead` or a `Segment`/`Select` of months.
- A relative choice (this month, last month, this year) without exact dates: `Segment` or `ChipRow`.
- A time of day: `Field type="time"` until the module has its own.

**Example: A period.** Start and end in one frame; in the calendar the first tap sets the start, the second the end. An end before the start is an error at once.

```tsx
import { useState } from 'react';
import { DateRangePicker, type DateRangeValue } from './foundation/DesignForm.js';

export default function Example() {
  const [range, setRange] = useState<DateRangeValue | null>({ start: '2026-12-01', end: '2026-12-31' });
  return <DateRangePicker label="Zeitraum" value={range} onChange={setRange} startName="von" endName="bis" />;
}
```

## Rules

- MUST `date.picker` Dates are `DatePicker`, `DateField` or `DateRangePicker`; not `Field type="date"` (ESLint `no-date-field`: no German message for `min`/`max`, no quick picks, the iOS wheel).
- MUST `date.bounds` Give `min` and `max` when a date outside makes no sense (a booking in the future): a typed date outside is an error at once, the calendar greys those days.
- MUST `date.name` A form field name goes on the module's own hidden input (`name`, `startName`, `endName`); never a second input with the same name.
- SHOULD `date.quick` Quick picks fit the field's meaning: Heute and Gestern for what happened (a booking), Heute, Morgen and Monatsende for what is due (`min` today or later picks these by default), none (`quick={[]}`) for a date years ahead such as "Zinsbindung bis". The module drops picks outside `min`/`max`.
- SHOULD `date.range-null` A `DateRangePicker` gives `null` while the period is incomplete or the end lies before the start; the field says why.

## Accessibility

- The segments are spin buttons named by the label and their part (Tag, Monat, Jahr); a range names its ends "Anfang" and "Ende".
- The calendar button is "Kalender öffnen" with `aria-haspopup="dialog"`; the calendar is a `grid` in a modal sheet or a dialog popover, the focus moves into it and back to the button on close, also after a tap on a phone.
- Errors replace the help, set `aria-invalid` and are tied with `aria-describedby`; the words are German ("Spätestens am 19.12.2026.", "Das Ende liegt vor dem Anfang.").

## Keyboard

| Key | Action |
|---|---|
| Digits | Type the segment and move on |
| ↑ ↓ | Step the focused segment |
| ← → | Move between segments |
| Alt+↓ | Open the calendar |
| Arrow keys, Enter | Move in the calendar and pick |
| Escape | Close the calendar, the focus is back on the button |

## Content

- The label names the date ("Datum", "Fällig am", "Zeitraum"); the format is shown by the segments (TT.MM.JJJJ), not in the help.
- Quick picks are words people say: "Heute", "Gestern", "Dieser Monat".

## Props

### DatePicker

A date typed in segments or picked: on a phone the calendar opens in the module's Sheet, from 744 in a popover at the field; the focus returns to the calendar button on close. The calendar loads lazily (not in the first bundle; it is fetched when the field is focused or pointed at).

German search terms: Datum, Datum wählen, Kalender, Tag, heute, gestern, Fälligkeit, Termin.

| Prop | Type | Default | Description |
|---|---|---|---|
| `value` (required) | `string \| null` |  | An ISO date ("2026-12-06"), null while empty or incomplete. |
| `onChange` (required) | `(value: string \| null) => void` |  | Called with the ISO date once it is complete, null when the field is cleared. |
| `label` (required) | `ReactNode` |  | The visible label above the field (also its accessible name); never only a placeholder. |
| `quick` | `readonly QuickPick[]` |  | Quick picks under the calendar; only those within min and max. Default: today and yesterday for a date that has happened (a booking), today, tomorrow and the month's end once `min` is today or later (a due date). `[]` for none: a date years ahead (Zinsbindung bis) has no near pick. |
| `min` | `string` |  | The earliest and latest date (ISO); a typed date outside is an error at once (RAC's check, the module's words), the calendar greys those days, quick picks outside are not offered. |
| `max` | `string` |  | The latest date (ISO); a later date is an error, the calendar greys those days. |
| `name` | `string` |  | The form field's name: one hidden input with the ISO date (RAC's autofill input gets none). |
| `id` | `string` |  | The element's id (a label elsewhere, aria-controls, tests). |
| `disabled` | `boolean` |  | Greys the field out: no typing, the calendar button is off. |
| `locale` | `string` |  | Locale of the segments (default de-CH: TT.MM.JJJJ). |
| `text` | `Partial<FormText>` |  | Overrides of the module's words for this field (calendar button, quick picks, date errors); the rest from FormTextProvider. |
| `help` | `ReactNode` |  | A sentence under the field that helps to fill it ("Komma oder Punkt, beides geht."). |
| `error` | `ReactNode` |  | The error under the field, a sentence with the way out ("Bitte einen Betrag eingeben."); it replaces the help, marks the field invalid and is linked to it (aria-describedby). |
| `className` | `string` |  | Classes on the field's frame (its width in a layout); never a look of its own. |

### DateField

A date typed in segments (TT.MM.JJJJ, the digit keypad per segment; ↑/↓ step), no calendar: a birthday, a date far back. RAC checks `min`/`max` as it is typed.

German search terms: Datum, Geburtstag, Datum eingeben, Tag Monat Jahr.

| Prop | Type | Default | Description |
|---|---|---|---|
| `value` (required) | `string \| null` |  | An ISO date ("2026-12-06"), null while empty or incomplete. |
| `onChange` (required) | `(value: string \| null) => void` |  | Called with the ISO date once it is complete, null when the field is cleared. |
| `label` (required) | `ReactNode` |  | The visible label above the field (also its accessible name); never only a placeholder. |
| `min` | `string` |  | The earliest and latest date (ISO); a typed date outside is an error at once (RAC's check, the module's words), the calendar greys those days, quick picks outside are not offered. |
| `max` | `string` |  | The latest date (ISO); a later date is an error, the calendar greys those days. |
| `name` | `string` |  | The form field's name: one hidden input with the ISO date (RAC's autofill input gets none). |
| `id` | `string` |  | The element's id (a label elsewhere, aria-controls, tests). |
| `disabled` | `boolean` |  | Greys the field out: no typing, the calendar button is off. |
| `locale` | `string` |  | Locale of the segments (default de-CH: TT.MM.JJJJ). |
| `text` | `Partial<FormText>` |  | Overrides of the module's words for this field (calendar button, quick picks, date errors); the rest from FormTextProvider. |
| `help` | `ReactNode` |  | A sentence under the field that helps to fill it ("Komma oder Punkt, beides geht."). |
| `error` | `ReactNode` |  | The error under the field, a sentence with the way out ("Bitte einen Betrag eingeben."); it replaces the help, marks the field invalid and is linked to it (aria-describedby). |
| `className` | `string` |  | Classes on the field's frame (its width in a layout); never a look of its own. |

### DateRangePicker

A period from–to, typed (two date fields in one frame) or picked in one calendar (tap the start, then the end). Before `min`, after `max` and an end before the start are errors at once.

German search terms: Zeitraum, von bis, Periode, Ferien, Abrechnungszeitraum, Datumsbereich.

| Prop | Type | Default | Description |
|---|---|---|---|
| `value` (required) | `DateRangeValue \| null` |  | ISO start and end, null while empty or incomplete. |
| `onChange` (required) | `(value: DateRangeValue \| null) => void` |  | Called with start and end once both are complete, null when cleared. |
| `label` (required) | `ReactNode` |  | The visible label above the field (also its accessible name); never only a placeholder. |
| `min` | `string` |  | The earliest date (ISO); a start or end before it is an error, the calendar greys those days. |
| `max` | `string` |  | The latest date (ISO); a start or end after it is an error, the calendar greys those days. |
| `quick` | `readonly QuickRange[]` | `['thisMonth', 'lastMonth', 'thisYear']` | Quick picks (default this month, last month, this year); only those within min and max. |
| `startName` | `string` |  | Form field names of the two hidden inputs (ISO dates). |
| `endName` | `string` |  | Form field name of the hidden input with the end date (ISO). |
| `name` | `string` |  | The name a Form's errors use for this field. |
| `id` | `string` |  | The element's id (a label elsewhere, aria-controls, tests). |
| `disabled` | `boolean` |  | Greys the field out: no typing, the calendar button is off. |
| `locale` | `string` | `'de-CH'` | Locale of the segments (default de-CH: TT.MM.JJJJ). |
| `text` | `Partial<FormText>` |  | Overrides of the module's words for this field (calendar button, quick picks, date errors); the rest from FormTextProvider. |
| `help` | `ReactNode` |  | A sentence under the field that helps to fill it ("Komma oder Punkt, beides geht."). |
| `error` | `ReactNode` |  | The error under the field, a sentence with the way out ("Bitte einen Betrag eingeben."); it replaces the help, marks the field invalid and is linked to it (aria-describedby). |
| `className` | `string` |  | Classes on the field's frame (its width in a layout); never a look of its own. |

## Changes

- v1.44.3: `DateField`/`DatePicker` segments take a tap at least a target wide (44 px on a phone, 36 with a mouse), centred on the digits; the digits keep their width, neighbours share the overlap.
- v1.44.1: A `DateField`/`DatePicker` segment (day, month, year) takes a tap over the field's full height (44 px on a phone) instead of its 30 px text box; nothing changes visually.
- v1.40.0: `DatePicker`: without `quick`, a field whose `min` is today or later offers Heute, Morgen and Monatsende instead of Heute and Gestern (no past pick for a due date).

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Field](https://platform-upstream.github.io/app-foundation/components/field.md)
- [Form](https://platform-upstream.github.io/app-foundation/components/form.md)
- [Sheet](https://platform-upstream.github.io/app-foundation/components/sheet.md)
- [Amount field](https://platform-upstream.github.io/app-foundation/components/amount-field.md)
- [Forms](https://platform-upstream.github.io/app-foundation/patterns/forms.md)
