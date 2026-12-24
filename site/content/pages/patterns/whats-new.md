---
title: What's new
summary: After an update a walk-through opens once, a slide per real new function with a small animated copy of the app and a few sentences; a dot, a row and a history page lead back to it.
blurb: A walk-through after an update and a history.
order: 12
related: [patterns/onboarding, components/shell, components/list, components/disclosure, components/status]
---

What changed in an app shows once and stays within reach. After an update with a real new function
the registry module `whats-new` opens a walk-through: an overview with a tile per topic, then a slide per
function with a small animated copy of the app's screen on a light wash of the app's colour, a title and
two or three sentences. A phone gives it the whole screen, a tablet or desktop a dialog. It also puts an accent dot on the More tab (or a More tile, the sidebar entry) while an update with new features is
unseen on this device, a row "Neu in <App>" at the top of the More sheet, and the page
"Neuigkeiten" with the history. The text comes from the platform's CI (the app's commits,
filtered, summarised, checked) as `/whats-new.json`; the module reads it, the app writes nothing.

<!-- example: patterns-whats-new/card -->

The picture pops in on the resting wash and plays through in under two seconds: what one does, what happens,
what one has from it. It then rests, runs three times in all, a round every six seconds, and stays finished. The
words are all there from the start and never wait for it. The app
draws its own pictures from the parts of `WhatsNewKit` (cards, words, bars, tags, marks, a finger, strokes that
draw themselves), three to five per update, a simplified copy of the real place with its real labels and made-up
names and numbers. For a feature without a picture of its own the module brings general ones (a course over time, a
plan with steps, a folder, a search …) that carry words of the app.

<!-- example: patterns-whats-new/more-row -->

## The history page

One section per update, newest first: a muted line with the week or version and the date, a
title of a few words, the features that had a card as previews to watch again, the others as rows with an accent icon chip, a noun-phrase title and one
sentence, and the fixes in a closed disclosure. An update new to this device carries "Neu" while
the page is open; opening the page counts everything as seen. From 744 px a timeline rail with a
dot per update stands beside the sections.

<!-- example: patterns-whats-new/entry -->

## Rules

- MUST `whats-new.cards-earned` A card is for a new function or a new view the person did not have; moved, renamed or corrected things stand in the history only.
- MUST `whats-new.cards-once` Cards open at most once a day, at most five, each once per device, and never over an open sheet, a field in use or a person who has begun.
- MUST `whats-new.cards-calm` A picture lies straight, shows its finished state within about two seconds, comes to rest and is complete without motion; no moment of it looks empty.
- MUST `whats-new.card-words` The words of a slide are two or three plain sentences, whole from the start: what it is and where, then what one has from it. Nobody has to follow words and picture at the same time.
- MUST `whats-new.picture-made-up` A picture copies the app's real place and labels; names and numbers in it are made up.
- MUST `whats-new.dot-accent` The dot is accent (new, nothing wrong), never the red count; fix-only updates light no dot.
- MUST `whats-new.true` Every line says what the person sees or can do now, in the app's own words; no invented numbers, no filler, no exclamation marks.
- SHOULD `whats-new.four` At most four features per update, the most noticeable first; small things go to the fixes or nowhere.
- SHOULD `whats-new.first-visit` A device's first visit marks updates older than 14 days as seen: no dot for the whole history. The cards alone introduce the newest features of any age the first time, at most five.
- NEVER `whats-new.internal` No tests, refactors, dependency updates or agent notes in the text.

## Do and don't

::: do patterns-whats-new/do-concrete
A noun phrase that names the thing and one sentence with the place in the app.
:::

::: dont patterns-whats-new/dont-vague
"Verbesserungen und Fehlerbehebungen" says nothing; a promise without the thing is filler.
:::

## Accessibility

- The walk-through is a modal dialog named "Neu in <App>"; arrow keys turn the slides, Escape closes, the position is announced, slides out of view are inert. The pictures are decoration: title and text say everything.
- The dot's spoken text is part of the tab's name ("1 Update mit Neuerungen").
- Each update is a region named by its title; the features are a list named "Neuerungen".
- The app gives: the app's name, the page title (`state.text.title`) and the route.
