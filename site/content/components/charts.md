---
title: Small charts
group: Figures
summary: "Small charts without axes: a course line, a row of tiny bars, a share of a whole."
blurb: A course, tiny bars or a share of a whole.
components: [Spark, Ticks, Progress]
classes: [.ds-spark, .ds-spark__line, .ds-spark__area, .ds-spark__dot, .ds-ticks, .ds-ticks--tall, .ds-progress, .ds-progress--thin, .ds-progress__label]
related: [components/chart, components/stat-band, components/amount, foundations/colour, components/hero]
---

The module draws three small charts in the series colour of the brand. `Spark` is a course line
(and area) in its box, `Ticks` one tiny bar per value, `Progress` a bar filled to a share. Each
sits beside or under a number that says the same in words.

<!-- example: charts/spark -->

## When to use

- The course behind a figure (a balance over weeks, wealth over a year): `Spark`, in a `Figure`, a `StatBand` item's `aside` or under a `Hero`.
- Counts per day or hour (runs, jobs, incidents): `Ticks`; `picked` marks the bar the figure reads out.
- A budget spent, a project done, a quota used: `Progress` with `value` and `max`.

## When not to use

- A chart people read values from: `LineChart` or `Bars`; anything more complex is the app's own chart, coloured with `useChartPalette()`.
- A change as a number: `Trend`.
- A wait of unknown length: a `busy` button or a `Skeleton`; `Progress` is for a share, not for loading.
- Steps of a flow: a list or a `Segment`, not a progress bar.

<!-- example: charts/ticks -->

<!-- example: charts/progress -->

## Rules

- MUST `charts.words` Every chart stands beside or under its value in words; the chart alone never carries a number.
- MUST `charts.progress-label` `Progress` always has a `label` (its accessible name) and, where people read it, a `text` with the value ("Ausgehen 94 %").
- MUST `charts.spark-label` A `Spark` that stands on its own gets a `label` that says what it shows and where it ends; inside a `StatBand` aside it stays decorative.
- SHOULD `charts.tone` `Progress tone` and `Ticks tone` only when the state calls for it (`warning` near a limit, `negative` for incidents); the default series colour otherwise.
- SHOULD `charts.zero` `Spark zero` when values cross zero, so above and below read at once.
- NEVER `charts.own-colours` No own colours, gradients or SVG for these: the module's charts follow brand, light and dark.

## Do and don't

::: do charts/do-progress-text
Each bar says what it is and how full.
:::

::: dont charts/dont-progress-bare
Bars without words: nobody knows the category or the share.
:::

## Accessibility

- `Progress` renders `role="progressbar"` with `aria-label`, `aria-valuemin` 0, `aria-valuemax` and `aria-valuenow`.
- `Spark` with `label` is `role="img"` with that name; without it is `aria-hidden`.
- `Ticks` are always `aria-hidden`: the value beside them carries the meaning.
- Colour is never the only carrier: a warning bar also says its percentage in `text`.

## Content

- Progress `text`: the category and the value, the number last ("Lebensmittel CHF 616 von 1’867", "Projekt Nord 62 %").
- Spark `label`: what and over which time, plus the last value or the direction ("Saldo 8 Wochen, zuletzt CHF 8’240").
