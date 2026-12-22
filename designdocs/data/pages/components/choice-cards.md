# Choice cards

> A choice of one option as tiles with a picture or icon, and one-tap template tiles.

Source: https://platform-upstream.github.io/app-foundation/components/choice-cards/

Status: Stable · since v1.23.0 · last changed v1.48.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { ChoiceCards, ActionTiles } from './foundation/Design.js';
```

`ChoiceCards` is a radio group of tiles in 2 to 4 `columns`: each tile has a picture (`art`: an
image, an emoji, a colour swatch) or a line `icon`, a label and an optional `hint`; the chosen
tile is tinted with a check. `ActionTiles` look similar but are buttons: a tap enters a template at
once ("Müesli", a usual booking); they are not a choice.

**Example: Choice with pictures.** A radio group of tiles; the chosen tile is tinted with a check. Arrow keys move the choice.

```tsx
import { useState } from 'react';
import { ChoiceCards } from './foundation/Design.js';

export default function Example() {
  const [symbol, setSymbol] = useState('haus');
  return (
    <ChoiceCards
      label="Symbol"
      value={symbol}
      onChange={setSymbol}
      columns={4}
      options={[
        { value: 'haus', art: '🏠', label: 'Haus' },
        { value: 'auto', art: '🚗', label: 'Auto' },
        { value: 'reise', art: '✈️', label: 'Reise' },
        { value: 'essen', art: '🍽️', label: 'Essen' },
      ]}
    />
  );
}
```

## When to use

- A choice where a picture helps: a format, a symbol, a colour (`ChoiceCards`).
- Four short choices in a phone sheet ("2 Min", "1 Std"): `compact` (64 tiles, the word shown, a 12 px `hint` that may wrap).
- Many small pictures (24 emojis, 8 colours): `dense` (48 tiles, as many a row as fit, the label read out only).
- An optional answer: `allowEmpty`; a second tap on the chosen tile clears it (`value` null).
- Entries a person adds again and again (a usual meal, a usual booking): `ActionTiles`, one tap each.

## When not to use

- Two to five short words without pictures: `Segment`.
- A long list or options with counts: `SelectField` with a `ListSheet`.
- Several options on at once: `ChipRow` or `Group` with `Row check`.
- A single action: `Button`. `ActionTiles` only for a set of templates.

**Example: Compact with icons, hints and an empty answer.** compact tiles show the word and a small hint; allowEmpty lets a second tap clear the choice.

```tsx
import { useState } from 'react';
import { ChoiceCards } from './foundation/Design.js';

export default function Example() {
  const [effort, setEffort] = useState<string | null>(null);
  return (
    <ChoiceCards
      compact
      allowEmpty
      label="Aufwand"
      value={effort}
      onChange={setEffort}
      columns={3}
      options={[
        { value: 'kurz', icon: 'timer', label: 'Kurz', hint: 'nebenbei' },
        { value: 'mittel', icon: 'clock', label: 'Mittel', hint: 'ein Block' },
        { value: 'lang', icon: 'calendar', label: 'Lang', hint: 'ein Tag' },
      ]}
    />
  );
}
```

## Rules

- MUST `choice-cards.label` Every `ChoiceCards` and `ActionTiles` has a `label` that names the group ("Symbol", "Übliche Mahlzeiten").
- MUST `choice-cards.dense-label` With `dense` each option still has a `label`: it is not shown but spoken, so a colour or emoji has a name ("Farbe 3", "Apfel").
- MUST `choice-cards.not-action` A `ChoiceCards` tap only chooses; anything that runs at once (enters, saves, sends) is `ActionTiles`.
- SHOULD `choice-cards.icon` A line icon goes in the option's `icon` (icon size over the word), not in `art`, which fills the picture square.
- SHOULD `choice-cards.columns` Pick `columns` so labels fit on one line on a 390 phone (2 for long labels, 4 for short ones).
- SHOULD `choice-cards.disabled` A `disabled` option says why nearby (the `hint` or a help text); the arrow keys skip it.
- NEVER `choice-cards.own-grid` No own grid of radio buttons or clickable cards: `ChoiceCards` or `ActionTiles`.

## Do and don't

**Do:** A line icon in `icon`: it stands in icon size over the word.

```tsx
import { useState } from 'react';
import { ChoiceCards } from './foundation/Design.js';

export default function Example() {
  const [prio, setPrio] = useState('normal');
  return <ChoiceCards label="Wie wichtig" value={prio} onChange={setPrio} columns={3} options={[{ value: 'tief', icon: 'leaf', label: 'Tief' }, { value: 'normal', icon: 'bell', label: 'Normal' }, { value: 'hoch', icon: 'flame', label: 'Hoch' }]} />;
}
```

**Don't:** A line icon wrapped in `art`: the picture square holds a tiny icon with empty space around it. (A bare `<Icon>` in `art` is drawn like `icon`; anything else counts as a picture.)

```tsx
import { useState } from 'react';
import { ChoiceCards, Icon } from './foundation/Design.js';

