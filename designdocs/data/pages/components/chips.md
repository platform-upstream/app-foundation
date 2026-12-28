# Chips

> A row of pill buttons for filters, a single short choice or removable search words.

Source: https://platform-upstream.github.io/app-foundation/components/chips/

Status: Stable · since v1.23.0 · last changed v1.54.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { ChipRow, Chip } from './foundation/Design.js';
```

A `ChipRow` holds `Chip`s. By default it is one line that scrolls sideways and bleeds to the page
edge, with a fade where more chips wait; `wrap` breaks into lines inside a box (a sheet, a group).
A `Chip` is a toggle (`selected`), a choice in a `single` row, a filter that opens a list
(`menu`), or a removable word (`onRemove`).

**Example: Filters, a menu chip and a removable word.** Toggle chips combine; a menu chip opens a list sheet; a removable chip drops a recognised search word.

```tsx
import { useState } from 'react';
import { Chip, ChipRow, ListSheet } from './foundation/Design.js';

const KINDS = [
  { value: 'alle', label: 'Alle Arten' },
  { value: 'rechnung', label: 'Rechnung' },
  { value: 'vertrag', label: 'Vertrag' },
  { value: 'police', label: 'Police' },
];

export default function Example() {
  const [chips, setChips] = useState<string[]>(['offen']);
  const [kind, setKind] = useState('alle');
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState<string | null>('2024');
  const toggle = (c: string) => setChips((xs) => (xs.includes(c) ? xs.filter((x) => x !== c) : [...xs, c]));
  return (
    <>
      <ChipRow label="Filter">
        <Chip selected={chips.includes('offen')} count={4} onClick={() => toggle('offen')}>offen</Chip>
        <Chip selected={chips.includes('bezahlt')} onClick={() => toggle('bezahlt')}>bezahlt</Chip>
        <Chip menu selected={kind !== 'alle'} onClick={() => setOpen(true)}>{kind === 'alle' ? 'Art' : KINDS.find((k) => k.value === kind)?.label}</Chip>
        {word != null && <Chip onRemove={() => setWord(null)} removeLabel={`Suchwort ${word} entfernen`}>{word}</Chip>}
      </ChipRow>
      <ListSheet open={open} onClose={() => setOpen(false)} title="Art" closeLabel="Schliessen" options={KINDS} value={kind} onChange={(v) => setKind(String(v))} />
    </>
  );
}
```

## When to use

- Filters over a list that can combine: offen, bezahlt, Steuer (under a `Search`).
- One filter with many values: `Chip menu` opens a `ListSheet`; the chip shows the chosen value.
- Words the search recognised, which the person can remove: `Chip onRemove` with `removeLabel`.
- A single choice among short values in a form or sheet (klein, mittel, gross): `ChipRow single wrap`.
- A count per filter: `count` after the word.

## When not to use

- Switching the view of a page (one at a time, always one chosen): `Segment` or `Tabs`.
- A choice with pictures: `ChoiceCards`.
- Tags that only show a state: `Status` or `Stamp`.
- Actions: `Button` or `TextAction`; a chip never runs an action.

**Example: A single choice that wraps.** single makes the row a radiogroup; wrap breaks it into lines inside a box.

```tsx
import { useState } from 'react';
import { Chip, ChipRow } from './foundation/Design.js';

export default function Example() {
  const [size, setSize] = useState('mittel');
  return (
    <div className="ds-pane">
      <ChipRow label="Grösse" wrap single>
        {['klein', 'mittel', 'gross', 'sehr gross'].map((v) => <Chip key={v} selected={size === v} onClick={() => setSize(v)}>{v}</Chip>)}
      </ChipRow>
    </div>
  );
}
```

**Example: Days of the week.** Equal columns on one line for a few very short words.

```tsx
import { useState } from 'react';
import { Chip, ChipRow } from './foundation/Design.js';

const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

export default function Example() {
  const [days, setDays] = useState<string[]>(['Mo', 'Do']);
  const toggle = (day: string) => setDays(days.includes(day) ? days.filter((d) => d !== day) : [...days, day]);
  return (
    <ChipRow label="Wochentage" equal>
      {DAYS.map((day) => <Chip key={day} selected={days.includes(day)} onClick={() => toggle(day)}>{day}</Chip>)}
    </ChipRow>
  );
}
```

## Rules

- MUST `chips.label` Every `ChipRow` has a `label` ("Filter", "Grösse"); it names the group or radiogroup.
- MUST `chips.single` A one-of choice is a `ChipRow single` (a radiogroup), not toggle chips where the app unselects the others.
- MUST `chips.remove-label` A removable chip has a `removeLabel` that names what goes ("Suchwort 2024 entfernen"); it is the chip's spoken name.
- SHOULD `chips.wrap` Inside a box (sheet, group, pane) use `wrap`; on the page leave it out, so the row scrolls and bleeds to the edge.
- SHOULD `chips.equal` `equal` (one line of equal columns) only for up to seven words of two or three letters that belong side by side, such as the days of the week. Seven of them are 44 px wide from a screen of 375 px on, a little less at 320 px.
- SHOULD `chips.instant` A chip filters at once; no Apply button for a chip row on the page.
- SHOULD `chips.count` A number goes in `count`, not in the word.
- NEVER `chips.own` No own pill buttons for filters: `ChipRow` and `Chip` (they keep the text edge and the 44 target).

## Do and don't

**Do:** In a box the row wraps: every chip shows, none hides behind the fade.

```tsx
import { useState } from 'react';
import { Chip, ChipRow } from './foundation/Design.js';

const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

