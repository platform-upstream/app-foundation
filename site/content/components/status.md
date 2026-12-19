---
title: Status, stamp and badge
group: Marks
summary: Shows a state in its colour with words, a framed mark, or a count on an icon.
blurb: A state in its colour, with words.
components: [Status, Stamp, Badge]
classes: [.ds-status, .ds-status--pill, .ds-stamp, .ds-badge, .ds-badge--accent, .ds-badge--neutral]
related: [components/list, components/hero, components/icon-chip, components/banner, foundations/colour]
---

`Status` says the state of an entry in its colour: a dot or an icon and a word ("Bezahlt",
"Überfällig"); `pill` tints it, for a detail's state in its head. `Stamp` is a framed mark: a
stamp on a document or a tag under a row. `Badge` is a small count on an icon or a nav entry.

<!-- example: status/basic -->

## When to use

- The state of an entry at the end of its row: `Row end={<Status tone=…>}`.
- The state of a detail in its head: `Hero tags={<Status pill tone=…>}`.
- A stamp that a document carries ("bezahlt", "Gekündigt"), or labels and tags under a row: `Stamp`, in `Row tags`.
- New or unread entries counted on an icon: `Badge count label`; it renders nothing at 0 and shows "99+" above 99.

## When not to use

- A notice about the whole page or a problem to act on: `Banner`.
- A change in percent: `Trend`.
- A short-lived confirmation: `toast()`.
- A filter or a choice: `Chip`; a Stamp has a frame and is not pressable.
- An unread mark on a row: `Row unread` (a dot before the title).

<!-- example: status/in-rows -->

## Rules

- MUST `status.words` A `Status` always has words; the colour and the dot repeat them, never replace them.
- MUST `status.tone-meaning` Tones by meaning: `positive` done or fine, `warning` soon or needs a look, `negative` late or failed, `accent` open or current (also the default without `tone`), `neutral` (muted) for states without weight.
- MUST `status.badge-label` A `Badge` has a `label` that says what is counted ("7 neue Dokumente"); the number alone is not enough.
- SHOULD `status.pill-head` Use `pill` for the one state in a detail's head; in rows the plain status.
- SHOULD `status.stamp-not-state` `Stamp` for stamps and tags only; a state in a frame reads as a button, so use `Status pill` there.
- NEVER `status.many` No more than one `Status` per row; several facts go in the subtitle or as `Stamp` tags.

## Do and don't

::: do status/do-words
The state in words and colour: readable without colour too.
:::

::: dont status/dont-colour-only
Only a coloured dot: people who cannot tell green from red, and screen readers, get nothing.
:::

## Accessibility

- `Status` and `Stamp` are text: screen readers read their words; icons in them are decorative.
- `Badge` is `role="img"` named by `label`, so it is read as "7 neue Dokumente", not as "7".
- `Status pill` text is mixed into the ink so it keeps 4.5:1 on its tint in every brand, light and dark.

## Content

- One or two words, sentence case in rows ("Bezahlt", "Bald fällig"); a pill in a head may be lower case ("offen").
- A state, not an action: "Überfällig", not "Jetzt bezahlen".
- Time states relative and short ("2 Tage", "bald").
- Badge labels name the count and what it counts.
