# Section head

> The heading over a box of rows; MonthHead and DayHead part a long dated list by month and day.

Source: https://platform-upstream.github.io/app-foundation/components/section-head/

Status: Stable · since v1.23.0 · last changed v1.24.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { SectionHead, MonthHead, DayHead } from './foundation/Design.js';
```

A `SectionHead` names the box under it: a title (an `<h2>`), a count, and at its end one compact
action or a total. It is as high as a compact control whatever it holds, and it belongs to the
box below it, not to the one above.

**Example: Section head over its group.** Title, count and one text action at the end; the head belongs to the box under it.

```tsx
import { Amount, Group, IconChip, Row, SectionHead, TextAction } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

export default function Example() {
  return (
    <div>
      <SectionHead title="Offene Rechnungen" count={2} action={<TextAction onClick={() => toast('Alle')}>Alle</TextAction>} />
      <Group>
        <Row title="Stromrechnung Dezember" subtitle="Energie Nord" lead={<IconChip icon="zap" color={3} />} value={<Amount value={-142.3} unit="CHF" />} meta="in 3 Tagen" onClick={() => toast('Stromrechnung')} />
        <Row title="Internet und Telefon" subtitle="Acme Telecom" lead={<IconChip icon="tv" color={5} />} value={<Amount value={-59.9} unit="CHF" />} meta="12. Jan." onClick={() => toast('Internet')} />
      </Group>
    </div>
  );
}
```

## When to use

- Over every `Group`, `KeyValue`, `Table` or pane that needs a name: `SectionHead title`.
- A number of entries: `count`; a sum that lines up with the amounts below: `total` (with `totalTone`).
- A list the person may hide: `fold` (the title becomes the button, the app shows or hides the box).
- A page's main lists: `large` (22 instead of 16).
- A long list by date: `MonthHead` per month (with `count` and a `side` figure), `DayHead` per day (with the day's `sum`).

## When not to use

- The page title: `LargeTitle` or `PageHead`; the head of a detail: `Hero`.
- A standing note with its own surface: `Banner`; `hint` is one short muted line.
- More than one action, or a main action: put them in `Group foot` under the rows, or use a round `HeadButton`.
- A heading inside running text: `Prose` with its own `h2`/`h3`.

**Example: Folding head with a total.** fold makes the title a button; the app shows or hides the group. total ends on the amount edge of the rows.

```tsx
import { useState } from 'react';
import { Amount, Group, Row, SectionHead } from './foundation/Design.js';

export default function Example() {
  const [open, setOpen] = useState(true);
  return (
    <div>
      <SectionHead
        title="Letzte Buchungen"
        count={3}
        fold={{ open, onToggle: () => setOpen((o) => !o), controls: 'sh-fold-rows' }}
        total={<Amount value={-188.9} />}
        totalTone="negative"
      />
      {open && (
        <div id="sh-fold-rows">
          <Group>
            <Row title="Supermarkt Beispiel" subtitle="Lebensmittel" value={<Amount value={-84.6} />} />
            <Row title="Bahn" subtitle="Mobilität" value={<Amount value={-20.3} />} />
            <Row title="Apotheke Beispiel" subtitle="Gesundheit" value={<Amount value={-84} />} />
          </Group>
        </div>
      )}
    </div>
  );
}
```

**Example: Icon, status, info and hint.** A symbol before the title, a Status in the title line, an InfoTip after it and a muted hint under it; the head keeps its height.

```tsx
import { Group, InfoTip, Row, SectionHead, Status } from './foundation/Design.js';

export default function Example() {
  return (
    <div>
      <SectionHead
        title="Abgleich"
        icon="refresh"
        status={<Status tone="positive">live</Status>}
        info={<InfoTip label="Was ist der Abgleich?" title="Abgleich">Neue Buchungen kommen alle 15 Minuten von der Bank.</InfoTip>}
        hint="zuletzt vor 4 Minuten"
      />
      <Group>
        <Row title="Privatkonto" subtitle="18 neue Buchungen" />
        <Row title="Sparkonto" subtitle="keine neuen Buchungen" />
      </Group>
    </div>
  );
}
```

**Example: Month and day heads.** MonthHead parts a long list by month (count and a side figure); DayHead parts it by day with the day's sum.

```tsx
import { Amount, DayHead, Group, IconChip, MonthHead, Row } from './foundation/Design.js';

