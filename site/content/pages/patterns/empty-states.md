---
title: Empty states
summary: An empty place says what will appear there and offers the one action that fills it; an empty search names the term and the way back.
blurb: Say what will appear and how to fill it.
order: 4
related: [components/empty-state, patterns/lists, patterns/loading, content/language]
---

A list, a box or a page without content still shows where things will go. `EmptyState` puts an
icon, an optional title, one sentence and one action in the place of the missing content.

<!-- example: patterns-empty-states/first-use -->

## Kinds of empty

| Situation | What it says | Action |
|---|---|---|
| first use, nothing yet | what will appear here | the action that adds the first entry |
| all done (inbox zero) | that nothing is open, with the count done if useful | none, or the next useful place |
| no results for a search or filter | the term or filter that found nothing | clear the search, reset the filter |
| no access, not available | why, in one sentence | the way to get it, if there is one |
| failed to load | what failed, as a sentence | Erneut versuchen |

<!-- example: patterns-empty-states/no-results -->

## Writing it

- One concrete sentence: "Fotografierte oder hochgeladene Belege erscheinen hier." No slogans,
  no exclamation marks, no illustration that pushes the action below the fold.
- The action is a verb that fills the place ("Beleg hochladen"), at most one filled button.
- A search that finds nothing keeps the search field and the filters visible.

## Where it stands

- In the place of the content: inside the box of a section, or in the page's main column. The
  section head stays, with count 0 or none.
- A page that is empty as a whole still shows its head and its main action.
- Never empty while loading: a skeleton or the old content shows the wait (Patterns, Loading).

## Rules

- MUST `empty-states.say-what` Say in one sentence what will appear in the empty place, or what the search or filter was.
- MUST `empty-states.way-out` Offer the one action that fills the place or undoes the filter, when there is one.
- SHOULD `empty-states.in-place` Show the empty state where the content would be; keep the head, search and filters.
- NEVER `empty-states.not-loading` Never show an empty state while data is still loading.
- NEVER `empty-states.no-slogan` No slogans, jokes or exclamation marks in an empty state.
