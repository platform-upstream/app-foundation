---
title: Empty state
group: Feedback
summary: Fills a list or page that has nothing to show, says why and offers the next step.
blurb: Says why nothing is here and what is next.
components: [EmptyState]
classes: [.ds-empty]
related: [patterns/empty-states, components/banner, components/skeleton, components/list]
---

An `EmptyState` stands where a list or a page would be: an icon, an optional title, a sentence and
an optional action. It tells the person why nothing is there and how to get something there.

<!-- example: empty-state/first-use -->

## When to use

- A list that is empty for the first time: what will appear here, and the action that adds the first entry.
- A list that is empty because everything is done ("Alles erledigt").
- A search or a filter without results: what to change.
- A load that failed with nothing to show: what happened and "Erneut versuchen".

## When not to use

- While data loads: `Skeleton` or `SkeletonGroup` at the final size.
- A load that failed while older data is on screen: keep the data and show a `Banner`.
- One empty section on a busy page: a single muted `Row` or the `SectionHead count` 0 is enough.

<!-- example: empty-state/search -->

<!-- example: empty-state/error -->

## Rules

- MUST `empty-state.why` `text` says why the place is empty or what will appear here, in a full sentence.
- MUST `empty-state.not-loading` An empty state shows only when the data has come and is empty; while it loads the place shows a skeleton.
- SHOULD `empty-state.one-action` At most one action, a `Button` (`tinted` or `secondary`) that leads out of the empty state; no `primary` when the page head already has one.
- SHOULD `empty-state.icon` The `icon` fits the reason: `inbox` for done, `search` for no result, `alert` for an error; the default is `inbox`.
- SHOULD `empty-state.art` `art` (the app's own drawing, at most 200 wide) in place of the icon only where the empty state fills a page; not in a list among others.
- SHOULD `empty-state.title` A `title` of two or three words when the empty state fills a page; a small empty list can go without.
- NEVER `empty-state.blame` No "Keine Daten" alone, no error codes, no blame ("Du hast noch nichts …").

## Do and don't

::: do empty-state/do-say-next
Why it is empty and the one step that fills it.
:::

::: dont empty-state/dont-bare
"Keine Daten vorhanden" tells nothing and leaves the person without a way on.
:::

## Accessibility

- Title and text are plain paragraphs; the icon is decoration.
- When a filter or search empties the list, the change is not announced by the component: the search field's result count or a `role="status"` line of the app says it.
- The app gives: `text`, and words on the action.

## Content

- Title: the state in two or three words: "Alles erledigt", "Nichts gefunden", "Noch keine Belege".
- Text: why, then what to do: "Fotografiere einen Beleg oder lade ein PDF hoch."
- Action: a verb with its object: "Beleg scannen", "Erneut versuchen".
