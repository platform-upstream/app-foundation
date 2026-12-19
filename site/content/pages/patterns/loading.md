---
title: Loading
summary: Every wait is visible with a busy button, skeletons at the final size, the old content kept until the new one is there, status text for long jobs, no layout shift.
blurb: Every wait visible, nothing jumps.
order: 5
thumb: patterns-loading/skeleton
related: [components/skeleton, components/button, components/toast, components/ai, patterns/empty-states, foundations/motion]
---

Every action shows feedback in the same frame, and every background job shows its state. A
person never wonders whether a tap was taken or whether something still runs.

## A pressed button

<!-- example: patterns-loading/busy-button -->

The button that started a request shows `busy` until the answer: a spinner in place of the
icon, the words and the width stay, `aria-busy` is set and a second press is ignored. The result
arrives as a toast or as the changed content; an error as a toast with the tone `error` and a
sentence in the app's language.

## First load: skeletons at the final size

<!-- example: patterns-loading/skeleton -->

When nothing is there yet, `SkeletonGroup` and `Skeleton` draw grey shapes as tall as the real
content. `StatBand loading` keeps the band's height and the value boxes in their final place.
When the data comes, nothing under it moves. The phone audit measures layout shift on every
route (budget 0.05).

<!-- example: patterns-loading/stat-band -->

## Reload: keep the old content

Where an old picture exists, keep it. A refresh, a filter or a page switch shows the previous
rows until the new ones are there; a small cue (a spinner in the head, `busy` on the refresh
button) says that it reloads. Never empty the list first, and never swap content for a skeleton
when content is already on screen. The `busy` module's `useDelayedBusy` shows a cue only after a
short delay and keeps it long enough not to flash.

## Long jobs

A job that takes more than a few seconds (an import, an AI run, an upload) shows status text in
the place where its result will appear: "Paper liest 3 Dokumente", a `Progress` with the count
done, `KiPlace busy` with `busyText`. The person can leave the page; the state is there when they
come back, and a toast reports the end.

## Optimistic changes

Marking, completing, toggling and adding show the new state at once and save in the
background. `AddField optimistic` empties at once; a rejected change comes back with a toast that
says what failed. Sliders move locally and save once when the gesture ends; nothing jumps back
while the save answers.

## Rules

- MUST `loading.busy-button` Show `busy` on the button that started a request and ignore a second press until it answers.
- MUST `loading.skeleton-size` Draw skeletons at the final size of the content they stand for; nothing moves when the data arrives.
- MUST `loading.keep-old` Keep the old content on screen while new data loads; never blank a list to reload it.
- MUST `loading.job-status` Show the state of every background job (status text, progress, count) where its result will appear.
- SHOULD `loading.optimistic` Apply marks, toggles and additions at once and roll back with a toast on failure.
- NEVER `loading.no-shift` No layout shift while loading: no late banners above the content, no content that changes height when data lands.
- NEVER `loading.no-blank` No blank page or lone spinner in the middle of the screen while the page loads.
