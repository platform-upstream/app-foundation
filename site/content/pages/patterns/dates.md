---
title: Dates and periods
summary: Dates entered with the phone's picker, periods chosen with a Segment and named by MonthHead, recent times relative and everything else written out in de-CH.
order: 15
related: [content/numbers, components/field, components/segment, components/section-head, patterns/money]
---

Dates appear as input (a due date, a period of one's own), as the frame of a list (a month, a
year) and in rows (when something happened or is due). Each has its form.

<!-- example: patterns-dates/period -->

## Periods

- A `Segment` over the list picks the kind of period: Woche, Monat, Jahr (and "Eigener" for a
  range of one's own). It switches at once and keeps the list's place.
- `MonthHead` names the period shown with its count and its sum; `DayHead` parts a long list by
  day with the day's sum. Both write the date out: "Dezember 2026", "Freitag, 18. Dezember".
- The current period is the default; the chosen period lives in the address, like a filter
  (Patterns, Search and filter).
- A figure's own period (a chart, a `Figure`) takes an `inline` Segment beside its label.

## Entering dates

<!-- example: patterns-dates/range -->

- A date is `<Field type="date">`: the phone's own picker, the value as `YYYY-MM-DD`, shown in the
  device's format. No typed date with a format hint, no own calendar.
- A range is two date fields in a `FieldRow` ("Von", "Bis"); `min` on the second keeps the picker
  after the first, and the check runs when the second is left (Patterns, Validation).
- A date that is almost always today or the due date is prefilled.

## Writing dates

<!-- example: patterns-dates/relative -->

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
