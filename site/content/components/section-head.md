---
title: Section head
group: Lists
summary: The heading over a box of rows; MonthHead and DayHead part a long dated list by month and day.
blurb: The heading over a box of rows.
components: [SectionHead, MonthHead, DayHead]
classes: [.ds-section, .ds-section--lg, .ds-section__end, .ds-section__total, .ds-section__hint, .ds-monthhead, .ds-dayhead, .ds-count]
related: [components/list, components/info-tip, components/status, components/amount, patterns/lists]
---

A `SectionHead` names the box under it: a title (an `<h2>`), a count, and at its end one compact
action or a total. It is as high as a compact control whatever it holds, and it belongs to the
box below it, not to the one above.

<!-- example: section-head/basic -->

## When to use

- Over every `Group`, `KeyValue`, `Table` or pane that needs a name: `SectionHead title`.
- A number of entries: `count`; a sum that lines up with the amounts below: `total` (with `totalTone`).
- A list the person may hide: `fold` (the title becomes the button, the app shows or hides the box).
- A page's main lists: `large` (22 instead of 16).
- A long list by date: `MonthHead` per month (with `count` and a `side` figure), `DayHead` per day (with the day's `sum`).

## When not to use

- The page title: `LargeTitle` or `PageHead`; the head of a detail: `Hero`.
- A standing note with its own surface: `Banner`; `hint` is one short muted line.
- More than one action, or a main action: put them in `Group foot` under the rows, or use a round `HeadButton`.
- A heading inside running text: `Prose` with its own `h2`/`h3`.

<!-- example: section-head/fold -->

<!-- example: section-head/icon-status-hint -->

<!-- example: section-head/month-day -->

## Rules

- MUST `section-head.one-action` At most one compact `action` (a `TextAction` or a small `Segment`); further actions go in `Group foot`.
- MUST `section-head.count-prop` A number of entries goes in `count`, never into the `title` text; `count` is for numbers, `hint` for words.
- MUST `section-head.fold-controls` A folding head passes `fold.controls` with the id of the element it shows and hides, and the app renders that element only while `fold.open` is true.
- SHOULD `section-head.total-amount` A `total` is an `Amount` with the same unit rules as the rows below, so it ends on their amount edge.
- SHOULD `section-head.day-sum` In a dated list use `MonthHead` for months and `DayHead` for days, not a `SectionHead` per day.
- NEVER `section-head.filled-button` No `primary`, `ink` or `tinted` button as `action`: the module draws it as `secondary` anyway.
- NEVER `section-head.own-margin` No wrapper with its own margin or gap between the head and its box: the module spaces them (`--ds-section-to-group`).

## Do and don't

::: do section-head/do-count
The count stands in `count`: muted, on the title's baseline.
:::

::: dont section-head/dont-count-in-title
The count is written into the title: it reads as part of the name and loses its own style.
:::

## Accessibility

- The title is an `<h2>` (`MonthHead` an `<h2>`, `DayHead` an `<h3>`); keep the page's heading order (the page title is the `<h1>`). `id` goes on the `<h2>`, for `aria-labelledby` of the box below.
- With `fold` the title is a `<button>` with `aria-expanded` and `aria-controls`; the chevron is decorative.
- `info` takes an `InfoTip`, which brings its own button name (`label`).
- `icon` is decorative; the title says what it means.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves to the fold button, the info button or the action |
| Enter, Space | Opens or closes a folding section; presses the action |

## Content

- Title: a noun, sentence case, no full stop, no colon ("Offene Rechnungen").
- `count`: a number only ("3", not "3 Stück").
- `hint`: one short phrase without a full stop ("zuletzt vor 4 Minuten").
- `MonthHead`: month and year ("Dezember 2026"); `DayHead`: weekday and date ("Montag, 1. Dezember").
- An `action` says where it goes in one or two words ("Alle", "Bearbeiten").