export default function Example() {
  return (
    <div>
      <MonthHead title="Dezember 2026" count={24} side={<Amount value={-3120.75} unit="CHF" />} />
      <DayHead title="Montag, 1. Dezember" sum={<Amount value={-62.4} unit="CHF" />} />
      <Group>
        <Row title="Supermarkt Beispiel" subtitle="Lebensmittel" lead={<IconChip icon="cart" color={3} />} value={<Amount value={-42.1} />} meta="09:41" />
        <Row title="Bahn" subtitle="Mobilität" lead={<IconChip icon="ticket" color={4} />} value={<Amount value={-20.3} />} meta="07:12" />
      </Group>
      <DayHead title="Freitag, 28. November" sum={<Amount value={6200} unit="CHF" tone="positive" />} />
      <Group>
        <Row title="Lohn" subtitle="Acme AG" lead={<IconChip icon="wallet" color="accent" />} value={<Amount value={6200} tone="positive" signed />} />
      </Group>
    </div>
  );
}
```

## Rules

- MUST `section-head.one-action` At most one compact `action` (a `TextAction` or a small `Segment`); further actions go in `Group foot`.
- MUST `section-head.count-prop` A number of entries goes in `count`, never into the `title` text; `count` is for numbers, `hint` for words.
- MUST `section-head.fold-controls` A folding head passes `fold.controls` with the id of the element it shows and hides, and the app renders that element only while `fold.open` is true.
- SHOULD `section-head.total-amount` A `total` is an `Amount` with the same unit rules as the rows below, so it ends on their amount edge.
- SHOULD `section-head.day-sum` In a dated list use `MonthHead` for months and `DayHead` for days, not a `SectionHead` per day.
- NEVER `section-head.filled-button` No `primary`, `ink` or `tinted` button as `action`: the module draws it as `secondary` anyway.
- NEVER `section-head.own-margin` No wrapper with its own margin or gap between the head and its box: the module spaces them (`--ds-section-to-group`).

## Do and don't

**Do:** The count stands in `count`: muted, on the title's baseline.

```tsx
import { Group, Row, SectionHead } from './foundation/Design.js';

export default function Example() {
  return (
    <div>
      <SectionHead title="Konten" count={2} />
      <Group>
        <Row title="Privatkonto" />
        <Row title="Sparkonto" />
      </Group>
    </div>
  );
}
```

**Don't:** The count is written into the title: it reads as part of the name and loses its own style.

```tsx
import { Group, Row, SectionHead } from './foundation/Design.js';

