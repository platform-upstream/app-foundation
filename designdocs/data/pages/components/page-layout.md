# Page layout

> The page's columns: overview with a side column, list beside detail, balanced boxes, running text.

Source: https://platform-upstream.github.io/app-foundation/components/page-layout/

Status: Stable · since v1.23.0 · last changed v1.48.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { PageLayout, SplitView, Stacks, Prose } from './foundation/Design.js';
```

Four blocks lay out a page's content inside `.ds-content`. They take their columns from the
content's width (container queries on `.ds-content`), not from the window, so the same page works
beside a sidebar, in a split detail and on a phone.

**Example: Overview with a side column.** `PageLayout` with `main` and `aside`. From the split breakpoint (content at least 820 wide) the aside stands at the right, 360 wide; below it follows the main.

```tsx
import { Group, KeyValue, PageLayout, Row, SectionHead } from './foundation/Design.js';

export default function Example() {
  return (
    <PageLayout
      main={(
        <section>
          <SectionHead title="Offen" count={3} />
          <Group>
            <Row title="Stromrechnung März" subtitle="Fällig am 31. März" value="CHF 1’240.50" />
            <Row title="Offerte Acme" subtitle="Fällig am 4. April" value="CHF 380.00" />
            <Row title="Miete Projekt Nord" subtitle="Fällig am 1. April" value="CHF 2’100.00" />
          </Group>
        </section>
      )}
      aside={(
        <section>
          <SectionHead title="Diesen Monat" />
          <KeyValue items={[{ label: 'Offen', value: 'CHF 3’720.50' }, { label: 'Bezahlt', value: 'CHF 5’012.20' }]} />
        </section>
      )}
    />
  );
}
```

## When to use

- An overview with a main list and a few facts or figures beside it: `PageLayout main aside`; `start` puts the side column on the left.
- A detail page with text and facts: `PageLayout variant="detail"` (reading column, facts column, `extra` for history or links).
- A list whose entries open beside it on a desktop: `SplitView`; `variant="wide"` for a reader (`1fr : 1.12fr`), `panes` for two scrolling columns as in Mail.
- Several boxes of different height on a wide screen: `Stacks`.
- Running text (help, a note, a description): `Prose`.

## When not to use

- A picture, map or canvas with controls on it: `Stage`.
- A form: the form column `.ds-form-col` (760), not a `PageLayout`.
- A table with many columns: `Table` in a page marked `.ds-page--wide`.
- Side by side fields: `FieldRow`.

**Example: Detail with a reading column and facts.** variant="detail": the main at the reading measure, the facts column 360 to 520 beside it, extra under the facts (a third column on very wide content).

```tsx
import { Hero, KeyValue, PageLayout, Prose, Status } from './foundation/Design.js';

export default function Example() {
  return (
    <PageLayout variant="detail"
      main={(
        <>
          <Hero over="Vertrag" title="Wartung Heizung" sub="Acme Service AG" tags={<Status pill tone="positive">Aktiv</Status>} />
          <Prose>
            <p>Jährliche Wartung der Heizung in Projekt Nord, inklusive Anfahrt und Kleinmaterial.</p>
            <p>Kündbar auf Ende Jahr mit drei Monaten Frist.</p>
          </Prose>
        </>
      )}
      aside={<KeyValue label="Eckdaten" items={[{ label: 'Betrag', value: 'CHF 480.00' }, { label: 'Takt', value: 'jährlich' }, { label: 'Nächste Zahlung', value: '1. Mai' }]} />}
      extra={<KeyValue label="Verlauf" dense items={[{ label: '1. Mai 2025', value: 'bezahlt' }, { label: '1. Mai 2024', value: 'bezahlt' }]} />}
    />
  );
}
```

**Example: SplitView: list beside detail.** From 1024 the detail is a box beside the list and the chosen row carries selected. Below it the detail replaces the list (detailOnly), with a way back.

```tsx
import { useState } from 'react';
import { Group, KeyValue, Row, SplitView, TextAction, useBreakpoint } from './foundation/Design.js';

const DOCS = [
  { id: 'strom', title: 'Stromrechnung März', amount: 'CHF 1’240.50', from: 'Acme Energie' },
  { id: 'offerte', title: 'Offerte Fenster', amount: 'CHF 3’900.00', from: 'Acme Bau' },
  { id: 'miete', title: 'Mietvertrag Projekt Nord', amount: 'CHF 2’100.00', from: 'Anna Muster' },
];

export default function Example() {
  const [picked, setPicked] = useState('strom');
  const [pushed, setPushed] = useState(false);
  const bp = useBreakpoint();
  const split = bp === 'split' || bp === 'wide';
  const doc = DOCS.find((d) => d.id === picked) ?? DOCS[0]!;
  return (
    <SplitView label="Gewähltes Dokument" detailOnly={pushed && !split}
      list={(
        <Group>
          {DOCS.map((d) => (
            <Row key={d.id} title={d.title} subtitle={d.from} value={d.amount} selected={split && d.id === picked} chevron={!split}
              onClick={() => { setPicked(d.id); setPushed(true); }} />
          ))}
        </Group>
      )}
      detail={(
        <div className="ds-stack">
          {!split && <div><TextAction icon="chevL" onClick={() => setPushed(false)}>Dokumente</TextAction></div>}
          <KeyValue label={doc.title} items={[{ label: 'Absender', value: doc.from }, { label: 'Betrag', value: doc.amount }]} />
        </div>
      )}
    />
  );
}
```

**Example: Stacks: boxes of different height in balanced columns.** As many columns as keep 420 each; every section goes under the column that ends highest, so no hole opens under a short box. One column on a phone.

```tsx
import { Group, Row, SectionHead, Stacks } from './foundation/Design.js';

