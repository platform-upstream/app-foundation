---
title: Choice cards
group: Selection
summary: A choice of one option shown as tiles with a picture or an icon (ChoiceCards), and one-tap tiles that enter a template at once (ActionTiles).
components: [ChoiceCards, ActionTiles]
classes: [.ds-choices, .ds-choice, .ds-actiontiles, .ds-actiontile]
related: [components/segment, components/chips, components/select, components/button, patterns/forms]
---

`ChoiceCards` is a radio group of tiles in 2 to 4 `columns`: each tile has a picture (`art`: an
image, an emoji, a colour swatch) or a line `icon`, a label and an optional `hint`; the chosen
tile is tinted with a check. `ActionTiles` look similar but are buttons: a tap enters a template at
once ("Müesli", a usual booking); they are not a choice.

<!-- example: choice-cards/basic -->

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

<!-- example: choice-cards/compact -->

## Rules

- MUST `choice-cards.label` Every `ChoiceCards` and `ActionTiles` has a `label` that names the group ("Symbol", "Übliche Mahlzeiten").
- MUST `choice-cards.dense-label` With `dense` each option still has a `label`: it is not shown but spoken, so a colour or emoji has a name ("Farbe 3", "Apfel").
- MUST `choice-cards.not-action` A `ChoiceCards` tap only chooses; anything that runs at once (enters, saves, sends) is `ActionTiles`.
- SHOULD `choice-cards.icon` A line icon goes in the option's `icon` (icon size over the word), not in `art`, which fills the picture square.
- SHOULD `choice-cards.columns` Pick `columns` so labels fit on one line on a 390 phone (2 for long labels, 4 for short ones).
- SHOULD `choice-cards.disabled` A `disabled` option says why nearby (the `hint` or a help text); the arrow keys skip it.
- NEVER `choice-cards.own-grid` No own grid of radio buttons or clickable cards: `ChoiceCards` or `ActionTiles`.

## Do and don't

::: do choice-cards/do-icon
A line icon in `icon`: it stands in icon size over the word.
:::

::: dont choice-cards/dont-icon-art
A line icon wrapped in `art`: the picture square holds a tiny icon with empty space around it. (A bare `<Icon>` in `art` is drawn like `icon`; anything else counts as a picture.)
:::

<!-- example: choice-cards/action-tiles -->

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
