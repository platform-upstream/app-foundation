---
title: Pull to refresh
group: Feedback
summary: The ring that closes while a person pulls the page down and turns while the data loads again.
blurb: A ring that follows the pull.
components: [PullIndicator]
classes: [.ds-pull, .ds-busybar]
related: [components/skeleton, components/toast, components/empty-state, components/shell]
---

An app on the Home Screen has no pull to refresh of its own. The registry module `pull-refresh`
gives the gesture (`usePullToRefresh`), `PullIndicator` shows it: first thing in the shell's main,
as high as the finger has pulled, without room at rest.

<!-- example: pull-to-refresh/states -->

## When to use

- Pages with data that others change (a shared list, an inbox) in an app people put on the Home Screen.
- With the module `busy`: `<BusyBar className="ds-busybar">` shows a thin line at the top when a refresh in the background takes long.

## When not to use

- The first load with nothing on screen: `Skeleton`.
- As the only way to new data: refresh when the app comes to the front, too.

## Rules

- MUST `pull-to-refresh.keep` While it refreshes the old data stays on screen and usable.
- MUST `pull-to-refresh.labels` `labels` names all three states in the app's language; the ring alone says nothing to a screen reader.
- SHOULD `pull-to-refresh.quiet` No toast after a refresh that worked; say something only when it failed.

## Accessibility

- The indicator is a `role="status"` with the words of its state; the ring is decoration.
- With reduced motion the ring stands still while the refresh runs.
- The gesture needs a finger: keyboard and screen reader users get fresh data by themselves (on focus, on an interval).

## Content

- "Ziehen zum Aktualisieren", "Loslassen zum Aktualisieren", "Aktualisiere".
