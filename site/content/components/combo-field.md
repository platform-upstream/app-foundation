---
title: Combo field
group: Selection
summary: A searchable choice from many options with icons, hints and groups; on a phone a field that opens a sheet with search, from 744 a combo box that filters as you type.
components: [ComboField]
classes: [.ds-combofield, .ds-combosheet, .ds-combopop]
related: [components/select, components/sheet, components/search, components/form, patterns/forms]
---

`ComboField` picks one value from a long list: a category, an account, a merchant. On a phone it
is a field-like button that opens the module's [`Sheet`](../sheet/) with a search on top and the
grouped list; a tap picks and closes, every time. From 744 it is a combo box: typing filters the
list, ↓ or the chevron opens it, Tab never does.

<!-- example: combo-field/category -->

## When to use

- More than about a dozen options, or options people find faster by typing a few letters.
- Options with an icon, a hint line or groups (`group` on each option, in the order given).

## When not to use

- A short list of plain words: `Select`.
- Two to five options that should all be visible: `Segment` or `RadioGroupField`.
- Several values at once: `SelectField` with `ListSheet multiple`, or `CheckboxGroupField`.
- Free text with suggestions only: `Field` or `Search`.

## Rules

- SHOULD `combo.many` Use `ComboField` instead of `Select` when the list is long or has icons and hints; keep `Select` for short lists of words.
- MUST `combo.value-shown` The field always shows the chosen value (with its icon); before a choice the `placeholder` says what to do ("Kategorie wählen").
- MUST `combo.pick-closes` A tap on an option picks it and closes the sheet, also when another value was chosen before.
- SHOULD `combo.groups` Group options under short headings when there are more than about 15.

## Accessibility

- Phone: a `<button aria-haspopup="dialog">` named by the label and the value; the sheet holds a search field and a `listbox` with `option`s; the focus returns to the field on close.
- Desktop: a `combobox` with a `listbox` popup (React Aria), the label tied, errors with `aria-invalid`.

## Keyboard

| Key | Action |
|---|---|
| Letters | Filter the list |
| ↓ ↑ | Open the list, move in it |
| Enter | Pick the option |
| Escape | Clear the search; on an empty search close the sheet or the list |

## Content

- The label is a noun ("Kategorie", "Konto"); options are short nouns in sentence case.
- A hint says what belongs there ("Migros, Coop, Markt"), not what the option is called again.
