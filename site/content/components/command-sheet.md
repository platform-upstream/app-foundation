---
title: Command palette
group: Overlays
summary: One field that finds pages, runs actions and searches the app's content.
blurb: Find a page, run an action, search content.
components: [CommandSheet]
classes: [.ds-command, .ds-command__option, .ds-kbd]
related: [components/search, components/sheet, components/combo-field, components/shell]
---

`CommandSheet` (`./foundation/DesignCommand.js`) is the search behind the button at the top right and
⌘K. The app gives it `groups` (pages, actions, loaded content) and, for content on the server,
`search`. Ranking, recent picks and the shortcut guard come from the module `palette`, which `design`
installs with it. `useCommandSheet` keeps the open state and binds the keys.

<!-- example: command/basic -->

## When to use

- An app with more pages than its tab bar shows, or with content people look up by name.

## When not to use

- Filtering the list of the page itself: `Search`.
- Picking a value for a form field: `ComboField`.

## Rules

- MUST `command.button` The palette also opens from a visible search button; ⌘K alone does not exist on a phone.
- MUST `command.stable-ids` Every item has a stable `id` ("page:/train"), unique in the palette; the recent picks are kept by it.
- SHOULD `command.aliases` Give pages the other words people type for them as `aliases`.
- SHOULD `command.limit` Mark one-per-thing rows `typedOnly` and give long groups a `limit`, so the empty palette stays short.

## Accessibility

- A `combobox` with `aria-activedescendant` over a grouped `listbox`; the focus stays in the field, the number of matches is announced.
- Keys during IME input are left to the IME. ⌘K never opens the palette over another sheet.

## Keyboard

| Key | Action |
|---|---|
| ⌘K, Ctrl+K | Open and close |
| ↓ ↑ | Move, from the end back to the start |
| Home, End | First and last row while the field is empty |
| Enter | Open or run; with ⌘ or Ctrl a link opens in a new tab |
| Escape | Close |

## Content

- A label says where it leads or what happens ("Verträge", "Beleg erfassen"); the second line says where it belongs.
