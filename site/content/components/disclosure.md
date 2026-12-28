---
title: Disclosure
group: Lists
summary: A box that opens in place to show more, such as an explanation, an answer or details.
blurb: A box that opens in place to show more.
components: [Disclosure, DisclosureGroup]
classes: [.ds-disclosure, .ds-disclosure__head, .ds-disclosure__panel, .ds-disclosure__body, .ds-disclosures]
related: [components/list, components/info-tip, components/sheet, components/key-value]
---

A `Disclosure` is a head (icon chip, title, summary, a chevron that turns) and content that opens
under a separator in the same box. Alone it is its own box; several in a `DisclosureGroup` share
one box with lines between them.

<!-- example: disclosure/basic -->

## When to use

- Background the person may want but most do not: how a figure is calculated, terms, a method.
- Questions and answers: a `DisclosureGroup` with one `Disclosure` per question.
- Details of an entry that would make the page long: closed by default, `defaultOpen` for the one most people need.

## When not to use

- A list of things that each open their own page: `Group` with `Row`s; one that folds (a day with its tasks) is a `Disclosure flush` around the `Group`.
- A short explanation of one word or figure: `InfoTip`.
- A task with its own actions or a form: `Sheet`.
- Hiding a whole list section: `SectionHead fold`.
- Content the person needs to do the task on the page: show it, do not hide it.

<!-- example: disclosure/group -->

<!-- example: disclosure/flush -->

<!-- example: disclosure/controlled -->

## Rules

- MUST `disclosure.summary` A closed disclosure says what is inside: a specific `title`, and a `summary` when the title alone does not say it.
- MUST `disclosure.group` Two or more disclosures in a row stand in one `DisclosureGroup`, not as separate boxes one under the other.
- MUST `disclosure.level` `level` follows the page's heading order: 3 (the default) under a section head, 2 when it stands directly under the page title.
- SHOULD `disclosure.icon-consistent` In a group either every disclosure has an `icon` or none.
- SHOULD `disclosure.controlled` Use `open` with `onToggle` only when the app must open it from elsewhere or remember it; otherwise leave the state to the disclosure (`defaultOpen`).
- NEVER `disclosure.nested` No disclosure inside a disclosure, and no `Group` box inside its body; with `flush` the rows of one `Group` stand directly in the box.

## Do and don't

::: do disclosure/do-summary
The title names the content and the summary lists what is inside.
:::

::: dont disclosure/dont-vague
"Mehr anzeigen" without a summary: nobody knows whether it is worth opening.
:::

## Accessibility

- The head is a `<button>` inside a heading (`h3` by default, `level` for `h2` or `h4`) with `aria-expanded` and `aria-controls`.
- The panel is a `role="region"` named by the head; while closed it is `inert`, so its links and buttons are out of the tab order.
- The icon chip and the chevron are decorative.
- A `DisclosureGroup` with `label` is a `role="group"` with that name.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves to the next disclosure head, or into an open panel |
| Enter, Space | Opens or closes the disclosure |

## Content

- Title: the topic or the question, sentence case ("Wie wird gerundet?", "Gebühren"); never "Mehr" or "Details" alone.
- Summary: a short phrase of what is inside, no full stop.
- Body: short paragraphs; the answer first.
