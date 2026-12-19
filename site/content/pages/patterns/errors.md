---
title: Errors
summary: When something fails outside a form, say what in a sentence and offer the way out in place; a lasting state is a Banner, a failed action a toast, a missing place an EmptyState, and what loaded stays.
blurb: Say what failed and offer the way out.
order: 8
related: [components/banner, components/toast, components/empty-state, patterns/loading, patterns/validation, content/language]
---

A failure is a state of a place, not of the whole app. What loaded stays on screen; where
something is missing, one sentence says what and offers the way out.

<!-- example: patterns-errors/load-failed -->

## Which kind

| Situation | Use | Action |
|---|---|---|
| a box or page could not load, nothing to show | `EmptyState` in its place, `icon="alert"` | Erneut versuchen |
| offline, stale data, a broken connection | `Banner` above what it concerns, as long as it lasts | the fix, if there is one |
| part of a load failed | what loaded, a `Banner` that counts the rest, a `Status` on the failed rows | Erneut versuchen |
| an action the person took failed | `toast()` with `tone: 'error'` | Erneut versuchen in the toast |
| no permission | `EmptyState` in the page: why, in one sentence | who can grant it, if known |
| not found (a deleted entry, an old link) | the page head and an `EmptyState` | the way to the list |
| a field's input is wrong | the field's `error` (Patterns, Validation) | – |

A toast goes after seconds: never use it for a state that lasts. A Banner stays: never use it for
the result of one action.

## Offline and stale

<!-- example: patterns-errors/offline -->

Offline is a state: a `Banner` (`warning`) with the time of the data shown and what happens to
changes. The list stays readable; actions that need the server show their own error when pressed.
The banner goes when the connection is back, without a toast.

## Part of it failed

<!-- example: patterns-errors/partial -->

Show everything that came. The banner counts what failed ("1 von 3 Konten"), the row of each
failed entry says it in its second line; one action retries them all.

## Writing it

- First what failed, then what still holds or what to do: "Konnte nicht laden. Deine Daten sind
  nicht verloren."
- In the app's language, without codes, stack traces or English server text. Log the detail; do
  not show it.
- The action is a verb: "Erneut versuchen", "Verbinden", "Zur Liste". Retry shows `busy` and
  keeps the place.

::: do patterns-errors/do-say-what
What failed, in the place where it is missing, and the way to try again.
:::

::: dont patterns-errors/dont-raw
The server's text in a red banner: nobody can act on it.
:::

## Rules

- MUST `errors.in-place` Show a load failure in the place of what is missing (an `EmptyState` with `icon="alert"`), with Erneut versuchen; keep what did load.
- MUST `errors.kind` Use a `Banner` for a state that lasts (offline, stale, broken connection), `toast()` with `tone: 'error'` for a failed action, an `EmptyState` for a place with nothing to show.
- MUST `errors.sentence` Say what failed as a sentence in the app's language; never a status code, stack trace or raw server text.
- SHOULD `errors.partial` Show what loaded when part of a load fails; count the rest in one Banner and mark the failed rows.
- SHOULD `errors.stale-time` Name the time of the data shown while offline or stale.
- NEVER `errors.no-blank` Never replace a whole page with an error when only one box failed.
