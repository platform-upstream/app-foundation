# Segment

> Two to seven options side by side with a sliding thumb, for a view, period or short answer.

Source: https://platform-upstream.github.io/app-foundation/components/segment/

Status: Stable · since v1.23.0 · last changed v1.49.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Segment, ViewSwitch } from './foundation/Design.js';
```

A `Segment` shows a few options in one track; the chosen one sits on a thumb that slides to the
next. It switches at once, inside the page. `ViewSwitch` picks the form by the breakpoint: a
segment on a phone and an upright tablet, text `Tabs` from the desk breakpoint.

**Example: Segment.** The thumb slides to the chosen option; the view changes at once.

```tsx
import { useState } from 'react';
import { Segment } from './foundation/Design.js';

type Period = 'woche' | 'monat' | 'jahr';

export default function Example() {
  const [period, setPeriod] = useState<Period>('monat');
  return (
    <Segment<Period>
      label="Zeitraum"
      value={period}
      onChange={setPeriod}
      options={[{ value: 'woche', label: 'Woche' }, { value: 'monat', label: 'Monat' }, { value: 'jahr', label: 'Jahr' }]}
    />
  );
}
```

## When to use

- Two to five short options that are all visible: a period (Woche, Monat, Jahr), a mode (Hell, Dunkel, System), a short answer (Ja, Nein).
- A figure's period beside its label: `inline` (control height `--ds-control-sm`, as wide as its words).
- A section head's switch: `small`.
- Up to seven options: `wide` (tighter, almost edge to edge below 360).
- A control on a picture, a map or a canvas: `floating`; with icons over the words: `stacked`.
- Views of one page that should be a segment on a phone and tabs on a desktop: `ViewSwitch`.

## When not to use

- More than seven options, or long labels: `Select`, `SelectField` or `ChipRow single`.
- Several options on at once: `ChipRow` with `Chip selected`.
- Views with counts, or many views on a phone: `Tabs` (they scroll sideways).
- An on/off setting: `Row toggle` or `SwitchButton`.
- Navigation between pages: `TabBar` or `Sidebar` (shell).

**Example: Inline, open question and stacked.** inline beside a figure's label; value null while a yes/no question is open; stacked puts the icon over the word.

```tsx
import { useState } from 'react';
import { Segment } from './foundation/Design.js';

export default function Example() {
  const [period, setPeriod] = useState('1j');
  const [paid, setPaid] = useState<string | null>(null);
  const [format, setFormat] = useState('liste');
  return (
    <div className="ds-stack">
      <Segment inline label="Zeitraum" value={period} onChange={setPeriod} options={[{ value: '1m', label: '1M' }, { value: '1j', label: '1J' }, { value: 'max', label: 'Max' }]} />
      <Segment label="Schon zurückbezahlt?" value={paid} onChange={setPaid} options={[{ value: 'ja', label: 'Ja' }, { value: 'nein', label: 'Nein' }]} />
      <Segment stacked label="Darstellung" value={format} onChange={setFormat} options={[{ value: 'liste', label: 'Liste', icon: 'listChecks' }, { value: 'raster', label: 'Raster', icon: 'grid' }, { value: 'kalender', label: 'Kalender', icon: 'calendar' }]} />
    </div>
  );
}
```

**Example: ViewSwitch.** A segment on a phone and an upright tablet, text tabs from the desk breakpoint. Resize the window to see both.

```tsx
import { useState } from 'react';
import { ViewSwitch } from './foundation/Design.js';

export default function Example() {
  const [view, setView] = useState('gesamt');
  return (
    <ViewSwitch
      label="Sichten"
      value={view}
      onChange={setView}
      items={[{ value: 'gesamt', label: 'Gesamt' }, { value: 'konten', label: 'Konten' }, { value: 'depot', label: 'Depot' }, { value: 'plan', label: 'Plan' }]}
    />
  );
}
```

## Rules

- MUST `segment.instant` A segment changes the view at once inside the page; it starts no page transition and nothing is saved behind a confirm.
- MUST `segment.label` Every segment has a `label` that names the choice ("Zeitraum"); it is the group's spoken name.
- MUST `segment.count` A number goes in the option's `count` (muted), never in the label ("Alle" with `count: 2`, not "Alle (2)").
- SHOULD `segment.few` Two to five options; `wide` for six or seven; more go into a select or chips.
- SHOULD `segment.no-wrapper` On a phone a plain segment fills its row; do not put it in a wrapper that sizes it to its content.
- SHOULD `segment.view-switch` Views of a page that are tabs on a desktop use `ViewSwitch`, not a `useBreakpoint` switch of your own.
- SHOULD `segment.open-question` A yes/no question still open starts with `value={null}` (no thumb), not with a guessed answer.
- NEVER `segment.own` No own segmented control of buttons or radios: `Segment`.

## Do and don't

**Do:** The number in `count`: muted, regular weight, part of the option's name.

```tsx
import { useState } from 'react';
import { Segment } from './foundation/Design.js';

