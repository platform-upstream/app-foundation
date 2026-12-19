---
title: Stat band and figure
group: Figures
summary: StatBand sets a few key figures side by side under a page head; Figure is one figure with its period, value, change and course.
components: [StatBand, Figure]
classes: [.ds-stats, .ds-stats--hero, .ds-stats--inline, .ds-stat, .ds-stat__label, .ds-stat__value, .ds-stat__delta, .ds-stat__context, .ds-stat__aside, .ds-figure, .ds-figure__head, .ds-figure__label]
related: [components/amount, components/charts, components/hero, components/segment, components/skeleton]
---

A `StatBand` shows two to four key figures of a page side by side, parted by hairlines. Its
columns come from the number of figures and the band's own width, never from the values, so the
band keeps its shape when the data arrive. A `Figure` is one figure in its own box: a label with a
period switch, the value, a change and a small course.

<!-- example: stat-band/basic -->

## When to use

- The few numbers that sum up a page (open, due, overdue; in, out, rate): `StatBand items`, at the top of an overview; `hero` for large values.
- A figure that opens its list: `href` or `onClick` on the item (the whole figure becomes the link).
- A small course beside a value: `aside` with `Spark` or `Ticks`.
- One control for one figure (clear, stop): `action`, a small `Button`.
- A compact band in a panel or a stage: `inline` (value and label on one line).
- One main figure with a period choice and its course: `Figure` with `tools` (an inline `Segment`), `delta` (a `Trend`) and a `Spark` as child.

## When not to use

- Facts of one thing (dates, owners, references): `KeyValue`.
- A long list of numbers: a `Group` of `Row value` or a `Table`.
- A chart with axes: the app's own chart (colours from `useChartPalette`).
- A single amount at the head of a detail: `Hero` with `Amount hero` in `sub`.

<!-- example: stat-band/rich -->

<!-- example: stat-band/figure -->

## Rules

- MUST `stat-band.few` Two to four figures per band; more figures belong in a list.
- MUST `stat-band.loading` While data load, the band renders with `loading` (or the item's `loading`) and its final items, not a spinner or an empty band: the placeholders hold the final size.
- MUST `stat-band.action-outside` An `action` is never inside the figure's link; use the item's `action`, not a button in `label` or `value`.
- MUST `stat-band.amount` Money in `value` is an `Amount` with `decimals={0}` where cents do not matter.
- SHOULD `stat-band.tone` Use `tone` only where the figure calls for attention (`warning`, `negative`) or is money in (`positive`); most figures stay ink.
- SHOULD `stat-band.aside-decoration` `aside` charts are decoration: the value and `context` say in words what the chart shows.
- SHOULD `stat-band.figure-tools` A `Figure`'s period switch is a `Segment inline` in `tools`, not a separate control above it.
- NEVER `stat-band.wrap-own` No own grid or flex row around figures: the band fits values to their columns and shrinks them together.

## Do and don't

::: do stat-band/do-few
Three figures, colour only where something needs attention.
:::

::: dont stat-band/dont-many
Seven figures, each in a colour: nothing stands out and the band wraps into a table.
:::

## Accessibility

- `StatBand` renders a description list: each label is a `<dt>`, value, delta and context are `<dd>`s, so they are read together.
- A figure with `href` is a link, with `onClick` a button; the label is its name and target (at least 44 high).
- `aside` is `aria-hidden`; while `loading` the band sets `aria-busy`.
- `Figure` renders a `<section>` whose label is an `<h2>`; keep the heading order of the page.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves to the next figure link or action |
| Enter | Opens a figure link or presses a figure button |
| Space | Presses a figure button or action |

## Content

- Label: a short noun phrase, sentence case ("Diese Woche fällig"); never hyphenated.
- Value: the number with its unit; percentages with a space before % ("31 %").
- `context`: when or of what, in a few words ("seit 1. Januar", "von 12").
- `delta`: the change and its comparison ("+4 % ggü. November").
