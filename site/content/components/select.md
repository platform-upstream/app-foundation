---
title: Select
group: Inputs
summary: A choice of one value from a list, as the native select in the field frame (Select) or as a field-like button that opens a list sheet (SelectField).
components: [Select, SelectField]
classes: [.ds-field__control--select, .ds-select-bare, .ds-field__select]
related: [components/field, components/sheet, components/segment, components/choice-cards, components/chips, patterns/forms]
---

`Select` is the native `<select>` in the field frame: as high as a `Field`, the module's chevron,
the system picker (the wheel on iOS). `SelectField` looks like a field but is a button: it shows
the chosen value and opens a [`ListSheet`](../sheet/) (documented on the Sheet page) where the app keeps the options.

<!-- example: select/native -->

## When to use

- `Select`: a short list of plain words (a currency, a month, a country) where the system picker is fine.
- `Select bare`: a select without label line, help and error, in a filter row or a table head; the label becomes its `aria-label`.
- `SelectField` + `ListSheet`: many options, options with a count or a hint, a choice of several (`ListSheet multiple`), or a list the app filters.

## When not to use

- Two or three short values that should all be visible: `Segment`.
- A choice with pictures or icons: `ChoiceCards`.
- Filters over a list: `ChipRow` (a `Chip menu` opens a list sheet for one filter with many values).
- A setting on the settings page: `SettingRow kind="choice"` (it brings its own list sheet).
- Free text: `Field`.
- A long list that people search, with icons, hints or groups (a category, a merchant): [`ComboField`](../combo-field/).

<!-- example: select/sheet -->

## Rules

- MUST `select.kit-only` Choices are `Select` or `SelectField` with a `ListSheet`; never a raw `<select>` or an own dropdown (ESLint `no-raw-select`).
- MUST `select.label` Every select has a `label`; with `bare` or `hideLabel` it is spoken only, so the row around it must make the choice clear.
- MUST `select.value-shown` A `SelectField` always shows the chosen value; before a choice it shows a `placeholder` ("Bitte wählen"), never an empty field.
- SHOULD `select.native-short` Use `Select` for up to about a dozen plain words; with more, or with counts and hints, use `SelectField` and a `ListSheet`.
- SHOULD `select.sheet-title` The `ListSheet` title repeats the field's label, so the person knows what they choose.
- NEVER `select.navigate` A select never navigates or runs an action on change; it only sets a value. For views use `Tabs`, `Segment` or `ViewSwitch`.

## Do and don't

::: do select/do-placeholder
Before a choice the field says what to do; after it, the value.
:::

::: dont select/dont-empty
An empty select field: it looks broken, and nobody can tell it opens a list.
:::

<!-- example: select/bare -->

## Accessibility

- `Select` is a native `<select>`: the label is tied with `for`, help and error with `aria-describedby`, `error` sets `aria-invalid`. The system picker brings its own keyboard and screen reader support.
- `SelectField` is a `<button aria-haspopup="dialog">` named by its label; its text is the value. The `ListSheet` is a modal dialog with a `listbox` of `option`s (`aria-selected`), focus moves into it and back on close.
- A single `ListSheet` closes on pick; with `multiple` it keeps open and its foot holds a done button (`doneLabel`).
- `bare` uses a string `label` as `aria-label`; give a string there.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves the focus to the select or the select field |
| Space, Enter | Opens the system picker or the list sheet |
| Arrow keys | Change the value in a native select (system behaviour) |
| Escape | Closes the list sheet without a change |

## Content

- The label is a noun: "Kategorie", "Konto", "Währung".
- Options are short nouns in sentence case, in a meaningful order (by use or by sequence), not by chance.
- A placeholder asks for the choice: "Bitte wählen", "Kategorie wählen".
- In a bare filter select, the first option names the whole: "Alle Räume", "Alle Arten".