export default function Example() {
  const [hints, setHints] = useState('alle');
  return <Segment label="Hinweise" value={hints} onChange={setHints} options={[{ value: 'alle', label: 'Alle', count: 2 }, { value: 'achtung', label: 'Achtung', count: 1 }, { value: 'gut', label: 'Tipps', count: 1 }]} />;
}
```

**Don't:** The number in the label: it competes with the word and changes the option's width.

```tsx
import { useState } from 'react';
import { Segment } from './foundation/Design.js';

export default function Example() {
  const [hints, setHints] = useState('alle');
  return <Segment label="Hinweise" value={hints} onChange={setHints} options={[{ value: 'alle', label: 'Alle (2)' }, { value: 'achtung', label: 'Achtung (1)' }, { value: 'gut', label: 'Tipps (1)' }]} />;
}
```

## Accessibility

- A `role="group"` named by `label`; each option is a `<button aria-pressed>`, so the chosen one is announced as pressed.
- `disabled` on the segment shows the choice but blocks a change (`aria-disabled` and disabled buttons), for example while a change is saved; an option's `disabled` greys out that one.
- Options keep the 44 target, also `small`.
- `floating` keeps 4.5:1 for the words on light, dark and colourful pictures.
- `ViewSwitch` passes `label`, `idBase`, `href` and `link` to `Tabs`; with `Tabs` the app renders the panel (`role="tabpanel"`). In its segment form the items' `count` is not shown.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves from option to option |
| Enter, Space | Chooses the focused option |

## Content

- One or two words per option, sentence case, about the same length.
- The `label` is a noun for the choice: "Zeitraum", "Ansicht", "Zuständig".
- Order by sequence (Woche, Monat, Jahr) or by use, the most used first.

## Anatomy and tokens

Marked on the example Segment. Values light / dark.

| # | Part | Element | Tokens it reads |
|---|---|---|---|
| 1 | Track: The fill all options sit on | `.ds-segment` | `margin-top`: `--ds-group-gap`, `margin-top`: `--ds-space-12`, `min-height`: `--ds-control-lg`, `padding`: `--ds-segment-inset`, `border-radius`: `--ds-radius-segment`, `background`: `--ds-color-bg-fill`, `opacity`: `--ds-ratio-disabled`, `max-inline-size`: `--ds-segment-max`, `box-shadow`: `--ds-segment-track-ring`, `border`: `--ds-border-1` |
| 2 | Thumb: The chosen option's plate; it slides to the next choice | `.ds-segment__thumb` | `top`: `--ds-segment-inset`, `bottom`: `--ds-segment-inset`, `left`: `--ds-segment-inset`, `width`: `--ds-seg-w`, `width`: `--ds-segment-inset`, `width`: `--ds-seg-n`, `transform`: `--ds-seg-x`, `transform`: `--ds-seg-i`, `border-radius`: `--ds-radius-segment`, `border-radius`: `--ds-segment-inset`, `background`: `--ds-segment-thumb`, `box-shadow`: `--ds-segment-ring`, `transition`: `--ds-duration-spatial`, `transition`: `--ds-ease-spatial` |
| 3 | Option: One choice, 44 high as a target | `.ds-segment__option` | `z-index`: `--ds-z-raised`, `min-height`: `--ds-control-lg`, `min-height`: `--ds-segment-inset`, `padding`: `--ds-space-0`, `padding`: `--ds-space-12`, `border-radius`: `--ds-radius-segment`, `border-radius`: `--ds-segment-inset`, `font-size`: `--ds-type-14`, `font-weight`: `--ds-weight-medium`, `color`: `--ds-color-text-muted`, `inset`: `--ds-target`, `outline-offset`: `--ds-border-2`, `padding-inline`: `--ds-space-4`, `min-width`: `--ds-target`, `border-radius`: `--ds-radius-control` |

Component tokens:

- `--ds-segment-inset` = `2px`
- `--ds-segment-max` = `480px`: from the tablet on the segment takes its content's width
- `--ds-segment-thumb` = `#ffffff` / `#ffffff3d`
- `--ds-segment-ring` = `0 1px 2px rgb(0 0 0 / 0.1), 0 0 0 0.5px rgb(0 0 0 / 0.06)` / `0 1px 2px rgb(0 0 0 / 0.4), 0 0 0 0.5px rgb(255 255 255 / 0.08)`
- `--ds-segment-text` = `#121418` / `#f2f3f5`
- `--ds-segment-divider` = `#555b654d` / `#a7adb64d`
- `--ds-segment-track-ring` = `inset 0 0 0 1px #e3e5e9` / `inset 0 0 0 1px #36383f`
- `--ds-segment-count` = `#555b65` / `#a7adb6`
- `--ds-segment-float-track` = `#ffffff` / `#23252b`
- `--ds-segment-float-shadow` = `0 4px 12px rgb(16 24 40 / 0.08), 0 1px 2px rgb(16 24 40 / 0.04)` / `0 4px 12px rgb(0 0 0 / 0.4), 0 1px 2px rgb(0 0 0 / 0.3)`
- `--ds-segment-float-thumb` = `#e9effb` / `#1e2940`
- `--ds-segment-float-text` = `#555b65` / `#a7adb6`
- `--ds-segment-float-text-active` = `#121418` / `#f2f3f5`
- `--ds-segment-icon` = `20px`: stacked: the icon over its word

