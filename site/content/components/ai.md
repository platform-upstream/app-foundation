---
title: AI places
group: Feedback
summary: Shows where the AI works and what it found, and offers one suggestion to take or change.
blurb: Where the AI works and what it suggests.
components: [KiPlace, SuggestCard]
classes: [.ds-ki, .ds-suggest, .ds-on-tint]
related: [components/ai-work, components/banner, components/list, components/skeleton, components/button]
---

AI work is visible in two places. `KiPlace` is a card or a pill that shows a light edge while the
AI works (`busy`) and the result or the way in when it is done. `SuggestCard` is a neutral box with
one suggestion (a category, a folder): from what, to what, why, and the actions to take or change it.

<!-- example: ai/ki-place -->

## When to use

- A job of the AI that runs in the background (reading documents, sorting bookings): `KiPlace busy` with `busyText`, then the result as the way in.
- An entry to ask the AI on a page: `KiPlace pill` with `onClick` or `href`.
- One suggestion for one entry, under its row (`Row after`) or on top of a detail: `SuggestCard`.

## When not to use

- A plain wait for data: `Skeleton`; `KiPlace` is for work of the AI only.
- A change the AI made already: say it in a `toast()` with undo, or in the entry's history.
- Many suggestions of one kind at once: `ChangeList` on a page of its own, not a stack of cards on the overview.
- Work in several steps, or one that needs a yes before it goes out: `WorkPlan`, `ApprovalCard`.

<!-- example: ai/pill -->

<!-- example: ai/suggest -->

<!-- example: ai/unsure -->

## Rules

- MUST `ai.busy-real` `KiPlace busy` follows the app's real state (a running job, an open run); never a timer that only looks busy.
- MUST `ai.person-decides` A suggestion changes nothing until the person takes it; `SuggestCard` always carries the action that takes it and one that changes it.
- MUST `ai.unsure` A suggestion the AI is not sure of carries `unsure`.
- SHOULD `ai.source` `source` says what the suggestion rests on ("2 Buchungen von Acme Reisen"), so the person can judge it.
- SHOULD `ai.actions` In `actions` the main action is `variant="primary"`, the second `variant="text"` (one filled button per card), both `size="small"`.
- NEVER `ai.third-ground` No `SuggestCard` as a page ground or a column of its own: it is an accent inside a box or under a row.
- NEVER `ai.sparkle-words` No "magisch", "smart" or "intelligent" in the words; say what the AI did.

## Accessibility

- `KiPlace` is `aria-live="polite"` and `aria-busy` while it works; the change from `busyText` to the result is announced.
- With `href` the card is a link, with `onClick` a button, else plain text; the light edge is decoration (`aria-hidden`).
- `SuggestCard` shows the old value struck through (`<s>`) and the new one in `<strong>`; the arrow and the mark are icons with the words beside them.
- The edge's movement runs only with `prefers-reduced-motion: no-preference`.
- The app gives: words in `children` and `busyText`, `kind`, `to`, and buttons with words.

## Content

- `busyText`: what the AI does now, with a count: "Paper liest 3 neue Dokumente …".
- Done: the result as a way in: "3 Vorschläge zum Ablegen".
- `kind` names what is suggested in one word: "Kategorie", "Ablage".
- `source` is a fact, not a confidence score: "2 Buchungen von Acme Reisen", "Ähnlich wie 1 Dokument".
