---
title: What's new
summary: After an update nothing pops up; an accent dot on More and a row at the top of the More sheet lead to a history of updates, each with up to four features and the fixes folded.
blurb: A dot, a row, a history page; no popup.
order: 12
related: [patterns/onboarding, components/shell, components/list, components/disclosure, components/status]
---

What changed in an app shows without interrupting: the registry module `whats-new` puts an accent
dot on the More tab (or a More tile, the sidebar entry) while an update with new features is
unseen on this device, a row "Neu in <App>" at the top of the More sheet, and the page
"Neuigkeiten" with the history. The text comes from the platform's CI (the app's commits,
filtered, summarised, checked) as `/whats-new.json`; the module reads it, the app writes nothing.

<!-- example: patterns-whats-new/more-row -->

## The history page

One section per update, newest first: a muted line with the week or version and the date, a
title of a few words, the features as rows with an accent icon chip, a noun-phrase title and one
sentence, and the fixes in a closed disclosure. An update new to this device carries "Neu" while
the page is open; opening the page counts everything as seen. From 744 px a timeline rail with a
dot per update stands beside the sections.

<!-- example: patterns-whats-new/entry -->

## Rules

- MUST `whats-new.no-popup` Nothing opens by itself after an update: the dot and the row are the only signs.
- MUST `whats-new.dot-accent` The dot is accent (new, nothing wrong), never the red count; fix-only updates light no dot.
- MUST `whats-new.true` Every line says what the person sees or can do now, in the app's own words; no invented numbers, no filler, no exclamation marks.
- SHOULD `whats-new.four` At most four features per update, the most noticeable first; small things go to the fixes or nowhere.
- SHOULD `whats-new.first-visit` A device's first visit marks updates older than 14 days as seen: a new person is not greeted by the whole history.
- NEVER `whats-new.internal` No tests, refactors, dependency updates or agent notes in the text.

## Do and don't

::: do patterns-whats-new/do-concrete
A noun phrase that names the thing and one sentence with the place in the app.
:::

::: dont patterns-whats-new/dont-vague
"Verbesserungen und Fehlerbehebungen" says nothing; a promise without the thing is filler.
:::

## Accessibility

- The dot's spoken text is part of the tab's name ("1 Update mit Neuerungen").
- Each update is a region named by its title; the features are a list named "Neuerungen".
- The app gives: the app's name, the page title (`state.text.title`) and the route.
