---
title: Search
group: Inputs
summary: A search field over a list, with a clear button, an optional iOS cancel button and a sticky mode that stays at the top while the list scrolls.
components: [Search]
classes: [.ds-search]
related: [components/chips, components/list, components/field, components/empty-state, patterns/lists]
---

`Search` is a `type="search"` field in a `role="search"` region, as high as a field. While it holds
text a clear button sits at its end; with `cancelLabel` a cancel text button shows beside it while
it is focused or filled, as on iOS. `sticky` keeps it at the top of the page while the list
scrolls.

<!-- example: search/basic -->

## When to use

- Filtering or searching the list right under it: documents, tasks, bookings.
- At the top of a long list, `sticky`, with a `ChipRow` of filters under it.

## When not to use

- A field in a form: `Field`.
- A filter on one property with many values (a type, a year): a `Chip menu` that opens a `ListSheet`.
- Choosing one of a few options: `Segment`, `ChipRow` or `Select`.

<!-- example: search/with-chips -->

## Rules

- MUST `search.placeholder` The placeholder is a sentence that names what is searched ("Dokumente durchsuchen"); it is also the field's spoken name.
- MUST `search.clear` Give `clearLabel` ("Suche leeren"): it names the clear button.
- MUST `search.live` Filter as the person types; never a separate "Suchen" button.
- SHOULD `search.empty` When nothing matches, show an `EmptyState` that repeats the words and offers to clear the search.
- SHOULD `search.sticky` Use `sticky` over a long list, so the search stays reachable; at most one sticky search per page.
- NEVER `search.own` No own search input or `<input type="search">`: it is a raw input (`field.kit-only`).

## Do and don't

::: do search/do-sentence
The placeholder says what is searched.
:::

::: dont search/dont-word
A single word: "Suche" says nothing about what the list holds.
:::

## Accessibility

- The wrapper is a `role="search"` landmark; the input is named by `placeholder` (`aria-label`).
- The input sets `enterKeyHint="search"` and `autoComplete="off"`; `inputProps` passes further attributes.
- The clear button empties the field and keeps the focus in it; the cancel button empties it, leaves the field and calls `onCancel`.
- Say the result count somewhere a screen reader reaches it (a section head's `count`), so filtering is not silent.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves into the field, then to the clear and cancel buttons |
| Escape | Clears the field (browser behaviour of `type="search"`) |
| Enter | Closes the keyboard on a phone; the list already shows the result |

## Content

- Placeholder: "<Things> durchsuchen" ("Aufgaben durchsuchen", "Dokumente durchsuchen").
- `clearLabel`: "Suche leeren"; `cancelLabel`: "Abbrechen".
