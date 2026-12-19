---
title: Text action
group: Actions
summary: A text button or link in the brand colour, for section heads, action lines and banners.
blurb: A text button or link in the brand colour.
components: [TextAction]
classes: [.ds-textaction]
related: [components/button, components/icon-button, components/section-head, components/list, components/banner]
---

A `TextAction` is a button that is only words in the brand colour, 44 high to touch. With `href`
it renders a link (`external` opens a new tab and adds a small arrow). It is the quiet action of a
section head, an action line under a row and a banner.

<!-- example: text-action/places -->

## When to use

- The action of a section head: "Alle", "Vergleichen" (`SectionHead action`).
- An action line under a list row: `Row actions` with `TextAction inline`, the less important one `muted`.
- The action of a `Banner`.
- A link that leaves the app: `href` with `external`.
- A long value that is also a link (an address, a file name): `wrap`, so it wraps at its spaces and keeps the 44 target.

## When not to use

- The main action of a form, a sheet or a page: `Button variant="primary"`.
- An action that needs to stand out as a button among buttons: `Button` (`secondary` or `quiet`).
- A second action on a tinted tile (`SuggestCard`): `Button variant="text"`.
- An icon without words: `IconButton` with a `label`.
- A whole row that opens something: `Row href` or `Row onClick`.

<!-- example: text-action/row-actions -->

## Rules

- MUST `text-action.verb` The words say what happens or where it goes ("Alle", "Vergleichen", "Als bezahlt markieren"), never "Hier" or "Mehr erfahren".
- MUST `text-action.href` A text action that only moves to another place has an `href` (a link), not an `onClick` that navigates.
- MUST `text-action.external` A link to another site sets `external`: it opens a new tab with `noopener` and shows the arrow.
- SHOULD `text-action.muted` In an action line, the less important action is `muted`; at most one action per line keeps the brand colour.
- SHOULD `text-action.line-only` An action line under a row holds text actions only, never buttons mixed in.
- NEVER `text-action.main` A text action is never the only way to the main action of a form or sheet.
- NEVER `text-action.own-gap` No own margin or gap between text actions: in a row they stand 16 apart text to text (audit `ds-action-gap`).

## Do and don't

::: do text-action/do-head
The section head's action is a text action that says where it goes.
:::

::: dont text-action/dont-head-button
A button in a section head weighs more than the box under it; the module draws a filled one as secondary anyway.
:::

## Accessibility

- Without `href` it renders a native `<button type="button">`; with `href` an `<a>`. Choose by what it does: a link moves, a button acts.
- It takes a button's attributes (`disabled`, `type="submit"`, `form`, `aria-*`) and a ref, for example as the anchor of a menu or sheet.
- `external` sets `target="_blank"` and `rel="noopener noreferrer"`; the arrow is decoration. Say the target in the words when it is not obvious.
- The target is at least 44 high; `wrap` keeps it while the words wrap.
- `muted` text keeps AA contrast; never lighten it further.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves the focus to the text action |
| Enter | Presses the button or follows the link |
| Space | Presses the button (not on a link) |

## Content

- One to three words, sentence case, no full stop: "Alle", "Vergleichen", "Später".
- A verb for an action ("Bezahlt markieren"), a noun for a place ("Verträge", "Alle").
- No arrows or "›" in the words; `external` adds its own arrow.
