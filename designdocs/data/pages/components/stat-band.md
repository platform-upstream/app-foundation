# Stat band and figure

> StatBand sets a few key figures side by side under a page head; Figure is one figure with its period, value, change and course.

Source: https://platform-upstream.github.io/app-foundation/components/stat-band/

Status: Stable · since v1.23.0 · last changed v1.32.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { StatBand, Figure } from './foundation/Design.js';
```

A `StatBand` shows two to four key figures of a page side by side, parted by hairlines. Its
columns come from the number of figures and the band's own width, never from the values, so the
band keeps its shape when the data arrive. A `Figure` is one figure in its own box: a label with a
period switch, the value, a change and a small course.

**Example: A band of figures.** Figures side by side, parted by hairlines; two a row on a phone. A figure may carry a tone, a delta and a context line.

```tsx
import { Amount, StatBand } from './foundation/Design.js';

export default function Example() {
  return (
    <StatBand
      items={[
        { label: 'Einnahmen', value: <Amount value={7400} unit="CHF" decimals={0} />, tone: 'positive', context: 'Dezember' },
        { label: 'Ausgaben', value: <Amount value={-5120} unit="CHF" decimals={0} />, context: 'Dezember' },
        { label: 'Sparquote', value: '31 %', delta: '+4 % ggü. November', deltaTone: 'positive' },
      ]}
    />
  );
}
```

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

**Example: Icons, charts, a link and an action.** icon before the label, aside for a small chart, href or onClick opens the figure's list, action is one control beside it; loading keeps the band's height.

```tsx
import { useState } from 'react';
import { Button, Spark, StatBand, Ticks } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

export default function Example() {
  const [loading, setLoading] = useState(false);
  const reload = () => {
    setLoading(true);
    setTimeout(() => setLoading(false), 1600);
  };
  return (
    <div className="ds-stack">
      <StatBand
        loading={loading}
        items={[
          { label: 'Läufe', icon: 'refresh', value: '42', context: 'heute', aside: <Ticks values={[3, 5, 2, 6, 4, 7, 5]} />, onClick: () => toast('Läufe') },
          { label: 'Vorfälle', icon: 'alert', value: '0', context: 'offen · 0 in 7 Tagen', aside: <Ticks values={[0, 1, 0, 0, 2, 0, 0]} /> },
          { label: 'Speicher', icon: 'database', value: '71 %', delta: '+3 % seit gestern', deltaTone: 'negative', aside: <Spark values={[52, 60, 58, 66, 71]} />, action: <Button size="small" onClick={() => toast('Geleert')}>Leeren</Button>, wide: true },
        ]}
      />
      <div className="ds-actions--row">
        <Button size="compact" icon="refresh" busy={loading} onClick={reload}>Neu laden</Button>
      </div>
    </div>
  );
}
```

**Example: A figure with its period.** Figure puts the label and an inline Segment on one line, the value, a change and a course under it.

```tsx
import { useState } from 'react';
import { Amount, Figure, Segment, Spark, Trend } from './foundation/Design.js';

const PERIODS = [
  { value: '1m', label: '1 M' },
  { value: '1y', label: '1 J' },
  { value: 'all', label: 'Alles' },
];

export default function Example() {
  const [period, setPeriod] = useState('1y');
  return (
    <Figure
      label="Nettovermögen"
      tools={<Segment inline label="Zeitraum" value={period} onChange={setPeriod} options={PERIODS} />}
      value={<Amount value={96420.5} unit="CHF" hero />}
      delta={<Trend value={8.4} label="Veränderung" context="seit Dezember 2025" />}
    >
      <Spark values={[3, 4, 3.5, 5, 5.5, 6.2, 7, 8.4, 9.6]} area label="Verlauf 12 Monate" />
    </Figure>
  );
}
```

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

**Do:** Three figures, colour only where something needs attention.

```tsx
import { StatBand } from './foundation/Design.js';

