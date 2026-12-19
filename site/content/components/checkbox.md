---
title: Checkbox and radio
group: Selection
summary: Choices in form rows that are 44 px or more with a 24 px box; CheckboxField for one yes/no, CheckboxGroupField for several options, RadioGroupField for one of a few with a second line or a value.
components: [CheckboxField, CheckboxGroupField, RadioGroupField]
classes: [.ds-checkfield, .ds-choicerow, .ds-choicelist, .ds-radiofield__check]
related: [components/list, components/switch-button, components/segment, components/choice-cards, components/form]
---

The rows look like the module's list rows: the whole row is the target, the box or the check sits
at the start (checkbox) or at the end (radio, like iOS). They are form fields: label on top,
help or error under the group, `name` for the form.

<!-- example: checkbox/single -->

## When to use

- `CheckboxField`: one yes/no in a form that is saved with the form ("Beleg ist vollständig", terms to accept).
- `CheckboxGroupField`: several options that can be on at once.
- `RadioGroupField`: one of two to six options that need a second line or a value at the end (accounts with their balance).

## When not to use

- A setting that takes effect at once: `Row toggle` or `SwitchButton`.
- One of a few short words: `Segment`; with pictures: `ChoiceCards`.
- One of many: `ComboField` or `Select`.

<!-- example: checkbox/radio -->

## Rules

- MUST `choice.kit-only` Checkboxes and radios are these fields or `Row check`/`Group choice`; never a raw `<input type="checkbox">` (ESLint `no-raw-input`).
- MUST `choice.row-target` The whole row toggles; rows are at least 44 px high.
- SHOULD `choice.toggle-vs-check` A switch acts at once, a checkbox is saved with the form; never mix them up.

## Accessibility

- Native checkbox and radio inputs inside labels (React Aria), grouped in a `group` or `radiogroup` named by the label; help and error are tied with `aria-describedby`.
- An error sets `aria-invalid` on the group and is counted by a `Form`.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves to the checkbox, or into the radio group |
| Space | Toggles the checkbox, picks the radio |
| ↑ ↓ | Move between radios |

## Content

- Labels are statements that can be true: "Beleg aufbewahren", not "Möchten Sie den Beleg aufbewahren?".
- The subtitle says what follows from it: "10 Jahre, für die Steuer".
