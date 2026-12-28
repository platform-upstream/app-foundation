---
title: List
group: Lists
summary: Rows in a calm box, each with lead, title and value, that open, check, toggle or choose.
blurb: A calm box of rows.
components: [Group, Row]
classes: [.ds-group, .ds-row, .ds-row__lead, .ds-row__body, .ds-row__end, .ds-row-after, .ds-swipe__acts]
related: [components/section-head, components/key-value, components/table, components/amount, components/icon-chip, patterns/lists]
---

Most screens are lists: bookings, documents, tasks, settings. A `Group` is the box (a `<ul>`),
each `Row` renders its `<li>`. A row has one text edge, a lead in the 44 column, a value at the
end, and one way to act: open (`href`, `onClick`), check, toggle, choose or select.

<!-- example: list/basic -->

## When to use

- A list of things the person opens: `Row href` (or `link` for the app's router) or `Row onClick`.
- A task that gets done: `Row check` (the title is struck through when checked); a task whose row also opens: `checkButton`.
- An option that is on or off: `Row toggle` (a switch at the end).
- One choice among a few: `Group choice` with a `Row option` per value.
- Several picks from a list: `Row select`.
- Bookings: `Row metaLine` with `middle` for the purpose from 744 on, `unread` for new ones.

## When not to use

- Label and value facts of one thing (IBAN, due date, owner): `KeyValue`.
- Many columns to compare on a wide screen: `Table`; a phone shows the same data as rows.
- Pictures with a title under them (albums, people): `MediaTile` in a `Shelf` or `TileGrid`.
- Choices with pictures or a large tap area: `ChoiceCards`; two to four views of one page: `Segment`.
- A box that opens in place to show more text: `Disclosure`.

<!-- example: list/check-toggle -->

<!-- example: list/choice -->

<!-- example: list/booking -->

<!-- example: list/actions -->

<!-- example: list/select -->

## Rules

- MUST `list.row-in-group` A `Row` stands inside a `Group` (it renders an `<li>`); never build rows from own `<div>`s or put a group inside a row.
- MUST `list.one-target` A row does one thing as a whole: open, `check`, `toggle`, `option` or `select`. A second target goes in `endAction` (one small button), `actions` (text actions under the row) or `checkButton`, never as a button inside `title` or `end`.
- MUST `list.swipe-elsewhere` Every `swipe` action is also reachable without a swipe (the detail page, a `ContextMenu` in `end`, `actions`): swipe buttons are out of the tab order.
- MUST `list.choice-label` A `Group choice` has a `label` that names the choice; a `disabled` option says why in its `subtitle`.
- SHOULD `list.chevron-more` Leave the chevron off: rows that open show none. Use `more` for the show-all row at the end of a shortened list, `chevron` only for a row that opens a further list.
- SHOULD `list.subtitle-array` Pass a subtitle of several parts as an array (`['12.12.', 'Energie Nord']`): the module joins them with " · " and shortens only the last.
- SHOULD `list.amount-value` Put money in `value` as an `Amount`, and a date or due note in `meta` with `metaTone` when it is late or near.
- SHOULD `list.long` Set `Group long` only for lists of 50 rows and more; a short list gains nothing.
- SHOULD `list.glide` Set `Group glide` where a tap changes the order (a checked task goes to the end), so the eye can follow the row; the rows need stable keys, and it is not for `long` lists.
- NEVER `list.check-for-option` No `check` for a setting: a checked title is struck through and reads as done. Use `toggle`.

## Do and don't

::: do list/do-toggle-setting
A setting is a `toggle`: the switch at the end says on or off.
:::

::: dont list/dont-check-setting
A setting as a `check`: the title is struck through and reads like a finished task.
:::

## Accessibility

- `Group` renders a `<ul>`; give it a `label` when the list has no visible section head above it.
- A row with `href` is a link, with `onClick` a `<button>` (`expanded` sets `aria-expanded`, `selected` sets `aria-current`). `check` and `select` render `role="checkbox"`, `toggle` `role="switch"`, each with `aria-checked`.
- `Group choice` renders `role="radiogroup"` named by `choice.label`; each `Row option` is a `role="radio"` with `aria-checked`, only the chosen one is in the tab order (every enabled one while none is chosen), and a `disabled` option is `aria-disabled` and skipped by the arrow keys.
- `checkButton` is its own `role="checkbox"` button named by its `label`; with `paused` or without `onToggle` it is an image with that label, not a button.
- The lead, the check marks, the switch and the unread dot are decorative (`aria-hidden`); say in the title or subtitle what they show. `IconChip` leads stay silent unless they get a `label`.
- Swipe actions have `tabIndex={-1}`: keyboard and screen reader users need the same actions elsewhere.
- Hover is a neutral surface with a mouse only; the focus ring shows on keyboard focus (`:focus-visible`).

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves to the next row, end button, check button or text action |
| Enter | Opens a link row; presses a button row |
| Space | Presses a button row: checks, toggles, selects or chooses |
| Arrow Down, Arrow Right | In a `Group choice`: moves to the next option and chooses it |
| Arrow Up, Arrow Left | In a `Group choice`: moves to the previous option and chooses it |

## Content

- Title: the thing itself, short, sentence case ("Stromrechnung Dezember"), no full stop. The most telling word first.
- Subtitle: who or where and when, parts in an array; no repetition of the title.
- `meta`: relative time for the near past and future ("gestern", "in 3 Tagen"), a short date otherwise ("12. Jan.").
- The show-all row says how many: "Alle 24 Rechnungen".
- A disabled option's subtitle gives the reason, not "nicht verfügbar".