export default function Example() {
  const [days, setDays] = useState<string[]>(['Mo', 'Mi']);
  const toggle = (d: string) => setDays((xs) => (xs.includes(d) ? xs.filter((x) => x !== d) : [...xs, d]));
  return (
    <div className="ds-pane">
      <ChipRow label="Arbeitstage" wrap>
        {DAYS.map((d) => <Chip key={d} selected={days.includes(d)} onClick={() => toggle(d)}>{d}</Chip>)}
      </ChipRow>
    </div>
  );
}
```

**Don't:** A scrolling row inside a box: the last chips hide behind the fade on a phone, and the row does not bleed to the page edge there.

```tsx
import { useState } from 'react';
import { Chip, ChipRow } from './foundation/Design.js';

const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

export default function Example() {
  const [days, setDays] = useState<string[]>(['Mo', 'Mi']);
  const toggle = (d: string) => setDays((xs) => (xs.includes(d) ? xs.filter((x) => x !== d) : [...xs, d]));
  return (
    <div className="ds-pane">
      <ChipRow label="Arbeitstage">
        {DAYS.map((d) => <Chip key={d} selected={days.includes(d)} onClick={() => toggle(d)}>{d}</Chip>)}
      </ChipRow>
    </div>
  );
}
```

## Accessibility

- A `ChipRow` is a `role="group"` named by `label`; with `single` a `role="radiogroup"` whose chips are `role="radio"` with `aria-checked`.
- A toggle chip is a `<button aria-pressed>`; a `menu` chip has `aria-haspopup="dialog"` and a chevron; a removable chip is named by `removeLabel` and shows an ×.
- Chips keep the 44 target on touch; the row starts on the content's text edge.
- A filtered list says its new count (a section head's `count`), so filtering is not silent.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves from chip to chip |
| Enter, Space | Toggles, chooses, opens the list or removes the chip |

## Content

- One or two words per chip, lower case for plain values ("offen", "bezahlt"), as written in the data for names ("Steuer", "Versicherung").
- A `menu` chip shows the property while nothing is chosen ("Art"), then the value.
- `removeLabel`: `<Wort> entfernen`.

## Anatomy and tokens

Marked on the example Filters, a menu chip and a removable word. Values light / dark.

| # | Part | Element | Tokens it reads |
|---|---|---|---|
| 1 | Chip row: Scrolls sideways on a phone, wraps where it is asked to | `.ds-chips` | `gap`: `--ds-space-8`, `padding-inline`: `--ds-space-0` |
| 2 | Chip: A filter: selected fills it in the app colour | `.ds-chip` | `min-height`: `--ds-target`, `border`: `--ds-border-1` |
| 3 | Count: Optional: how many entries the filter leaves | `.ds-chip__count` | `opacity`: `--ds-ratio-count`, `font-family`: `--ds-font-numeric` |

Component tokens:

- `--ds-chip-height` = `36px`
- `--ds-chip-bg` = `#ffffff` / `#1c1d22`
- `--ds-chip-ring` = `#e3e5e9` / `#36383f`
- `--ds-chip-radius` = `8px`
- `--ds-chip-bg-selected` = `#1f4fc1`
- `--ds-chip-text-selected` = `#ffffff`

## Props

### ChipRow

The row that holds `Chip`s: it scrolls sideways or wraps, and with `single` it is a radio group.

German search terms: Filter, filtern, Auswahl, Kategorien, Tags, Schlagworte.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `string` |  | The group's name for screen readers ("Filter"). |
| `children` (required) | `ReactNode` |  | The chips. |
| `wrap` | `boolean` |  | Breaks into lines inside its box (a sheet, a group) instead of one scrolling line that bleeds to the page edge. |
| `single` | `boolean` |  | A radio group: one chip chosen, `Chip selected` becomes aria-checked. |
| `equal` | `boolean` |  | One line of equal columns over the whole width, for up to seven very short words that belong side by side (Mo to So). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### Chip

A small button for a filter, a short choice or a removable search word, in a `ChipRow`. For actions use `Button`.

German search terms: Filter, Tag, Schlagwort, Etikett, Auswahl, Kategorie, wählen.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` (required) | `ReactNode` |  | The content. |
| `selected` | `boolean` |  | On (a filter applied): pressed, or checked in a `single` ChipRow. |
| `count` | `ReactNode` |  | A muted number after the text (matches of the filter). |
| `icon` | `IconLike` |  | A symbol before the text. |
| `menu` | `boolean` |  | Opens a choice (a list sheet): a chevron after the text. |
| `onRemove` | `() => void` |  | A removable chip (a recognised search word); the label names the action. |
| `removeLabel` | `string` |  | The remove button's name ("Entfernen: Migros"); needed with `onRemove`. |
| `onClick` | `() => void` |  | Called on a press (toggle the filter, open the menu); ignored with `onRemove`. |

## Changes

- v1.54.0: `ChipRow equal`: one line of equal columns, for the days of the week.
- v1.23.0: `ChipRow wrap` (breaks into lines in its box, no fade, no bleed) and `ChipRow single` (radio group; `Chip selected` becomes `aria-checked`).

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Search](https://platform-upstream.github.io/app-foundation/components/search.md)
- [Segment](https://platform-upstream.github.io/app-foundation/components/segment.md)
- [Tabs](https://platform-upstream.github.io/app-foundation/components/tabs.md)
- [Select](https://platform-upstream.github.io/app-foundation/components/select.md)
- [Sheet](https://platform-upstream.github.io/app-foundation/components/sheet.md)
- [Lists](https://platform-upstream.github.io/app-foundation/patterns/lists.md)
