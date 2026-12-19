---
title: Context menu
group: Overlays
summary: A menu of actions for one entry, opened from a ⋯ button, long press or right click.
blurb: A menu of actions for one entry.
components: [ContextMenu]
classes: [.ds-menu, .ds-headbtn]
related: [components/sheet, components/icon-button, components/section-head, components/list]
---

A `ContextMenu` is a round ⋯ button with a popover menu: entries 44 high, groups parted by a line,
a destructive entry in red. It places itself at the button, keeps inside the window and closes on
a pick, Escape, a tap outside or a second tap on the button.

<!-- example: context-menu/groups -->

## When to use

- Further actions for one entry, a section or a page that do not deserve a button of their own: share, rename, archive, delete.
- A small choice that changes the view (sort order, show as): `sections` with `checked` entries.
- The same actions on long press or right click of a card or row: `target`.

## When not to use

- One or two actions that are always needed: `Button` or `IconButton` in the head, or `Row endAction`.
- A choice that is a value of a form (a category): `ListSheet` from a `SelectField`.
- Actions with a form or an explanation: a `Sheet`.
- Swipe actions in a list: `Row swipe`; the menu is the visible fallback for the same actions.

<!-- example: context-menu/sections -->

<!-- example: context-menu/target -->

## Rules

- MUST `context-menu.label` `label` names the menu and its object ("Aktionen für Projekt Nord"); it is the button's and the menu's accessible name.
- MUST `context-menu.delete-last` A destructive entry carries `tone: 'negative'` and stands last, in a group of its own.
- MUST `context-menu.visible-way` Long press and right click (`target`) only add to the ⋯ button; the button stays visible.
- SHOULD `context-menu.short` At most about seven entries in two or three groups; more goes on a page or into a `Sheet`.
- SHOULD `context-menu.checked` A choice in the menu uses `checked` on every entry of its section (true for the chosen one, false for the others), not a check icon.
- NEVER `context-menu.confirm-in-menu` No question inside the menu; a pick runs at once, and a destructive one is taken back with an undo `toast()` or confirmed in a `Sheet`.
- NEVER `context-menu.nested` No submenus; a second level is a `Sheet` or a page.

## Do and don't

::: do context-menu/do-delete-last
Ordinary actions first; "Löschen" last, red, in its own group.
:::

::: dont context-menu/dont-delete-first
"Löschen" first and plain, where a quick tap on the first entry hits it.
:::

## Accessibility

- The button has `aria-haspopup="menu"`, `aria-expanded` and `aria-controls`; its name is `label`.
- The menu is a `menu` popover named by `label`; groups are `group` (named by their title), entries `menuitem`, choices `menuitemradio` with `aria-checked`.
- On open the first enabled entry takes the focus; on close the focus returns to the button.
- `disabled` entries are `aria-disabled` and skipped by the arrow keys.
- The app gives: `label`, words for every entry (an icon alone is decoration), and `tone: 'negative'` for destructive entries.

## Keyboard

| Key | Action |
|---|---|
| Enter, Space | On the button: opens or closes the menu; on an entry: runs it |
| Arrow down, Arrow up | Next or previous entry (wraps around) |
| Home, End | First or last entry |
| Escape | Closes the menu, the focus returns to the button |
| Tab | Closes the menu |
| Shift+F10, menu key | On a `target` element: opens the menu |

## Content

- Entries are verbs or short verb phrases in sentence case: "Teilen", "Als bezahlt markieren".
- Section titles say what the choice is about: "Sortieren nach".
- `label` starts with the kind of menu and names the object: "Aktionen für Stromrechnung März".
