---
title: Charts
group: Figures
summary: "Charts people read values from: a course over time with axes, columns, shares, a legend, a ring."
blurb: A course over time, columns, shares, a ring.
components: [LineChart, Bars, ShareBar, Legend, ProgressRing]
classes: [.ds-chart, .ds-bars, .ds-share, .ds-legend, .ds-ring]
related: [components/charts, components/hero, foundations/colour, content/numbers]
---

`LineChart` draws a course over time with a few round values on the right and calendar dates below.
A finger sideways, the mouse or the arrow keys show line, point, date and value; up and down still
scrolls the page. `Bars` are small columns with a reading line, `ShareBar` splits one whole,
`ProgressRing` shows one share, `Legend` names the series. They live in `DesignChart.tsx`.

<!-- example: chart/line -->

## When to use

- A balance, a net worth, a weight, a meter reading over weeks to years: `LineChart`; `step` for balances.
- A sum per day, month or year: `Bars`, with `goal` where there is one.
- Up to six parts of one whole: `ShareBar`.
- One share as a page's or tile's figure: `ProgressRing`; in a row `Progress`.

## When not to use

- A course beside a figure, only its direction matters: `Spark`.
- More than two series, two scales, candles or a zoom by hand: the app's own chart, coloured with `useChartPalette()`.
- Close values to compare: rows with amounts.

<!-- example: chart/bars -->

<!-- example: chart/share -->

## Rules

- MUST `chart.figure` With `onRead` the large figure above follows the finger, and its date takes the place of a line that is always there: nothing moves.
- MUST `chart.gap` A missing value is `null`, never 0 and never left out: the line shows the gap.
- MUST `chart.default-year` A period choice starts on one year; the last choice may be remembered.
- MUST `chart.same-days` Points of a longer period keep the days and values of the shorter one: only then a change of period zooms.
- SHOULD `chart.one-component` Keep the reading's state in a small component around figure and chart, so a drag redraws only those.
- SHOULD `chart.unit` `format` carries the unit; the scale stays without it.
- NEVER `chart.neighbours` Data slots 3 and 4 never stand side by side in a `ShareBar` or in bar parts: too close to tell apart.

## Accessibility

- The plot is a `role="slider"`: arrows move one point, with Shift a tenth (at most ten), Home and End to the ends, Escape ends the reading. Its value text says date and value.
- Its name says start, end, low and high. The values are there as a table: a button for screen readers and the keyboard, or visible with `table="visible"`.
- With reduced motion another period is there at once.
- `masked` hides every value, in the name and the table too.

## Content

- `label`: what the line shows ("Nettovermögen"), without "Verlauf" or the period.
- A comparison names its period: "Vorjahr", "2025".
