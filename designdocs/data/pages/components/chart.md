# Charts

> Charts people read values from: a course over time with axes, columns, shares, a legend, a ring.

Source: https://platform-upstream.github.io/app-foundation/components/chart/

Status: Stable · since v1.48.0 · last changed v1.48.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { LineChart, Bars, ShareBar, Legend, ProgressRing } from './foundation/DesignChart.js';
```

`LineChart` draws a course over time with a few round values on the right and calendar dates below.
A finger sideways, the mouse or the arrow keys show line, point, date and value; up and down still
scrolls the page. `Bars` are small columns with a reading line, `ShareBar` splits one whole,
`ProgressRing` shows one share, `Legend` names the series. They live in `DesignChart.tsx`.

**Example: A course to read.** Drag sideways, hover or use the arrow keys: the figure above follows. The gap in spring has no values.

```tsx
import { useState } from 'react';
import { Amount, Figure } from './foundation/Design.js';
import { LineChart, type ChartReading } from './foundation/DesignChart.js';

const VALUES = [18200, 18450, 18390, 18900, null, null, 19600, 19480, 20100, 20900, 20750, 21400, 22150];
const POINTS = VALUES.map((value, i) => ({ date: new Date(2025, 11 + i, 1), value }));
const day = (d: Date) => d.toLocaleDateString('de-CH', { day: 'numeric', month: 'long', year: 'numeric' });

export default function Example() {
  const [read, setRead] = useState<ChartReading | null>(null);
  return (
    <Figure label="Vermögen" value={<Amount value={read?.value ?? 22150} unit="CHF" hero decimals={0} />} delta={read ? day(read.date) : 'in 12 Monaten'}>
      <LineChart label="Vermögen" points={POINTS} area onRead={setRead} />
    </Figure>
  );
}
```

## When to use

- A balance, a net worth, a weight, a meter reading over weeks to years: `LineChart`; `step` for balances.
- A sum per day, month or year: `Bars`, with `goal` where there is one.
- Up to six parts of one whole: `ShareBar`.
- One share as a page's or tile's figure: `ProgressRing`; in a row `Progress`.

## When not to use

- A course beside a figure, only its direction matters: `Spark`.
- More than two series, two scales, candles or a zoom by hand: the app's own chart, coloured with `useChartPalette()`.
- Close values to compare: rows with amounts.

**Example: Columns with a goal.** The last column in full colour, its name and value above; finger, mouse and arrow keys read the others.

```tsx
import { Bars } from './foundation/DesignChart.js';

const STEPS = [6240, 9120, 4380, 11020, 7650, 8890, 7240];
const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

export default function Example() {
  return (
    <div className="ds-pane">
      <Bars label="Schritte je Tag" goal={{ value: 8000, label: 'Ziel 8’000' }} items={STEPS.map((value, i) => ({ value, label: DAYS[i] ?? '' }))} />
    </div>
  );
}
```

**Example: Shares and a ring.** The parts of one whole with their legend; one share as a ring.

```tsx
import { ProgressRing, ShareBar } from './foundation/DesignChart.js';

