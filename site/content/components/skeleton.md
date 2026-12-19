---
title: Skeleton
group: Feedback
summary: Grey shapes at the final size while content loads, so nothing moves when the data arrives.
blurb: Grey shapes at the final size while loading.
components: [Skeleton, SkeletonGroup]
classes: [.ds-skel, .ds-skel-row]
related: [patterns/loading, components/empty-state, components/stat-band, components/list]
---

A skeleton holds the place of content that has not arrived yet. `SkeletonGroup` draws rows of a
list (a lead chip and two lines) and announces the wait; `Skeleton` is one shape for other places
(a figure, a line of text, a chip, a block).

<!-- example: skeleton/group -->

## When to use

- The first load of a list: `SkeletonGroup` with about as many rows as fit the first screen.
- A figure, a title or a line whose value is still coming: `Skeleton` in its place, with a `width` near the real one.
- A stat band: `StatBand loading` (it keeps its height) rather than own skeletons.

## When not to use

- A reload while old content is on screen: keep the old content; show the wait on the trigger (`busy`) or a `KiPlace busy`.
- A button's own request: `Button busy`.
- An empty result: `EmptyState`.
- A wait under about 300 ms: show nothing; a flash of grey is worse than a short pause.

<!-- example: skeleton/variants -->

## Rules

- MUST `skeleton.final-size` Skeletons take the size of what replaces them (row height, line width, figure height); nothing under them moves when the data comes.
- MUST `skeleton.label` `SkeletonGroup` gets a `label` that says what loads ("Buchungen werden geladen"); loose `Skeleton` shapes sit in a container with `role="status"` and a label.
- SHOULD `skeleton.keep-old` Where an old picture exists (cached data, the previous page of a list), keep it instead of a skeleton.
- SHOULD `skeleton.count` As many skeleton rows as fit the first screen, not more; the real list may be longer.
- NEVER `skeleton.spinner` No lone spinner or "Wird geladen …" text in place of a list or a page.
- NEVER `skeleton.forever` A skeleton never stays after a failure: it becomes an `EmptyState` with "Erneut versuchen", or a `Banner` over old data.

## Do and don't

::: do skeleton/do-final-size
Rows at the final height; the list fills in without a jump.
:::

::: dont skeleton/dont-spinner
A spinner with words says nothing about what comes and how large it is; the page jumps when it arrives.
:::

## Accessibility

- `SkeletonGroup` is `role="status"` with `aria-label={label}`: a screen reader hears what loads, once.
- Each `Skeleton` is `aria-hidden`; give a group of loose shapes a container with `role="status"` and a label.
- The app gives: `label`, and swaps the skeleton for the content in one render when the data comes.

## Content

- `label`: what loads, as a short sentence in the passive: "Buchungen werden geladen", "Belege werden geladen".