export default function Example() {
  return (
    <Stacks label="Übersicht">
      <section>
        <SectionHead title="Heute" count={3} />
        <Group>
          <Row title="Offerte Acme prüfen" />
          <Row title="Stromrechnung bezahlen" />
          <Row title="Termin Projekt Nord" />
        </Group>
      </section>
      <section>
        <SectionHead title="Eingang" count={1} />
        <Group>
          <Row title="Mietvertrag Projekt Nord" />
        </Group>
      </section>
      <section>
        <SectionHead title="Später" count={2} />
        <Group>
          <Row title="Wartung Heizung" />
          <Row title="Vertrag verlängern" />
        </Group>
      </section>
    </Stacks>
  );
}
```

**Example: Prose for running text.** 16 px text, the prose line height and paragraph spacing; headings, lists and links inside get the module's look.

```tsx
import { Prose } from './foundation/Design.js';

export default function Example() {
  return (
    <Prose>
      <h2>So funktioniert die Ablage</h2>
      <p>Jedes neue Dokument landet zuerst im Eingang. Paper schlägt eine Mappe vor, du bestätigst oder wählst eine andere.</p>
      <ul>
        <li>Rechnungen gehen nach Absender.</li>
        <li>Verträge bekommen eine Erinnerung zur Kündigungsfrist.</li>
      </ul>
      <p>Mehr dazu in der <a href="#hilfe">Hilfe</a>.</p>
    </Prose>
  );
}
```

## Rules

- MUST `page-layout.no-empty-aside` Leave `aside` out when it has nothing; the main then takes the whole width. Never an empty side column.
- MUST `page-layout.split-selected` In a `SplitView` from 1024 the shown entry's row carries `selected`; below 1024 the detail is a pushed page (`detailOnly`) with a way back.
- SHOULD `page-layout.stacks` Boxes of different height in columns go in `Stacks`; each child is a whole section (head and box).
- SHOULD `page-layout.urgent-first` In one column the most urgent box comes first; `Stacks` keeps the reading order left to right, top to bottom.
- SHOULD `page-layout.measure` Running text keeps its measure (`Prose`, `.ds-measure`); more room means more columns, not longer lines.
- NEVER `page-layout.flow` No `.ds-cols--flow` (CSS columns): the browser cuts a box at the column edge and starts the next column lower.
- NEVER `page-layout.own-grid` No own grid, flex or `gap` around the module's blocks: they space themselves by sibling margins (`--ds-group-gap`, `--ds-gutter`).

## Do and don't

**Do:** `Stacks` keeps each section whole and starts every column level at the top.

```tsx
import { Group, Row, SectionHead, Stacks } from './foundation/Design.js';

export default function Example() {
  return (
    <Stacks>
      <section><SectionHead title="Offen" /><Group><Row title="Strom" /><Row title="Offerte" /><Row title="Miete" /><Row title="Steuern" /></Group></section>
      <section><SectionHead title="Erledigt" /><Group><Row title="Heizung" /></Group></section>
      <section><SectionHead title="Später" /><Group><Row title="Vertrag" /></Group></section>
    </Stacks>
  );
}
```

**Don't:** CSS columns split a box at the column edge, and the next column starts lower.

```tsx
import { Group, Row, SectionHead } from './foundation/Design.js';

