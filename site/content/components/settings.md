---
title: Settings
group: Shell
summary: "The app's settings on one page: SettingsPage, groups of SettingRow (switch, segment, choice, link) and LookPicker for look steps."
blurb: The app's settings on one page.
components: [SettingsPage, SettingsGroup, SettingRow, LookPicker, LookSwatch]
classes: [.ds-settings, .ds-settings__group, .ds-lookpick, .ds-lookswatch]
related: [components/shell, components/list, components/segment, components/sheet, patterns/forms]
---

Settings live on one page, `/settings`, as iOS does: groups of rows under section heads, one column
at the form width, centred on a wide screen. `SettingRow` covers the four kinds of setting;
`LookPicker` shows a few look steps (corners, shadows) as pictures.

<!-- example: settings/page -->

## When to use

- The app's settings page: `SettingsPage` with `SettingsGroup`s in this order: the person (photo, name, account), "Allgemein" (language, appearance), the app's own switches and choices, connections, pages below.
- An on/off setting: `SettingRow kind="switch"` (the whole row toggles).
- Two or three short values: `kind="segment"`. More values: `kind="choice"` (the value at the end, a `ListSheet` to pick from).
- A page below or a connection: `kind="link"` with the value at the end and a chevron.
- A look step (corner, shadow) picked by sight: `LookPicker` inside a `SettingsGroup`.

## When not to use

- A form that creates or edits data: `Field`s in a form column or a `Sheet`.
- Quick switches in the profile menu: the profile module's menu holds at most two, and one entry to this page.
- A list of entries with their own actions: `Group` and `Row`.

<!-- example: settings/look-picker -->

<!-- example: settings/swatch -->

## Rules

- MUST `settings.one-page` All settings sit on one page (`/settings`, or `#/settings`), reached from the profile card and, on a desktop, from a sidebar entry; Back on it is `phoneOnly`.
- MUST `settings.order` Groups stand in the order person, "Allgemein", the app's own, connections, pages below.
- MUST `settings.saved` A change takes effect and is saved at once; the page has no Save button.
- SHOULD `settings.kind` Pick the row by the value: `switch` for on/off, `segment` for two or three short values, `choice` for more, `link` for a page below.
- SHOULD `settings.hint` A `hint` says what the setting does when the label alone does not; it wraps, never cut.
- SHOULD `settings.group-id` A `SettingsGroup` with a `title` gets an `id`, so the section is named by its head.
- NEVER `settings.switch-group` No row of switches for one value with several options; that is a `segment` or a `choice`.

## Do and don't

::: do settings/do-segment
One value with three options is one row with a segment.
:::

::: dont settings/dont-switches
Three switches for one value: the person cannot tell that they exclude each other.
:::

## Accessibility

- `SettingsPage` is a named `group` when it gets `label`; it marks the shell `data-ds-page="form"` for the centred column.
- `SettingsGroup` is a `<section>`, named by its head when it has `title` and `id`.
- `SettingRow kind="switch"` is one button with `role="switch"` and `aria-checked` (the whole row toggles); `segment` is a `group` of buttons named by `segmentLabel`, the chosen one `aria-pressed`; `choice` opens a `ListSheet` named by the label.
- `LookPicker` is a `radiogroup` named by `label`; one option is in the tab order, the arrow keys move and pick. Each picture is `aria-hidden`, the word names the option.
- `LookSwatch` is decoration (`aria-hidden`); give the choice it illustrates its own words.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves from row to row and through a segment's options; into a LookPicker onto its chosen option |
| Enter, Space | Toggles a switch row, picks a segment option, opens a choice or a link |
| Arrow keys | In a LookPicker: the next or previous option, picked at once |

## Content

- Labels are nouns for what is set: "Sprache", "Startseite", "Kompakte Listen"; no "Aktivieren".
- `hint` is a short sentence about the effect: "Mehr Zeilen auf einen Blick".
- A link row's `value` shows the state: "verbunden", a count.
- `foot` under a group adds one fact that applies to the whole group.