export default function Example() {
  const [prio, setPrio] = useState('normal');
  return <ChoiceCards label="Wie wichtig" value={prio} onChange={setPrio} columns={3} options={[{ value: 'tief', art: <span><Icon name="leaf" /></span>, label: 'Tief' }, { value: 'normal', art: <span><Icon name="bell" /></span>, label: 'Normal' }, { value: 'hoch', art: <span><Icon name="flame" /></span>, label: 'Hoch' }]} />;
}
```

**Example: ActionTiles.** One-tap entries from templates: a tap runs onSelect at once; no choice stays selected.

```tsx
import { ActionTiles } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

export default function Example() {
  return (
    <ActionTiles
      label="Übliche Mahlzeiten"
      onSelect={(id) => toast(`Eingetragen: ${id}`)}
      items={[
        { id: 'Müesli', title: 'Müesli', numbers: '420 kcal · 14 g', icon: 'wheat' },
        { id: 'Salat', title: 'Salat', numbers: '310 kcal · 22 g', icon: 'leaf' },
        { id: 'Suppe', title: 'Suppe', numbers: '280 kcal · 12 g', icon: 'soup' },
      ]}
    />
  );
}
```

## Accessibility

- `ChoiceCards` is a `role="radiogroup"` named by `label`; each tile is a `role="radio"` button with `aria-checked`. Only the chosen tile (or the first enabled one) is in the tab order; the arrow keys move the choice and skip disabled tiles.
- The picture is hidden from screen readers (`aria-hidden`); the label carries the name, also in `dense` where it is not shown.
- `ActionTiles` is a `role="group"` of plain buttons; arrow keys never enter anything, each tile is reached with Tab.
- Tiles keep the 44 target; `dense` tiles are 48.

## Keyboard

| Key | Action |
|---|---|
| Tab | Into the choice cards (the chosen tile), or from action tile to action tile |
| Arrow keys | Move the choice to the next or previous enabled tile (choice cards) |
| Enter, Space | Choose the focused tile, or clear it with `allowEmpty`; on an action tile run it |

## Content

- Labels are one or two words: "Kurz", "Mittel", "2 Min".
- A `hint` says what the option means in a few words ("nebenbei", "ein Block").
- Action tiles: the template's name as title, its figures in `numbers` ("420 kcal · 14 g").

## Props

### ChoiceCards

A choice of one option as tiles with a picture or icon (a format, a symbol, a colour), for a choice that is easier seen than read.

German search terms: Auswahl, Karten, Kacheln, Option, Variante, wählen.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `string` |  | The radio group's name for screen readers ("Format"). |
| `options` (required) | `ChoiceCard<T>[]` |  | The tiles: value, picture (`art`) or `icon`, label, an optional hint, disabled. |
| `value` (required) | `T \| null` |  | The chosen tile's value; null while nothing is chosen. |
| `onChange` (required) | `((value: T \| null) => void) \| ((value: T) => void)` |  | Called with the tapped tile's value, or null when the chosen tile is tapped again. |
| `columns` | `2 \| 3 \| 4` | `3` | Tiles per row (default 3); ignored with `dense`. |
| `ratio` | `number` |  | The picture's width to height (default 1, square; 16 / 9 for a wide preview). |
| `dense` | `boolean` |  | Many small pictures, the word read out only (48 a tile). |
| `compact` | `boolean` |  | Small tiles (64) with the word shown: four short choices ("2 Min", "1 Std") in a phone sheet; a hint there is 12 and may wrap. |
| `name` | `string` |  | The field's name in a `Form`: its error by this name shows under the tiles. |
| `error` | `ReactNode` |  | The error under the tiles ("Bitte ein Format wählen."). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |
| `allowEmpty` | `true \| false` |  | A second tap on the chosen tile clears the choice (value null): an optional answer. |

### ActionTiles

One-tap entries from templates (a usual meal, a usual booking): tiles that are buttons, not a choice; a tap runs `onSelect` at once (arrow keys never enter anything). No picture needed.

German search terms: Vorlagen, Kacheln, schnell, Abkürzung, Aktion.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `string` |  | The group's name for screen readers ("Vorlagen"). |
| `items` (required) | `ActionTile[]` |  | The tiles: id, title, and optional numbers, icon, disabled. |
| `onSelect` (required) | `(id: string) => void` |  | Called with the tile's id on a tap. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Changes

- v1.32.0: `ChoiceCards`: a line icon given as `art` (`art={<Icon name="timer" />}`) is drawn as `icon` (it filled the 75 pt square).
- v1.25.0: `ChoiceCards compact` with `hint`: 8 from the tile's edge, a 12 px hint that may wrap; option `icon` instead of `art`: a line icon in icon size, no picture square.
- v1.24.0: `ChoiceCards compact` (64 tiles with the word shown: four fit a phone sheet) and `allowEmpty` (a second tap clears).

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Segment](https://platform-upstream.github.io/app-foundation/components/segment.md)
- [Chips](https://platform-upstream.github.io/app-foundation/components/chips.md)
- [Select](https://platform-upstream.github.io/app-foundation/components/select.md)
- [Button](https://platform-upstream.github.io/app-foundation/components/button.md)
- [Forms](https://platform-upstream.github.io/app-foundation/patterns/forms.md)