export default function Example() {
  return (
    <div style={{ columns: 2, columnGap: 16 }}>
      <section><SectionHead title="Offen" /><Group><Row title="Strom" /><Row title="Offerte" /><Row title="Miete" /><Row title="Steuern" /></Group></section>
      <section><SectionHead title="Erledigt" /><Group><Row title="Heizung" /></Group></section>
      <section><SectionHead title="Später" /><Group><Row title="Vertrag" /></Group></section>
    </div>
  );
}
```

## Accessibility

- `PageLayout` renders the side column as `<aside>`; give it a section head, so it has a heading.
- `SplitView` renders the detail as a `<section>` named by `label` ("Gewähltes Dokument"). Below 1024 the list is hidden while the detail stands alone; move the focus to the detail's title after a push.
- `Stacks` places by grid lines and keeps the DOM order, so the reading and tab order stay the source order. With `label` it is a named `group`.
- `Prose` keeps headings, lists and links as real elements; use `h2`/`h3` in order under the page's `h1`.

## Content

- Side column: facts and figures that support the main column, not a second list of the same kind.
- `SplitView label` names what the detail shows ("Gewähltes Dokument", "Gewählte Mail").
- `Prose`: short paragraphs, one idea each; links say where they go.

## Props

### PageLayout

An overview or a detail with facts: the main column and a side column (--ds-aside-w, 360) from the split breakpoint, one column below it (the side column under the main). Leave `aside` out when it has nothing: the main column then takes the whole width. `start`: the side column on the left (372; Omni today). `variant="detail"`: the reading column at its measure (72ch) and a wider facts column (360 to 520); `extra` (detail only) a third block: under the facts beside the main, and a column of its own on a very wide content (--ds-cq-detail-3, 27"): history, links, a preview. In a SplitView detail the detail's own width counts.

German search terms: Seitenaufbau, Layout, Spalten, Seitenspalte, Übersicht.

| Prop | Type | Default | Description |
|---|---|---|---|
| `main` (required) | `ReactNode` |  | The main column. |
| `aside` | `ReactNode` |  | The side column (facts, filters); leave it out when empty, the main then takes the width. |
| `extra` | `ReactNode` |  | With variant detail: a third block (history, links, a preview), a column of its own on a very wide content. |
| `start` | `boolean` |  | The side column on the left (372) instead of the right. |
| `variant` | `'overview' \| 'detail'` | `'overview'` | overview (default): main and a 360 side column; detail: the reading column at 72ch and a 360 to 520 facts column. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### SplitView

List and detail side by side from the split breakpoint; below it the list alone, or the detail alone when `detailOnly` (the app's route opened one entry). `narrow`: a 380 list and the detail (mail, documents); `wide`: 1fr to 1.12fr for rich rows (Omni inbox). `detailScroll`: from the split on, the detail scrolls in its own box (as high as the window below the sticky edge) beside a long list, for long reading views; `detailFoot` stays at its bottom (the actions on what is read). Below the split the detail is a page as before, the foot after it. `panes` (a reader beside its list as in Mail): from the split on, list and detail are two columns as high as the window under the sticky edge, each with its own scroller, a hairline between them instead of the detail's card; the page above them (the title) scrolls away first. The list keeps its scroll position while entries open beside it, and per history entry like the shell's main (Back to the page brings the list back where it was, also when its rows come later); `listRef` reaches its scroller (to scroll the chosen entry into view). Below the split as without it.

German search terms: geteilt, Liste und Detail, Spalten, Postfach, nebeneinander.

| Prop | Type | Default | Description |
|---|---|---|---|
| `list` (required) | `ReactNode` |  | The list column. |
| `detail` (required) | `ReactNode` |  | The chosen entry (or a placeholder) beside the list. |
| `detailOnly` | `boolean` |  | Below the split breakpoint: the detail alone instead of the list (an entry is open). |
| `label` | `string` |  | The detail region's name for screen readers. |
| `variant` | `'narrow' \| 'wide'` | `'narrow'` | narrow (default): a 380 list beside the detail; wide: 1fr to 1.12fr for rich rows. |
| `detailScroll` | `boolean` |  | From the split on, the detail scrolls in its own box as high as the window. |
| `detailFoot` | `ReactNode` |  | Actions at the detail's bottom (stays there with `detailScroll` or `panes`). |
| `panes` | `boolean` |  | From the split on, list and detail are two window-high columns with their own scrollers. |
| `listRef` | `Ref<HTMLDivElement>` |  | A ref to the list's scroller (to scroll the chosen entry into view). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### Stacks

Columns of boxes balanced by height: as many columns as keep `--ds-cols-min` (420), each child (a section: head and its box) stays whole and goes under the column that ends highest, so all columns start level at the top and end close together. Instead of `.ds-cols--flow` (CSS columns split a box at the column break and start the next column lower). One column on a phone, a tablet and a narrow content: then the children simply stack. The children keep their DOM place (no remount when the columns change): the placement is grid lines.

German search terms: Spalten, Boxen, Raster, Kacheln, Layout.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` (required) | `ReactNode` |  | The blocks (a section: head and its box), each kept whole. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |
| `label` | `string` |  | Names the columns as a group for screen readers. |

### Prose

Running text (a note, a help page) at the reading measure with the kit's heads, lists and links.

German search terms: Text, Fließtext, Artikel, Lesetext, Absatz.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` (required) | `ReactNode` |  | The content. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Changes

- v1.48.0: `PageLayout`: on a tablet the sections of `aside` stand two and two under the main column if every child of `aside` is a `<section>`; `extra` stands beside the facts.
- v1.27.0: `SplitView panes`: the list pane keeps its scroll position per history entry like the shell's main and restores it when the page comes back (Back), also while its rows still load (every frame for up to 1 s).
- v1.25.0: `SplitView panes` and `listRef`: from 1024 list and detail as two full-height columns with their own scrollers and a hairline between them.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Layout](https://platform-upstream.github.io/app-foundation/foundations/layout.md)
- [App shell](https://platform-upstream.github.io/app-foundation/components/shell.md)
- [Stage](https://platform-upstream.github.io/app-foundation/components/stage.md)
- [Hero](https://platform-upstream.github.io/app-foundation/components/hero.md)
- [List](https://platform-upstream.github.io/app-foundation/components/list.md)
