---
title: Key-value
group: Lists
summary: Label and value pairs of one thing, such as a bill or an account, in a box.
blurb: Label and value pairs of one thing.
components: [KeyValue]
classes: [.ds-kv, .ds-kv--dense, .ds-kv__row, .ds-kv__row--stack, .ds-kv__label, .ds-kv__value, .ds-kv__edit]
related: [components/list, components/hero, components/section-head, components/amount]
---

`KeyValue` shows the facts of one thing as rows of label and value: the sender of a bill, its due
date, its amount. A row with `onClick` or `href` becomes a button or a link with a chevron, or a
pen with `edit`.

<!-- example: key-value/basic -->

## When to use

- The facts on a detail page, under its `Hero`: `KeyValue items`.
- A value the person may change in place: `edit: true` with `onClick` (opens a sheet or a field).
- A value that leads to its own page: `href` (a chevron at the end).
- A long value (an address, a reference, a sentence): `stack: true`, label above, value below.
- Facts in a narrow panel or an inspector: `dense`.

## When not to use

- A list of several things, each with its own title: `Group` with `Row`s.
- A form to fill in: `Field`, `Select` and friends in a form; `KeyValue edit` is for one value at a time.
- Figures that compare at a glance: `StatBand`.
- Many rows of the same columns: `Table`.

<!-- example: key-value/dense -->

## Rules

- MUST `key-value.one-thing` All rows describe the one thing the page or panel shows; a list of things is a `Group`.
- MUST `key-value.stack-long` A value that would wrap beside its label (more than a few words) takes `stack: true`.
- MUST `key-value.edit-action` `edit: true` only together with `onClick` or `href`; without one the pen does not show and the row does nothing.
- SHOULD `key-value.amount` Money in a value is an `Amount`, a state a `Status`; not a hand-written string.
- SHOULD `key-value.label` Give the box a `label` (or a `SectionHead` above it) when the page has more than one.
- NEVER `key-value.empty` No row with an empty value or a dash placeholder: leave the row out.

## Do and don't

::: do key-value/do-stack
The long value stands under its label and reads as one line of text.
:::

::: dont key-value/dont-squeeze
The long value wraps in a narrow column beside its label.
:::

## Accessibility

- With `label` the box is `role="group"` with that name.
- A row with `onClick` is a `<button>`, with `href` an `<a>`; its name is label and value read together. The chevron or pen is decorative: say in the label what the row changes, if the value alone does not.
- Plain rows are not focusable.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves to the next row that edits or opens |
| Enter | Opens a link row or presses an edit row |
| Space | Presses an edit row |

## Content

- Label: a noun, sentence case, no colon ("Fällig", "Absender").
- Value: the fact itself, without repeating the label ("4. Januar 2027", not "Fällig am 4. Januar 2027").
- Dates in full where there is room, amounts with their currency code (`CHF 142.30`).
