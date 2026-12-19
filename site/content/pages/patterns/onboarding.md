---
title: First start
summary: A new person sees the real page, empty, with one sentence and the one action that fills it; no tours, no welcome slides; permissions are asked when a feature needs them.
blurb: The real page, empty, with one action.
order: 11
related: [patterns/empty-states, components/empty-state, patterns/settings, components/banner]
---

The first start is an empty page, not a separate flow. The person sees where things will go and
starts with the one action that brings the first entry. What the app can do, it shows when the
person gets there.

<!-- example: patterns-onboarding/first-start -->

## The empty start

- The page stands as it will later: the shell, the head, the section heads. In the box of the
  main section an `EmptyState` says what will appear and offers one filled action.
- Other sections of the page stay away while they have nothing; they come when they have content.
- Demo data, sample entries or a filled screenshot are never shown as if they were the person's.
- Once the first entry exists, the empty state is gone for good; there is nothing to dismiss.

::: do patterns-onboarding/do-one-action
What will appear and the action that starts it.
:::

::: dont patterns-onboarding/dont-tour
A welcome and a tour: the person reads about the app instead of using it.
:::

## No tours

No welcome slides, coach marks, tooltips that point at buttons or "Neu"-dots on every entry. A
term that needs a word gets an `InfoTip`; a feature that needs a sentence says it in its own
empty state.

## Permissions in context

<!-- example: patterns-onboarding/permission -->

- Ask for notifications, the camera, the location or a connection when the person turns on the
  feature that needs it: the switch for reminders, the scan button, "Konto verbinden".
- Nothing at the first start, and no screen of permissions before the app opens.
- Refused: the feature stays off, and a neutral `Banner` at the feature says where to allow it.
  Never ask again on its own.

## Rules

- MUST `onboarding.real-page` Start new people on the real, empty page with an `EmptyState` and one action; no separate welcome flow.
- MUST `onboarding.ask-in-context` Ask for a permission when the person turns on the feature that needs it, never at the first start.
- SHOULD `onboarding.refused` After a refused permission, keep the feature off and say in a `Banner` at the feature where to allow it.
- NEVER `onboarding.no-tour` No tours, welcome slides or coach marks.
- NEVER `onboarding.no-fake-data` No sample entries that look like the person's own data.
