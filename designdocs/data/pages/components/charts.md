# Small charts

> Small charts without axes: a course line, a row of tiny bars, a share of a whole.

Source: https://platform-upstream.github.io/app-foundation/components/charts/

Status: Stable · since v1.23.0 · last changed v1.48.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Spark, Ticks, Progress } from './foundation/Design.js';
```

The module draws three small charts in the series colour of the brand. `Spark` is a course line
(and area) in its box, `Ticks` one tiny bar per value, `Progress` a bar filled to a share. Each
sits beside or under a number that says the same in words.

**Example: Spark lines.** A course without axes; area fills under the line, zero draws the zero line when values cross it, dot marks the last value.

```tsx
import { Spark } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-pane ds-stack">
      <Spark values={[8, 7.6, 8.1, 7.9, 8.4, 8.2, 8.9, 8.24]} label="Saldo 8 Wochen, zuletzt CHF 8’240" />
      <Spark values={[3, 4, 3.5, 5, 5.5, 6.2, 7, 8.4, 9.6]} area label="Vermögen 12 Monate, steigend" />
      <Spark values={[1.2, 0.4, -0.8, -0.3, 0.6, 1.4, 0.9]} zero dot={false} label="Saldo pro Monat, um null" />
    </div>
  );
}
```

## When to use

- The course behind a figure (a balance over weeks, wealth over a year): `Spark`, in a `Figure`, a `StatBand` item's `aside` or under a `Hero`.
- Counts per day or hour (runs, jobs, incidents): `Ticks`; `picked` marks the bar the figure reads out.
- A budget spent, a project done, a quota used: `Progress` with `value` and `max`.

## When not to use

- A chart people read values from: `LineChart` or `Bars`; anything more complex is the app's own chart, coloured with `useChartPalette()`.
- A change as a number: `Trend`.
- A wait of unknown length: a `busy` button or a `Skeleton`; `Progress` is for a share, not for loading.
- Steps of a flow: a list or a `Segment`, not a progress bar.

**Example: Ticks.** One bar per value, the last in full colour, beside the words that say it; picked marks the bar the words read out. Pick a day below.

```tsx
import { useState } from 'react';
import { Group, Row, Segment, Ticks } from './foundation/Design.js';

const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'] as const;
const RUNS = [3, 5, 2, 6, 4, 0, 5];
const FAILS = [0, 1, 0, 0, 2, 0, 1];