## Props

### Segment

Two to seven short options side by side with a sliding thumb: a view, a period or a short answer. Longer lists take `Select` or a `ListSheet`.

German search terms: Umschalter, Auswahl, Zeitraum, Ansicht, Woche, Monat, Jahr, wählen, umschalten.

| Prop | Type | Default | Description |
|---|---|---|---|
| `options` (required) | `Array<{ value: T; label: ReactNode; count?: ReactNode; disabled?: boolean; testId?: string; icon?: IconLike }>` |  | The options. `disabled` greys one out (not choosable); `testId` lands on its button as data-testid; `count`: a number after the label, muted ("Alle 2"), part of the option's name; `icon`: a symbol before the word (with `stacked` above it). |
| `value` (required) | `T \| null` |  | null: nothing chosen yet (no thumb, no option pressed; a yes/no question still open). |
| `onChange` (required) | `(value: T) => void` |  | Called with the chosen option's value; the view switches at once. |
| `label` (required) | `string` |  | The group's name for screen readers ("Zeitraum"). |
| `small` | `boolean` |  | In a section head: smaller pill, same 44 target. |
| `inline` | `boolean` |  | Beside a label (a figure's period): --ds-control-sm high and as wide as its words, on the phone too. |
| `wide` | `boolean` |  | Many options (up to 7): tighter, almost edge to edge below 360. |
| `disabled` | `boolean` |  | The choice shows but cannot change (while a change is saved, for readers without the right). |
| `floating` | `boolean` |  | Over a photo, a canvas or a map (a stage): an opaque raised track with a shadow and a tinted thumb, so the words read (AA) on any background, light, dark or colourful. |
| `stacked` | `boolean` |  | The option's icon (20) over a 14 word, --ds-control-lg high (a format, a tool). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### ViewSwitch

Views as a segment on a phone and text tabs beside the sidebar. Views that are routes give each item an `href` (and `link`): beside the sidebar a nav of links; on a phone the segment calls `onChange`, where the app navigates.

German search terms: Ansicht, Ansichten, wechseln, Reiter, Umschalter.

| Prop | Type | Default | Description |
|---|---|---|---|
| `items` (required) | `ViewItem[]` |  | The views: `id` or `value`, label, an optional count, and `href` when the views are routes. |
| `value` (required) | `string` |  | The id of the current view. |
| `onChange` (required) | `(id: string) => void` |  | Called with the chosen view's id (on a phone also for route views: navigate there). |
| `label` (required) | `string` |  | The control's name for screen readers ("Ansicht"). |
| `idBase` | `string` |  | The tabs' id prefix (Tabs `idBase`), for the panels' aria-labelledby. |
| `link` | `TabsLink` |  | The app router's link component for `href` views (Tabs `link`). |

## Changes

- v1.49.0: `ViewSwitch` shows a view's `count` on a phone too: the button's name is then "Alle 2".
- v1.44.2: A full-width `Segment` with short labels ("1×", "2×", "3×", "5×") gives each option at least `--ds-target` (44 on touch, 36 with a mouse) from 744 px on.
- v1.38.0: `Segment` inline and small: the options take their words' width (a label lost 2 px to rounding).

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Tabs](https://platform-upstream.github.io/app-foundation/components/tabs.md)
- [Chips](https://platform-upstream.github.io/app-foundation/components/chips.md)
- [Choice cards](https://platform-upstream.github.io/app-foundation/components/choice-cards.md)
- [Select](https://platform-upstream.github.io/app-foundation/components/select.md)
- [Stage](https://platform-upstream.github.io/app-foundation/components/stage.md)
- [Navigation](https://platform-upstream.github.io/app-foundation/patterns/navigation.md)