export default function Example() {
  return (
    <div className="ds-pane ds-stack">
      <ShareBar label="Ausgaben Dezember" parts={[
        { label: 'Wohnen', value: 1850, color: 1 }, { label: 'Lebensmittel', value: 912, color: 3 },
        { label: 'Vorsorge', value: 588, color: 5 }, { label: 'Übriges', value: 410, color: 'neutral' },
      ]} />
      <ProgressRing size="lg" label="Schritte heute" value={6240} max={8000} valueText="6’240 von 8’000">6’240<small>von 8’000</small></ProgressRing>
    </div>
  );
}
```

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

## Props

### LineChart

A course over time to read values from: few round values on the right, calendar dates below, gaps where values are missing. A finger sideways, the mouse or the arrow keys show line, dot, date and value (`onRead`, or a line above the chart); up and down still scrolls. Another span of the same course (1 year to 5) zooms in 300 ms: each label moves with its value, so none is ever wrong.

German search terms: Verlauf, Diagramm, Kurve, Achse, ablesen, Zeitraum, Vermögen, Saldo.

| Prop | Type | Default | Description |
|---|---|---|---|
| `points` (required) | `ChartPoint[]` |  | The course: a date and a value each. A null value is a gap. Handing over another span of the same course zooms to it; a different course fades in. |
| `label` (required) | `string` |  | What the line shows ("Nettovermögen"): the start of its name, the table's column. |
| `compare` | `{ label: string; points: ChartPoint[] }` |  | A second course on the same scale, dashed and grey: the year before (its dates moved to this year), the money paid in. |
| `onRead` | `(reading: ChartReading \| null) => void` |  | Called with the date and value under the finger, mouse or keys, and with null when it ends: the large figure above the chart follows. Without it the chart shows the reading in a line of its own. Keep that state in a small component around figure and chart, so a drag redraws only those. |
| `area` | `boolean` | `false` | Fills the area under the line, down to zero. |
| `step` | `boolean` | `false` | The line stays level until the next value (a balance), instead of a straight way to it. |
| `zero` | `boolean` | `false` | Takes 0 into the scale. |
| `color` | `SeriesColor` |  | The line's colour: a data slot (1 to 8) or a tone; default the brand's series colour. |
| `format` | `(value: number) => string` | `plainNumber` | A value in words, for the reading, the name and the table (default de-CH: "170’537"). |
| `formatScale` | `(value: number, step: number) => string` | `scaleNumber` | A value on the scale, shorter ("150’000", "150k"); `step` is the distance between two lines. |
| `formatDate` | `(date: Date) => string` |  | A date in words, for the reading, the name and the table (default "12. März 2026"). |
| `formatTick` | `(date: Date, span: number) => string` |  | A date on the axis; `span` is the shown time in ms (default "8. Dez.", "Okt.", "2026"). |
| `locale` | `string` | `'de-CH'` | The locale of the default dates (default "de-CH"). |
| `masked` | `boolean` | `false` | Privacy: the line stays, every value is dots, nothing can be read. |
| `table` | `'hidden' \| 'visible'` | `'hidden'` | The values as a table: a button for screen readers and the keyboard, seen once focused (`hidden`, the default), or for everybody under the chart (`visible`). |
| `words` | `Partial<LineChartWords>` |  | The chart's own words, German by default. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### Bars

Small columns, one per day, month or year, from a zero line: the last (or `picked`) one in full colour, its name and value in a line of fixed height above. Finger, mouse and arrow keys read the others.

German search terms: Säulen, Balken, Diagramm, je Tag, je Monat, Ziel.

| Prop | Type | Default | Description |
|---|---|---|---|
| `items` (required) | `BarItem[]` |  | The bars, oldest first. |
| `label` (required) | `string` |  | What the bars show ("Schritte je Tag"): the chart's name. |
| `goal` | `{ value: number; label: string }` |  | The value to reach: a dashed line across the bars, named in the reading line. |
| `color` | `SeriesColor` |  | The bars' colour: a data slot (1 to 8) or a tone; default the brand's series colour. |
| `picked` | `number \| null` |  | The index of the chosen bar (full colour); default the last one. |
| `onPick` | `(index: number) => void` |  | A tap, click or Enter chooses a bar. Without it a tap shows the value for a moment. |
| `onRead` | `(index: number \| null) => void` |  | Called with the index under the finger, mouse or keys, and with null when it ends. |
| `bare` | `boolean` | `false` | Hides the line with name and value above the bars (the app shows it itself, with `onRead`). |
| `format` | `(value: number) => string` | `plainNumber` | A value in words (default de-CH: "8’240"). |
| `emptyText` | `string` | `'Noch keine Werte'` | Without any bar (default "Noch keine Werte"). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### ShareBar

One whole in parts: a bar with small gaps and a legend with the shares (they add up to 100 %).

German search terms: Anteile, Verteilung, Balken, Prozent, Aufteilung.

| Prop | Type | Default | Description |
|---|---|---|---|
| `parts` (required) | `ShareBarPart[]` |  | The parts of one whole, largest first; more than six fold into "Übrige" (`neutral`). |
| `label` (required) | `string` |  | What is shared ("Ausgaben Dezember"): the bar's name; the parts follow it. |
| `format` | `(value: number, percent: number) => string` | `(_, percent) => `${percent} %`` | A part in the legend and the name, from its value and its whole percent (default "42 %"). |
| `legend` | `boolean` | `true` | The legend under the bar (default true); false where the rows below name the parts. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### Legend

Which colour is which series: a mark and a name, optionally the value; with `onToggle` a switch each.

German search terms: Legende, Reihen, Farben, Serie, ausblenden.

| Prop | Type | Default | Description |
|---|---|---|---|
| `items` (required) | `LegendItem[]` |  | The series in the chart's order. |
| `hidden` | `string[]` | `[]` | The ids of the series that are switched off (muted, struck mark). |
| `onToggle` | `(id: string) => void` |  | Makes every entry a switch (44 high on touch) that shows or hides its series. |
| `label` | `string` | `'Legende'` | The list's name for screen readers ("Legende"). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### ProgressRing

A share as a ring with the value in its middle; `Progress` is the bar for a row.

German search terms: Ring, Fortschritt, Kreis, Ziel, Prozent.

| Prop | Type | Default | Description |
|---|---|---|---|
| `value` (required) | `number` |  | How far, from 0 to `max`; the ring stops at full. |
| `label` (required) | `string` |  | The ring's name for screen readers ("Schritte heute"). |
| `max` | `number` | `1` | The full value (default 1: `value` is a fraction). |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | 48 (sm), 88 (md, default) or 104 (lg) across. |
| `tone` | `Tone` |  | The ring's colour (warning, negative, positive); default the indicator colour. |
| `valueText` | `string` |  | The value in words for screen readers ("6’240 von 8’000"); default the percentage. |
| `children` | `ReactNode` |  | In the middle: the value, and in lg a short line under it (`<small>`, up to 10 characters). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Changes

- v1.48.0: `LineChart` and `Spark` with `area`: the area fades out towards the bottom.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Small charts](https://platform-upstream.github.io/app-foundation/components/charts.md)
- [Hero](https://platform-upstream.github.io/app-foundation/components/hero.md)
- [Colour](https://platform-upstream.github.io/app-foundation/foundations/colour.md)
- [Numbers](https://platform-upstream.github.io/app-foundation/content/numbers.md)