export default function Example() {
  return (
    <StatBand items={[
      { label: 'Im Eingang', value: 8 },
      { label: 'Diese Woche fällig', value: 2, tone: 'warning' },
      { label: 'Überfällig', value: 1, tone: 'negative' },
    ]} />
  );
}
```

**Don't:** Seven figures, each in a colour: nothing stands out and the band wraps into a table.

```tsx
import { StatBand } from './foundation/Design.js';

export default function Example() {
  return (
    <StatBand items={[
      { label: 'Im Eingang', value: 8 },
      { label: 'Diese Woche fällig', value: 2, tone: 'warning' },
      { label: 'Überfällig', value: 1, tone: 'negative' },
      { label: 'Abgelegt', value: 214, tone: 'positive' },
      { label: 'Geteilt', value: 12, tone: 'neutral' },
      { label: 'Gelöscht', value: 3, tone: 'negative' },
      { label: 'Entwürfe', value: 5, tone: 'warning' },
    ]} />
  );
}
```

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

## Props

### StatBand

Figures side by side, parted by hairlines; a figure that wraps to the next line starts without a line before it and on the same edge as the first. The columns do not follow the values: two a row on a phone, from 744 as many as fit at --ds-stat-basis, so the band keeps its shape when the data come; a value wider than its column shrinks with the band's others. `inline`: value and label on one line (a compact band in a panel or a stage). `loading`: every figure waits for the same data.

German search terms: Kennzahlen, Zahlen, Übersicht, Werte, Statistik, Summe.

| Prop | Type | Default | Description |
|---|---|---|---|
| `items` (required) | `StatItem[]` |  |  |
| `hero` | `boolean` |  |  |
| `inline` | `boolean` |  |  |
| `loading` | `boolean` |  |  |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |
| `link` | `TabsLink` |  |  |

### Figure

A figure: its label with tools on one line (an inline Segment for the period), the value, a change and a course (Spark) under it.

German search terms: Kennzahl, Zahl, Wert, Zeitraum, Diagramm.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `ReactNode` |  |  |
| `value` (required) | `ReactNode` |  |  |
| `tools` | `ReactNode` |  |  |
| `delta` | `ReactNode` |  |  |
| `children` | `ReactNode` |  | The content. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Changes

- v1.32.0: `StatBand`: in a band below `--ds-cq-stats` (two figures a row) a figure's `action` stands under the figure on its text edge (it covered the label "Fehler" at 390).
- v1.29.0: `StatBand`: a figure with `aside` or `action` keeps its `delta` and `context` under the chart over the figure's full width (the chart's and the action's columns included; they stood in the first column beside an empty room and a context was cut after two lines at 46-83 px). Value and label stay beside the chart. Screenshots of such figures change: the context is wider and wraps less.
- v1.27.0: `StatBand`: the columns follow the band's own width (a container query on `.ds-stats`, `--ds-cq-stats` 552 = four figures at `--ds-stat-basis` and their gaps), no longer the window's (`width < 744px`). A band in a sheet or a side column on a desktop goes two a row like on a phone (four figures in a 450 sheet were three and one); a band wider than 552 in a window under 744 (a phone in landscape) puts its figures side by side. `.ds-stats` (not `inline`) is now an inline-size container: it takes its width from its parent, so a band inside a box that sizes to its content (an `inline-flex`, a float, an `auto` grid column) needs a width there.
- v1.27.0: `StatBand loading`: the value's `.ds-stat__num` is there while loading too (the placeholder inside it) and one line of the value's type high, so its box does not move when the number comes (it was 17 px high and 5 px lower: a `cls` source in every band). App CSS that selects `.ds-stat__value > .ds-skel--stat` adds the level (`.ds-stat__num > .ds-skel--stat`).

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Amount and trend](https://platform-upstream.github.io/app-foundation/components/amount.md)
- [Small charts](https://platform-upstream.github.io/app-foundation/components/charts.md)
- [Hero](https://platform-upstream.github.io/app-foundation/components/hero.md)
- [Segment](https://platform-upstream.github.io/app-foundation/components/segment.md)
- [Skeleton](https://platform-upstream.github.io/app-foundation/components/skeleton.md)