export default function Example() {
  return (
    <div>
      <SectionHead title="Konten (2)" />
      <Group>
        <Row title="Privatkonto" />
        <Row title="Sparkonto" />
      </Group>
    </div>
  );
}
```

## Accessibility

- The title is an `<h2>` (`MonthHead` an `<h2>`, `DayHead` an `<h3>`); keep the page's heading order (the page title is the `<h1>`). `id` goes on the `<h2>`, for `aria-labelledby` of the box below.
- With `fold` the title is a `<button>` with `aria-expanded` and `aria-controls`; the chevron is decorative.
- `info` takes an `InfoTip`, which brings its own button name (`label`).
- `icon` is decorative; the title says what it means.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves to the fold button, the info button or the action |
| Enter, Space | Opens or closes a folding section; presses the action |

## Content

- Title: a noun, sentence case, no full stop, no colon ("Offene Rechnungen").
- `count`: a number only ("3", not "3 Stück").
- `hint`: one short phrase without a full stop ("zuletzt vor 4 Minuten").
- `MonthHead`: month and year ("Dezember 2026"); `DayHead`: weekday and date ("Montag, 1. Dezember").
- An `action` says where it goes in one or two words ("Alle", "Bearbeiten").

## Props

### SectionHead

German search terms: Abschnitt, Überschrift, Titel, Kopf, Bereich, Anzahl.

| Prop | Type | Default | Description |
|---|---|---|---|
| `title` (required) | `ReactNode` |  |  |
| `count` | `ReactNode` |  |  |
| `info` | `ReactNode` |  | An InfoTip after the title. |
| `action` | `ReactNode` |  | A TextAction or a small Segment at the end. |
| `total` | `ReactNode` |  | A sum that ends on the amount edge of the rows below. |
| `totalTone` | `'positive' \| 'negative'` |  |  |
| `fold` | `{ open: boolean; onToggle: () => void; controls?: string }` |  | Folding: the title becomes the button; the app shows or hides the group. |
| `large` | `boolean` |  | 22 instead of 16 (a page's main lists). |
| `icon` | `IconLike` |  | A symbol before the title, as tall as its line (the head keeps its height). |
| `status` | `ReactNode` |  | A Status after the title ("live", "3 offen"), in the title's line: the head keeps its height and the count stays on the title's baseline. |
| `hint` | `ReactNode` |  | A short muted line under the title ("auf deiner Merkliste"); `count` is for numbers, a Banner for a standing note with its own surface. |
| `id` | `string` |  | The element's id (a label elsewhere, aria-controls, tests). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### MonthHead

German search terms: Monat, Monatsüberschrift, Datum, Zeitraum, gruppieren.

| Prop | Type | Default | Description |
|---|---|---|---|
| `title` (required) | `ReactNode` |  |  |
| `count` | `ReactNode` |  |  |
| `side` | `ReactNode` |  |  |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### DayHead

German search terms: Tag, Tagesüberschrift, Datum, heute, gestern.

| Prop | Type | Default | Description |
|---|---|---|---|
| `title` (required) | `ReactNode` |  |  |
| `sum` | `ReactNode` |  |  |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Changes

- v1.24.0: `SectionHead icon`, `status` (F61, in the title line, the head keeps its height) and `hint` (F74, a muted line under the title).
- v1.24.0: directory: skips for the profile card in the audit; `.dir-grp__dot` → `SectionHead status`/`icon`.
- v1.24.0: read: `.rd-hint` → `SectionHead hint`; `.rd-split*` → `SplitView detailScroll`/`detailFoot`; `.ds-row-actions` at the end of `after` → `Row actionsLast`; clamp skips in the audit.
- v1.23.0: Section heads, nearness: everything in a head is centred on the title line, and a head is `--ds-section-head` high whatever it holds (a `TextAction` with an icon made it 41, a fold or a sum in a display face 39–44). `--ds-section-to-group` is now the visible air from the title's text to its own box, 8 (was a 12 margin under a 36 head, about 28 visible, so a head read as the box above's); a head with a compact button keeps at least `--ds-section-action-air` (4) from button to box. New token `--ds-section-line` (the title line; `SectionHead large` sets 22). Heads inside the box (`--brand-head: inside`) are one height, `--ds-section-head` + 8. An app's own bridge (Finance `.fin-accounts`: `--ds-section-to-group: 0`, centred head and fold) goes. New audit rule `ds-section-proximity`: title to its box more than 12, the box above less than 20 or less than twice that, or a one-line head taller than `--ds-section-head`. `ds-head-actions` now also checks a section head's action on the title's line (±2). The head's end no longer squeezes the title: when it does not fit beside the title's longest word it moves under the title, right-aligned (it used to shrink the title into a column of broken words at 320).
- v1.23.0: Patterns without a new block (docs/design-language.md, "Patterns"): - A sheet section and a repeatable group: `SectionHead` (with an `IconButton` "remove" as `action`) + `FieldRow` + `ButtonRow` with a `TextAction` "add"; sections in a sheet body separated by the section gap, no card in a card. - A panel with a head: `SectionHead count action` + `Group`; a row with a figure: `Row value meta`. - `Row check` is a task (struck through when checked), `Row toggle` an option; `Row swipe` with `start`/`end` actions exists. - Token traps: `--ds-size-full` is the pill radius 999px (write `100%` for a full width); `--ds-leading-N` is the line height for type size N; `--ds-stroke-*` are unitless SVG stroke widths (lengths are `--ds-border-*`/`--ds-size-*`); `--ds-duration-instant` is 1 ms, a press state needs `transition: none`. - Spacing between blocks comes from the module's sibling margins; an app wrapper with its own `margin-top` or `display: flex; gap` doubles it. - Segment widths: without a modifier the phone sizes options by their words; `small` and `inline` options are equally wide. - `import './x.css'` from JS cannot take `layer()`: wrap the file itself in `@layer legacy { … }`. `ButtonLink` is the link that looks like a button. Own field classes lack the iOS date rule: use `.ds-input`. An app without view transitions needs nothing; fade only the content. A plain-JS app first moves to React on the template (the blocks are React).

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [List](https://platform-upstream.github.io/app-foundation/components/list.md)
- [InfoTip](https://platform-upstream.github.io/app-foundation/components/info-tip.md)
- [Status, stamp and badge](https://platform-upstream.github.io/app-foundation/components/status.md)
- [Amount and trend](https://platform-upstream.github.io/app-foundation/components/amount.md)
- [Lists](https://platform-upstream.github.io/app-foundation/patterns/lists.md)
