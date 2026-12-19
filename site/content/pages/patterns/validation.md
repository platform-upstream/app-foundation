---
title: Validation
summary: Check a field when it is left and the form when it is saved; the error stands under its field as a sentence, a failed save reports with a toast and moves to the first error, optional fields say so.
blurb: Check when a field is left and on save.
order: 7
related: [patterns/forms, components/field, components/toast, patterns/errors, content/language]
---

A form checks what it can before it sends, and says what to change in words, at the field. The
person never searches for the problem and never loses what they typed.

<!-- example: patterns-validation/on-save -->

## When to check

| Moment | What happens |
|---|---|
| typing | nothing; an error already shown goes as soon as the input is right |
| leaving a field | its error appears (empty required field, a number out of range, a date before another) |
| Save | every field is checked; the errors appear, a toast counts them, the focus moves to the first |
| the server answers | its errors land at their fields, or as an error toast when no field fits |

- Never an error on a field the person has not reached yet, and never while they type the first
  characters.
- `NumberField` checks that the text is a number on its own (`invalidText`); the app checks what
  the number must be (more than 0, at most the balance).
- Save stays pressable. A disabled Save does not say what is missing; the errors after a press do.
  A short form in a sheet may disable its one action until its one field is filled
  (Patterns, Sheets).

## The message

- A sentence under the field with the way out: "Bitte einen Betrag eingeben.", "Der Betrag muss
  grösser als 0 sein.", "Das Ende liegt vor dem Anfang. Bitte ein späteres Datum wählen."
- The field's `error` prop sets `aria-invalid` and links the text, so a screen reader reads it
  with the field. A `help` text gives way to the error while it shows.
- No codes, no "ungültig" alone, no blame ("Sie haben …").

## Required and optional

Most fields of a form are needed, so the few optional ones carry "(optional)" in their label.
No star on every field, no legend for the stars. A field that is never needed does not belong in
the form.

::: do patterns-validation/do-optional
Only the optional field says so; everything else is needed.
:::

::: dont patterns-validation/dont-stars
A star on the needed field and a legend that explains the star.
:::

## Server errors

<!-- example: patterns-validation/server-error -->

The server answers with a field and a code (`{"field":"iban","code":"unknown_bank"}`); the app
turns it into its own sentence at that field. A failure without a field (no connection, a
conflict) is an error toast with "Erneut versuchen"; the input stays in the form. Never show the
server's text or status code (Patterns, Errors).

## Rules

- MUST `validation.on-leave` Check a field when it is left and every field on Save; never on the first keystrokes.
- MUST `validation.clear-on-fix` Remove an error as soon as the input is right, without another Save.
- MUST `validation.failed-save` On a failed Save show every error at its field, report with an error toast that counts them, and move the focus to the first.
- MUST `validation.server-sentence` Turn a server error into the app's own sentence at its field, or an error toast with Erneut versuchen when no field fits; keep the input.
- SHOULD `validation.optional` Mark the few optional fields with "(optional)" in the label; no stars on required ones.
- SHOULD `validation.save-enabled` Keep Save pressable and let the errors say what is missing, instead of a disabled button.
- NEVER `validation.no-code` No error codes, raw server text or "ungültig" alone in an error message.
