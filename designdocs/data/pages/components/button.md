# Button

> Starts an action. One filled main action per region; everything else is secondary, quiet or a text button.

Source: https://platform-upstream.github.io/app-foundation/components/button/

Status: Stable · since v1.23.0 · last changed v1.42.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Button, ButtonLink, ButtonRow, ActionBar } from './foundation/Design.js';
```

Buttons start something: save, send, delete, open a sheet. A button that only moves to another
place is a `ButtonLink` (an `<a>` with the button's look) or, in running text and under rows, a
`TextAction`.

**Example: Variants.** The eight variants, in rows by job: each row holds at most one filled button, as a region does. primary once per region; secondary is the default.

```tsx
import { Button } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-stack">
      <div className="ds-actions--row">
        <Button variant="primary">Speichern</Button>
        <Button>Abbrechen</Button>
        <Button variant="quiet">Später</Button>
      </div>
      <div className="ds-actions--row">
        <Button variant="ink" icon="check">Erledigt</Button>
        <Button variant="tinted">Als Fokus</Button>
        <Button variant="text">Ändern</Button>
      </div>
      <div className="ds-actions--row">
        <Button variant="danger">Löschen</Button>
        <Button variant="danger-quiet">Entfernen</Button>
      </div>
    </div>
  );
}
```

## When to use

- The main action of a page, a sheet or a form: `variant="primary"`, once per region.
- Further actions beside it: `secondary` (the default), `quiet` for the least important one.
- Destructive actions: `danger` when the deletion is the main action of a confirmation, `danger-quiet` in a list of options.
- A form's actions: inside a `ButtonRow`; on a phone they share the width, from the tablet on they are as wide as their words, at the end.
- A detail page on a phone: its two or three actions in an `ActionBar phoneOnly` in the page footer; from the desk breakpoint the same actions stand in the page head.

## When not to use

- Navigation to another page: `ButtonLink` or a `Row href`, never `onClick={() => navigate(...)}` on a `Button`.
- An action inside a sentence or under a list row: `TextAction`.
- An icon without words (close, more, a tool): `IconButton` with a `label`.
- An on/off state: `SwitchButton` or `Row toggle`; a button whose variant changes does not say it is on.

**Example: Sizes, icon and busy.** The default is 50 on a phone (44 in a page head and from 900, 36 with a mouse); compact (44, a field's height) and small (36) inside lists, heads and tiles. busy keeps the width.

```tsx
import { useState } from 'react';
import { Button } from './foundation/Design.js';

export default function Example() {
  const [busy, setBusy] = useState(false);
  const send = () => {
    setBusy(true);
    setTimeout(() => setBusy(false), 1600);
  };
  return (
    <div className="ds-actions--row">
      <Button variant="primary" icon="send" busy={busy} onClick={send}>Senden</Button>
      <Button size="compact" icon="plus">Neu</Button>
      <Button size="small">Bezahlt</Button>
    </div>
  );
}
```

## Rules

- MUST `button.one-primary` At most one filled button (`primary`, `ink` or `tinted`) per region: page head, sheet foot, form, card.
- MUST `button.words` A button says what happens, as a verb or verb phrase in the app's language ("Speichern", "Rechnung senden"), never "OK" or "Ja".
- MUST `button.busy` While its request runs a button shows `busy` (a spinner in place of the icon, the width stays) and the app ignores a second press.
- MUST `button.one-height` Leave `size` out where a button stands alone: the module sets the height by place. In a page head, the top bar and a detail head it is the head's `--ds-control-lg` (44 on touch, 36 with a mouse); elsewhere `--ds-button-height`: 50 on touch below 900 (a form's or a sheet's main action), 44 on touch from 900, 36 with a mouse. `compact` (44, the field height) and `small` (36) only inside lists, section heads and tiles.
- SHOULD `button.secondary-default` Leave `variant` out for the usual case: the default is `secondary`.
- SHOULD `button.row-gap` Buttons side by side stand in a `ButtonRow` or `.ds-actions--row` (gap `--ds-action-gap`, 8), never in an own flex box with its own gap.
- NEVER `button.block-desktop` No `block` (full width) button from the tablet on: `block` is for the main action of a phone sheet or form.
- NEVER `button.head-filled` No filled button in a section head: the module draws it as `secondary` anyway.
- NEVER `button.icon-only` No `Button` with an icon and no words: use `IconButton label`.

## Do and don't

**Do:** One filled main action; the second action is secondary.

```tsx
import { Button, ButtonRow } from './foundation/Design.js';

export default function Example() {
  return (
    <ButtonRow>
      <Button>Entwurf behalten</Button>
      <Button variant="primary">Rechnung senden</Button>
    </ButtonRow>
  );
}
```

**Don't:** Two filled buttons compete; the person cannot tell which one continues.

```tsx
import { Button, ButtonRow } from './foundation/Design.js';

export default function Example() {
  return (
    <ButtonRow>
      <Button variant="primary">Entwurf behalten</Button>
      <Button variant="primary">Rechnung senden</Button>
    </ButtonRow>
  );
}
```

**Example: Form actions in a ButtonRow.** On a phone the buttons share the width; from the tablet on they stand at the end, as wide as their words.

```tsx
import { Button, ButtonRow } from './foundation/Design.js';

