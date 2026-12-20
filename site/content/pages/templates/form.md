---
title: Form
summary: "A page that takes a new entry: labels on top, two short fields side by side, an amount, a date in a `DatePicker`, Save at the end (on a phone in the bar above the keyboard)."
blurb: A page that takes a new entry.
order: 4
related: [patterns/forms, patterns/validation, components/field, components/select]
---

<!-- screen: templates/form -->

## What it shows

- `Field`, `NumberField` (CHF, two decimals) and `DatePicker` (with quick picks); `FieldRow` puts amount and date side by side and stacks them on a narrow phone.
- Errors appear after the first Save, at the field, in a sentence that says what to do.
- On a phone Save stands in the `ActionBar` (the shell's footer, above the keyboard); on a desktop in a `ButtonRow` at the form's end.

## Adapt it

Mark the optional field, not the required ones. Keep the form one column; a second column only through `FieldRow` for short fields that belong together.
