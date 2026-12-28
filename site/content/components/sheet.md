---
title: Sheet
group: Overlays
summary: A modal layer for a short task, choice or explanation, docked at the bottom on a phone.
blurb: A layer for a short task or choice.
components: [Sheet, ListSheet]
classes: [.ds-sheet, .ds-option]
related: [patterns/sheets, components/select, components/context-menu, components/lightbox, components/button]
---

A `Sheet` lies over the page for one short task: a form, a confirmation, an explanation. It sits on
the `sheet` module's `<dialog>` (top layer, focus, scroll lock, Escape, drag to close). `ListSheet`
is a `Sheet` with a list of options to pick one or several from.

<!-- example: sheet/form -->

## When to use

- A short form that belongs to the page (new folder, edit an entry): `Sheet` with the main action in `foot`.
- A confirmation before something that cannot be undone: `Sheet` with one `danger` or `primary` action in `foot`.
- An explanation longer than two sentences: `Sheet` without a foot.
- A choice from a list (category, account, sort order): `ListSheet`, opened from a `SelectField` or a `SettingRow kind="choice"`.

## When not to use

- A short explanation beside a label: `InfoTip`.
- A few actions for one entry: `ContextMenu`.
- A report after an action ("Gelöscht"): `toast()`.
- A long task with several steps or its own URL: a page (a pushed route), not a sheet.
- A choice from two or three short values that fit in the row: `Segment` or `Select`.

<!-- example: sheet/info -->

<!-- example: sheet/list-sheet -->

<!-- example: sheet/list-sheet-multi -->

The head takes a `lead` (an `IconChip` or a logo) and a `subtitle` (one line). `tall` opens the
sheet at the large stop (92 % of the screen). The body renders only while the sheet is open; a form
that keeps its input between openings sets `keepMounted`. A line under the head and over the foot
shows only while the body scrolls under them.

## One sheet after another

A sheet that hands over to another (a list to a detail) closes in the same state change in which the
next one opens: `onClick={() => setSheet('detail')}`. The module then swaps the content with a short
fade and leaves the scrim still. While a sheet slides out it keeps what it showed, so the app may
clear the entry at once.

## Rules

- MUST `sheet.module-only` Every modal layer is `Sheet`, `ListSheet`, `MoreSheet` or `Lightbox`; never an own `<dialog>`, a `position: fixed` layer or a modal library (lint `design/no-raw-dialog`).
- MUST `sheet.one-action` On a phone the foot holds one main action, `<Button variant="primary" block>`; the × in the head cancels, so the foot has no "Abbrechen".
- MUST `sheet.close-label` `closeLabel` names the × in the app's language ("Schliessen"); it is the button's accessible name.
- SHOULD `sheet.row-foot` Several actions in the foot stand in a `ButtonRow` (right-aligned by their words from 744), never stacked by hand.
- SHOULD `sheet.choice` A pick from a list is a `ListSheet`, not a `Sheet` with own buttons or rows.
- SHOULD `sheet.stable-page` A sheet over a long list keeps the page's element stable (`useMemo` for the list, or the open state in a component of its own), so opening it does not re-render every row.
- NEVER `sheet.sideways` Nothing in a sheet scrolls sideways (audit `ds-sheet-overflow`); wide content wraps or goes on a page.
- NEVER `sheet.glass` No translucent or blurred sheet in app code; glass is a brand choice (`--brand-sheet: glass`), off by default.

## Do and don't

::: do sheet/do-one-action
One full-width action in the foot; the × cancels.
:::

::: dont sheet/dont-cancel
"Abbrechen" repeats the ×, and "OK" does not say what happens.
:::

## Accessibility

- The sheet is a modal `<dialog>` in the top layer, named by its title (`aria-labelledby`); everything behind it is inert.
- On open, a touch screen focuses the dialog itself (no keyboard pops up); with a mouse the element marked `data-autofocus` takes the focus. On close the focus goes back to the opener.
- The × is a `CloseButton` with `closeLabel` as its name. The sheet shows no focus ring round itself; its controls show theirs on keyboard focus.
- `ListSheet` renders a `listbox` named by the title, options as `option` with `aria-selected`; `multiple` sets `aria-multiselectable`.
- The app gives: `title`, `closeLabel`, a visible label for every field inside, and `doneLabel` with `multiple`.

## Keyboard

| Key | Action |
|---|---|
| Tab, Shift+Tab | Moves between the controls inside the sheet |
| Escape | Closes the topmost sheet (`onClose`) |
| Enter, Space | Presses the focused button or picks the focused option |

## Content

- The title names the task or the object: "Neue Mappe", "Dokument ablegen?"; a question only for a confirmation.
- The foot's button says what happens: "Mappe anlegen", "In Projekt Nord ablegen", never "OK" or "Ja".
- `subtitle` is one line of context ("Für Projekt Nord"), not a second title.
- `ListSheet` options are nouns in sentence case; a `hint` says what the option holds, in a few words.
