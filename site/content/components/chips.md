---
title: Chips
group: Selection
summary: A row of pill buttons for filters, a single short choice or removable search words.
blurb: Pill buttons that filter or choose.
components: [ChipRow, Chip]
classes: [.ds-chips, .ds-chips-wrap, .ds-chip]
related: [components/search, components/segment, components/tabs, components/select, components/sheet, patterns/lists]
---

A `ChipRow` holds `Chip`s. By default it is one line that scrolls sideways and bleeds to the page
edge, with a fade where more chips wait; `wrap` breaks into lines inside a box (a sheet, a group).
A `Chip` is a toggle (`selected`), a choice in a `single` row, a filter that opens a list
(`menu`), or a removable word (`onRemove`).

<!-- example: chips/filters -->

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

<!-- example: chips/single -->

<!-- example: chips/equal -->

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

::: do chips/do-wrap
In a box the row wraps: every chip shows, none hides behind the fade.
:::

::: dont chips/dont-scroll-in-box
A scrolling row inside a box: the last chips hide behind the fade on a phone, and the row does not bleed to the page edge there.
:::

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
