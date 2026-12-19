# Button

> Starts an action. One filled main action per region; everything else is secondary, quiet or a text button.

Source: https://platform-upstream.github.io/app-foundation/components/button/

Status: Stable · since v1.23.0 · last changed v1.32.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Button, ButtonLink, ButtonRow, ActionBar } from './foundation/Design.js';
```

Buttons start something: save, send, delete, open a sheet. A button that only moves to another
place is a `ButtonLink` (an `<a>` with the button's look) or, in running text and under rows, a
`TextAction`.

**Example: Variants.** The eight variants. primary once per region; secondary is the default.

```tsx
import { Button } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-actions--row">
      <Button variant="primary">Speichern</Button>
      <Button>Abbrechen</Button>
      <Button variant="tinted">Als Fokus</Button>
      <Button variant="ink" icon="check">Erledigt</Button>
      <Button variant="quiet">Später</Button>
      <Button variant="text">Ändern</Button>
      <Button variant="danger">Löschen</Button>
      <Button variant="danger-quiet">Entfernen</Button>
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

**Example: Sizes, icon and busy.** The default height for page heads and forms; compact and small inside lists, heads and tiles. busy keeps the width.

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
- MUST `button.one-height` One control height per page: buttons in the page head, top bar and detail head use the default size (`--ds-control-lg`, 44 on touch, 36 with a mouse); `compact` and `small` only inside lists, section heads and tiles.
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
| 1 | Container: The box: height from the control scale, the radius, the variant's fill and border | `.ds-btn` | `gap`: `--ds-space-8`, `min-height`: `--ds-button-height`, `padding`: `--ds-space-6`, `padding`: `--ds-space-20`, `border-radius`: `--ds-button-radius`, `font-size`: `--ds-type-16`, `font-weight`: `--ds-weight-semibold`, `letter-spacing`: `--ds-text-tracking`, `transform`: `--ds-press-scale`, `transition`: `--ds-duration-button`, `transition`: `--ds-ease-press`, `transition`: `--ds-ease-standard` |
| 2 | Label: The text: one verb, never cut (it wraps at most to two lines) | `.ds-btn__label` | – |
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
| `size` | `'compact' \| 'small'` |  | `compact`: the field height, for a button beside a field or in a head; `small`: a row's end. |
| `block` | `boolean` |  | As wide as its box: only a sheet's or a phone's single main action, never on a desktop page. |
| `icon` | `IconLike` |  | An icon name (icons.json) or element before the words. |
| `busy` | `boolean` |  | While the action runs: a spinner instead of the icon, no second press, still focusable. |
| `children` | `ReactNode` |  | The words: a verb that says what happens ("Speichern", "Betrag übernehmen"). |

Also takes the native <button> attributes.

### ButtonLink

German search terms: Knopf, Link, Verweis, öffnen, Schaltfläche.

| Prop | Type | Default | Description |
|---|---|---|---|
| `size` | `'compact' \| 'small'` |  | `compact`: the field height, for a button beside a field or in a head; `small`: a row's end. |
| `variant` | `ButtonVariant` | `'secondary'` | `primary` is the one main action of a region (at most one); `secondary` (default) the others; `quiet` without a frame; `danger` for a destructive confirmation; `ink`/`tinted` as the brand asks. |
| `block` | `boolean` |  | As wide as its box: only a sheet's or a phone's single main action, never on a desktop page. |
| `icon` | `IconLike` |  | An icon name (icons.json) or element before the words. |

Also takes the native <a> attributes.

### ButtonRow

German search terms: Knöpfe, Aktionen, Knopfreihe, nebeneinander.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` (required) | `ReactNode` |  | The content. |
| `align` | `'start' \| 'end'` | `'end'` |  |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### ActionBar

Detail pages: a slot above (what comes next) and two or three buttons, in the AppShell footer (from a page: `<PageFooter><ActionBar phoneOnly>…</ActionBar></PageFooter>`, DesignShell). `phoneOnly`: from the desk breakpoint the foot disappears; the page shows the same actions in its head (TopBar `tools`, Hero `actions`).

German search terms: Aktionsleiste, Fußleiste, Knöpfe, speichern, unten.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` (required) | `ReactNode` |  | The content. |
| `above` | `ReactNode` |  |  |
| `phoneOnly` | `boolean` |  |  |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Changes

