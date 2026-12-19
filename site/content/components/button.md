---
title: Button
group: Actions
summary: Starts an action. One filled main action per region; everything else is secondary, quiet or a text button.
blurb: Starts an action.
components: [Button, ButtonLink, ButtonRow, ActionBar]
classes: [.ds-btn, .ds-buttonrow, .ds-actionbar]
related: [components/icon-button, components/text-action, components/switch-button, patterns/forms]
---

Buttons start something: save, send, delete, open a sheet. A button that only moves to another
place is a `ButtonLink` (an `<a>` with the button's look) or, in running text and under rows, a
`TextAction`.

<!-- example: button/variants -->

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

<!-- example: button/sizes -->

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

::: do button/do-one-primary
One filled main action; the second action is secondary.
:::

::: dont button/dont-two-primary
Two filled buttons compete; the person cannot tell which one continues.
:::

<!-- example: button/row -->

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