export default function Example() {
  const [day, setDay] = useState<string>('So');
  const picked = DAYS.indexOf(day as (typeof DAYS)[number]);
  return (
    <div className="ds-stack">
      <Group label="Diese Woche">
        <Row title={`${RUNS[picked] ?? 0} Läufe`} subtitle={`am ${day}`} value={<Ticks values={RUNS} tall picked={picked} />} />
        <Row title="4 Fehler" subtitle="in 7 Tagen" value={<Ticks values={FAILS} tone="negative" />} />
      </Group>
      <Segment wide label="Tag" value={day} onChange={setDay} options={DAYS.map((d) => ({ value: d, label: d }))} />
    </div>
  );
}
```

**Example: Progress.** A share of a whole: value of max (default 1), text above the bar, tone for a budget near its end, thin inside a row.

```tsx
import { Progress } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-pane ds-stack">
      <Progress value={616} max={1867} label="Lebensmittel ausgegeben" text="Lebensmittel CHF 616 von 1’867" />
      <Progress value={0.94} tone="warning" label="Ausgehen" text="Ausgehen 94 %" />
      <Progress value={0.62} thin label="Projekt Nord" text="Projekt Nord 62 %" />
    </div>
  );
}
```

## Rules

- MUST `charts.words` Every chart stands beside or under its value in words; the chart alone never carries a number.
- MUST `charts.progress-label` `Progress` always has a `label` (its accessible name) and, where people read it, a `text` with the value ("Ausgehen 94 %").
- MUST `charts.spark-label` A `Spark` that stands on its own gets a `label` that says what it shows and where it ends; inside a `StatBand` aside it stays decorative.
- SHOULD `charts.tone` `Progress tone` and `Ticks tone` only when the state calls for it (`warning` near a limit, `negative` for incidents); the default series colour otherwise.
- SHOULD `charts.zero` `Spark zero` when values cross zero, so above and below read at once.
- NEVER `charts.own-colours` No own colours, gradients or SVG for these: the module's charts follow brand, light and dark.

## Do and don't

**Do:** Each bar says what it is and how full.

```tsx
import { Progress } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-pane ds-stack">
      <Progress value={0.33} label="Lebensmittel" text="Lebensmittel 33 %" />
      <Progress value={0.94} tone="warning" label="Ausgehen" text="Ausgehen 94 %" />
    </div>
  );
}
```

**Don't:** Bars without words: nobody knows the category or the share.

```tsx
import { Progress } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-pane ds-stack">
      <Progress value={0.33} label="Lebensmittel" />
      <Progress value={0.94} tone="warning" label="Ausgehen" />
    </div>
  );
}
```

## Accessibility

- `Progress` renders `role="progressbar"` with `aria-label`, `aria-valuemin` 0, `aria-valuemax` and `aria-valuenow`.
- `Spark` with `label` is `role="img"` with that name; without it is `aria-hidden`.
- `Ticks` are always `aria-hidden`: the value beside them carries the meaning.
- Colour is never the only carrier: a warning bar also says its percentage in `text`.

## Content

- Progress `text`: the category and the value, the number last ("Lebensmittel CHF 616 von 1’867", "Projekt Nord 62 %").
- Spark `label`: what and over which time, plus the last value or the direction ("Saldo 8 Wochen, zuletzt CHF 8’240").

## Props

### Spark

A small course line (and area) without axes; charts with axes stay the app's. The line is drawn in a stretched 100 × 100 box; the end dot is an element, so it stays round.

German search terms: Verlauf, Kurve, Linie, Diagramm, Trend, Entwicklung.

| Prop | Type | Default | Description |
|---|---|---|---|
| `values` (required) | `Array<number \| null>` |  | The course, oldest first; fewer than two values render nothing. null is a gap in the line. |
| `area` | `boolean` | `false` | Fills the area under the line. |
| `zero` | `boolean` | `false` | Takes 0 into the scale and draws a dashed zero line when the values cross it. |
| `dot` | `boolean` | `true` | A dot on the last value (default true). |
| `color` | `SeriesColor` |  | The line's colour: a data slot (1 to 8) or a tone; default the brand's series colour. |
| `label` | `string` |  | Makes the line an image with this name; without it decorative (the value says it). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### Ticks

Tiny bars for a figure's `aside` (runs per day, jobs per hour): one bar per value, the last one full colour; `picked` marks the one the value reads out. Decoration: the value says it.

German search terms: Balken, Diagramm, Verlauf, Mini-Diagramm, Häufigkeit.

| Prop | Type | Default | Description |
|---|---|---|---|
| `values` (required) | `number[]` |  | One bar per value, scaled to the largest; 0 or less is a zero mark. |
| `tone` | `Tone` |  | The bars' colour (warning, negative, positive); default the chart series colour. |
| `tall` | `boolean` |  | 30 high instead of 18. |
| `picked` | `number \| null` |  | The index of the bar the value reads out (marked, the others muted); null or absent: none. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### Progress

A bar that fills up to a share of a whole (a budget, an import), with its name and an optional line above.

German search terms: Fortschritt, Fortschrittsbalken, Anteil, Prozent, Budget, verbraucht, Ladebalken.

| Prop | Type | Default | Description |
|---|---|---|---|
| `value` (required) | `number` |  | How far, from 0 to `max`; the bar clamps outside that range. |
| `label` (required) | `string` |  | The progress bar's name for screen readers ("Budget Lebensmittel"). |
| `max` | `number` | `1` | The full value (default 1: `value` is a fraction). |
| `tone` | `Tone` |  | The bar's colour (warning, negative, positive); default the indicator colour. |
| `thin` | `boolean` |  | 2 high instead of 6. |
| `text` | `ReactNode` |  | A visible line above the bar ("CHF 320 von 500"). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Related

- [Charts](https://platform-upstream.github.io/app-foundation/components/chart.md)
- [Stat band and figure](https://platform-upstream.github.io/app-foundation/components/stat-band.md)
- [Amount and trend](https://platform-upstream.github.io/app-foundation/components/amount.md)
- [Colour](https://platform-upstream.github.io/app-foundation/foundations/colour.md)
- [Hero](https://platform-upstream.github.io/app-foundation/components/hero.md)