- v1.32.0: `Button busy` is `aria-disabled` and ignores clicks (a form's submit too) until busy ends; it is not dimmed.
- v1.23.0: Page and box: the page has a light tint (`--ds-color-bg-page`, per app `--brand-page` and `--brand-page-dark`), boxes are white with a 1 px line (`--ds-color-bg-surface`, in dark lighter than the page). The box is at least 3.5 L* lighter than the page, 6 in dark (`BOX_GAP`); the kit and the lab matrix check it per brand, so a brand page like `#f7f6f2` (3.1) needs a deeper tone. Control heights come from `--ds-control-lg` and `--ds-control-sm`; controls on one page share one, buttons included (page head, top bar, detail head and everything beside the sidebar `lg`; only the phone's `ActionBar` keeps `--ds-control-xl`).
- v1.23.0: Building blocks for forms and details: `FieldRow` (fields side by side, aligned by subgrid), `ButtonRow` (a form's actions; from 744 px as wide as their words, at the end), `Button variant="text"`, `Group foot` (an action under the box instead of a crowded head), `Status pill`, `PageLayout variant="detail"`, `TableColumn.width` (fixed table layout). A filled button in a section head is drawn as secondary; on a `SuggestCard` the main action is `variant="primary"`. Breakpoints `huge` 1920 and `full` 2400 widen the content on large screens; from 1920 a box, table or head stops at `--ds-group-max` (1200), so a list page on a large screen wants columns or a side column (the split detail grows; its list is 440, 480 from 2400). `TableColumn.drop` (1, 2) lets a column step aside so the title column keeps `--ds-col-title-min`; `PageLayout extra` adds a third detail column from 1400 container width; `.ds-cols--flow` stacks boxes of different height without holes; `--brand-shape: soft` is the rounder shape (14/10) as a brand key. `PageLayout start` puts the side column first only once it stands beside the main (an app that passed `start` only from the split breakpoint can pass it always). `DesignKit extra` takes app content after the mode switch.
- v1.23.0: Sheets and toasts: `design` requires `sheet`, `toast` and `scroll-edges`. An app with its own sheets, dialogs or toasts (Omni) moves them onto `useSheet` and the toast store; two mechanisms side by side fight over focus, scroll lock and the toast region. Error toasts are `role="alert"`, the others `role="status"`: tests that look for `status` on an error change. A toast holds one action; a choice of two (update now / later) is a sheet or a row, not a toast. A `Sheet` `foot` stacks its buttons; a row of buttons is a `ButtonRow` in the foot. `--ds-sheet-inset` (16) is a component token the brand file may lower.
- v1.23.0: Shell structure as attributes, never `:has()` (a `:has()` on the shell restyled the whole document on every badge or row change; traced: style and layout per page change about halved): `AppShell` sets `data-sidebar` on `.app-shell` and `data-nav`/`data-footer` on `.app-shell-column`, `TabBar` sets `data-dock="docked|floating"` on the column, a phone-only `ActionBar` sets `data-phone-only` on the footer, `showSheet` sets `data-sheet-open` on `<html>`, `AppShell` writes the status bar style to `html[data-shell-statusbar]`. An app's own rules on `html:has(…)`, `:root:has(…)`, `body:has(…)` or `.app-shell…:has(…)` move to a class or attribute that the page or component sets (Paper: `.app-shell-main:has(.askpage)` becomes a class on `main`); design-check now reports them (`shell :has()`). A `:has()` inside the page (a group, a row) stays allowed.
- v1.23.0: `TextAction` takes a button's attributes and a ref (`disabled`, `type="submit"`, `form`, an anchor for a sheet); raw `<button class="ds-textaction">` can go. Row actions start every wrapped line at the text edge and keep their targets apart; a `ButtonRow` with a main button and a text action keeps the button's words.
- v1.23.0: Patterns without a new block (docs/design-language.md, "Patterns"): - A sheet section and a repeatable group: `SectionHead` (with an `IconButton` "remove" as `action`) + `FieldRow` + `ButtonRow` with a `TextAction` "add"; sections in a sheet body separated by the section gap, no card in a card. - A panel with a head: `SectionHead count action` + `Group`; a row with a figure: `Row value meta`. - `Row check` is a task (struck through when checked), `Row toggle` an option; `Row swipe` with `start`/`end` actions exists. - Token traps: `--ds-size-full` is the pill radius 999px (write `100%` for a full width); `--ds-leading-N` is the line height for type size N; `--ds-stroke-*` are unitless SVG stroke widths (lengths are `--ds-border-*`/`--ds-size-*`); `--ds-duration-instant` is 1 ms, a press state needs `transition: none`. - Spacing between blocks comes from the module's sibling margins; an app wrapper with its own `margin-top` or `display: flex; gap` doubles it. - Segment widths: without a modifier the phone sizes options by their words; `small` and `inline` options are equally wide. - `import './x.css'` from JS cannot take `layer()`: wrap the file itself in `@layer legacy { … }`. `ButtonLink` is the link that looks like a button. Own field classes lack the iOS date rule: use `.ds-input`. An app without view transitions needs nothing; fade only the content. A plain-JS app first moves to React on the template (the blocks are React).

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Icon button](https://platform-upstream.github.io/app-foundation/components/icon-button.md)
- [Text action](https://platform-upstream.github.io/app-foundation/components/text-action.md)
- [Switch button](https://platform-upstream.github.io/app-foundation/components/switch-button.md)
- [Forms](https://platform-upstream.github.io/app-foundation/patterns/forms.md)