export default function Example() {
  return (
    <ButtonRow>
      <Button>Abbrechen</Button>
      <Button variant="primary">Speichern</Button>
    </ButtonRow>
  );
}
```

## Accessibility

- A `Button` renders a native `<button type="button">`: Enter and Space press it, it is in the tab order, the focus ring shows on keyboard focus only (`:focus-visible`).
- `busy` sets `aria-busy`; keep the words while it runs, so screen readers still announce the action.
- Disabled buttons are announced and skipped by pointer; say why nearby (a help text or a banner) instead of a silent grey button.
- Touch targets are at least 44 px high on touch devices, also for `compact` and `small` (the hit area grows with `::before`).

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves the focus to the next button |
| Enter, Space | Presses the button |

## Content

- Verbs in the infinitive, sentence case, no full stop: "Speichern", "Als erledigt markieren".
- Name the object when the region has several: "Rechnung löschen" rather than "Löschen".
- Keep it under three words where possible; never wrap a button label to two lines on a phone.

## Anatomy and tokens

Marked on the example Sizes, icon and busy. Values light / dark.

| # | Part | Element | Tokens it reads |
|---|---|---|---|
| 1 | Container: The box: height from the control scale, the radius, the variant's fill and border | `.ds-btn` | `gap`: `--ds-space-8`, `min-height`: `--ds-button-height`, `padding`: `--ds-space-6`, `padding`: `--ds-space-20`, `border-radius`: `--ds-button-radius`, `transform`: `--ds-press-scale`, `transition`: `--ds-duration-button`, `transition`: `--ds-ease-press`, `transition`: `--ds-ease-standard` |
| 2 | Label: The words, no element of their own: one verb, never cut | `.ds-btn` | `font-size`: `--ds-type-16`, `font-weight`: `--ds-weight-semibold`, `letter-spacing`: `--ds-text-tracking` |
| 3 | Icon: Optional, before the label, 20 px in the label's colour | `.ds-i` | `width`: `--ds-icon`, `height`: `--ds-icon`, `stroke-width`: `--ds-icon-stroke` |

Component tokens:

- `--ds-button-height` = `50px`
- `--ds-button-height-compact` = `44px`
- `--ds-button-height-small` = `36px`
- `--ds-button-radius` = `8px`

## Props

### Button

`busy`: a spinner, and the button takes no second press (click, Enter, a form's submit) until busy ends; it stays focusable (aria-disabled) and is not dimmed.

German search terms: Knopf, Schaltfläche, Taste, Aktion, speichern, senden, löschen, abbrechen, klicken.

| Prop | Type | Default | Description |
|---|---|---|---|
| `variant` | `ButtonVariant` | `'secondary'` | `primary` is the one main action of a region (at most one); `secondary` (default) the others; `quiet` without a frame; `danger` for a destructive confirmation; `ink`/`tinted` as the brand asks. |
| `size` | `'compact' \| 'small' \| 'sm'` |  | `compact`: the field height, for a button beside a field or in a head; `small`: a row's end. |
| `block` | `boolean` |  | As wide as its box: only a sheet's or a phone's single main action, never on a desktop page. |
| `icon` | `IconLike` |  | An icon name (icons.json) or element before the words. |
| `busy` | `boolean` |  | While the action runs: a spinner instead of the icon, no second press, still focusable. |
| `children` | `ReactNode` |  | The words: a verb that says what happens ("Speichern", "Betrag übernehmen"). |

Also takes the native <button> attributes.

### ButtonLink

A link that looks like a `Button`: for an action that opens a page or an address. A press that changes something is a `Button`.

German search terms: Knopf, Link, Verweis, öffnen, Schaltfläche.

| Prop | Type | Default | Description |
|---|---|---|---|
| `size` | `'compact' \| 'small' \| 'sm'` |  | `compact`: the field height, for a button beside a field or in a head; `small`: a row's end. |
| `variant` | `ButtonVariant` | `'secondary'` | `primary` is the one main action of a region (at most one); `secondary` (default) the others; `quiet` without a frame; `danger` for a destructive confirmation; `ink`/`tinted` as the brand asks. |
| `block` | `boolean` |  | As wide as its box: only a sheet's or a phone's single main action, never on a desktop page. |
| `icon` | `IconLike` |  | An icon name (icons.json) or element before the words. |

Also takes the native <a> attributes.

### ButtonRow

The buttons under a form or a text, the main one last: side by side from the tablet on, one under the other on a phone.

German search terms: Knöpfe, Aktionen, Knopfreihe, nebeneinander.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` (required) | `ReactNode` |  | The buttons, the main one last. |
| `align` | `'start' \| 'end'` | `'end'` | Where the buttons sit from the tablet on: at the end (default) or the start. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### ActionBar

Detail pages: a slot above (what comes next) and two or three buttons, in the AppShell footer (from a page: `<PageFooter><ActionBar phoneOnly>…</ActionBar></PageFooter>`, DesignShell). `phoneOnly`: from the desk breakpoint the foot disappears; the page shows the same actions in its head (TopBar `tools`, Hero `actions`).

German search terms: Aktionsleiste, Fußleiste, Knöpfe, speichern, unten.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` (required) | `ReactNode` |  | Two or three buttons. |
| `above` | `ReactNode` |  | A line above the buttons (what comes next, a sum). |
| `phoneOnly` | `boolean` |  | Hides the bar from the desk breakpoint on; the page shows the same actions in its head. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Changes

- v1.42.0: `Button` and `ButtonLink` with an icon and words get `ds-btn--lead`: the icon sits 4 px closer to the edge than the words' side (16 | 20).
- v1.36.0: `ButtonRow`: buttons keep equal widths while their labels fit; a longer label is no longer clipped, the row wraps instead.
- v1.32.0: `Button busy` is `aria-disabled` and ignores clicks (a form's submit too) until busy ends; it is not dimmed.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Icon button](https://platform-upstream.github.io/app-foundation/components/icon-button.md)
- [Text action](https://platform-upstream.github.io/app-foundation/components/text-action.md)
- [Switch button](https://platform-upstream.github.io/app-foundation/components/switch-button.md)
- [Forms](https://platform-upstream.github.io/app-foundation/patterns/forms.md)
