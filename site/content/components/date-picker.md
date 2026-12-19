---
title: Date picker
group: Inputs
summary: A date typed in segments or picked in a calendar that opens as a sheet on a phone and as a popover from 744, with quick picks; DateField without calendar, DateRangePicker for a period.
components: [DatePicker, DateField, DateRangePicker]
classes: [.ds-datefield, .ds-datefield--range, .ds-calendar, .ds-calpop, .ds-calsheet]
related: [components/field, components/form, components/sheet, components/amount-field, patterns/forms]
---

`DatePicker` is a date in the field frame: day, month and year are segments typed on the digit
keypad (↑/↓ step them), the button at the end opens the calendar. On a phone the calendar opens in
the module's [`Sheet`](../sheet/), from 744 in a popover at the field; it is loaded only when the
field is focused or pointed at, so it is not part of the first bundle. Quick picks (Heute, Gestern,
Monatsende) sit under it, only those between `min` and `max`. The value is an ISO date string.

<!-- example: date-picker/single -->

<!-- example: date-picker/due -->

## When to use

- A date near today: a booking date, a due date, an appointment: `DatePicker`.
- A date far back or one people know by heart (a birthday, a contract start): `DateField`, the segments without calendar.
- A period from–to (a statement, a holiday): `DateRangePicker`. In the calendar the first tap sets the start, the second the end.

## When not to use

- A month (a budget, a statement month): `MonthHead` or a `Segment`/`Select` of months.
- A relative choice (this month, last month, this year) without exact dates: `Segment` or `ChipRow`.
- A time of day: `Field type="time"` until the module has its own.

<!-- example: date-picker/range -->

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
