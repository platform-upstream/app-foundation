---
title: Form
group: Inputs
summary: A form whose fields show their errors under them, by name from the app's check (zod optional) or the field's own; a submit with errors focuses the first one on a desktop and scrolls to it on a phone; FieldShell gives an own control the field frame.
components: [Form, FieldShell, FieldMessage, FormTextProvider]
classes: [.ds-field]
related: [components/field, components/amount-field, components/date-picker, components/combo-field, components/checkbox, components/toast, patterns/forms]
---

`Form` is a `<form>` that keeps the errors next to the fields. `validate` returns errors by field
`name`; with zod, `formErrors(schema.safeParse(values).error?.issues)` turns the issues into that
shape (the module itself has no zod). A field's own finding (an amount that is no number, a date
after `max`) blocks the submit too. After the first submit the check runs on every change, so an
error goes as soon as it is fixed.

<!-- example: form/booking -->

## When to use

- Every form with more than one field that is saved with a button.
- `FieldShell`: an own control (a computed value, a picker the module does not have) in the same frame as every field; `FieldMessage` for the help or error line of a control whose label React Aria renders.
- `FormTextProvider`: words of the controls in another language or tone (the module's defaults are German).

## When not to use

- A single field that saves on its own (a search, a quick add): `Search` or `AddField`.
- Settings that act at once: `SettingRow`.

<!-- example: form/shell -->

## Rules

- MUST `form.errors-at-field` Errors stand under their field, by `name`; a toast only says how many ("2 Felder brauchen noch eine Angabe.").
- MUST `form.first-error` A submit with errors focuses the first invalid field on a desktop and scrolls it into view on a phone, without raising the keyboard.
- MUST `form.toast-clear` The error toast never covers the submit button on a phone.
- SHOULD `form.zod-optional` A schema may be zod (through `formErrors`) or plain code; the module never requires a validation library.
- SHOULD `form.enter` Enter in a field submits; the submit button is `Button type="submit"` inside the form.

## Accessibility

- `noValidate`: the browser's bubbles are off, the module's errors are tied to the fields (`aria-invalid`, `aria-describedby`).
- `FieldShell` sets the ids `${id}-label`, `${id}-help` and `${id}-error`; the own control takes `id` and points to them.

## Keyboard

| Key | Action |
|---|---|
| Enter | Submits the form (an amount takes its typed text first) |
| Tab | Moves through the fields; after a failed submit the focus is on the first error |

## Content

- Errors say what to do: "Bitte eine Kategorie wählen.", not "Ungültig".
- The toast counts: "Ein Feld braucht noch eine Angabe." / "3 Felder brauchen noch eine Angabe."
