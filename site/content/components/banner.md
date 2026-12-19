---
title: Banner
group: Feedback
summary: A standing notice in the page about a state that lasts, with an icon by tone and an optional action.
blurb: A standing notice about a lasting state.
components: [Banner]
classes: [.ds-banner]
related: [components/toast, components/empty-state, components/info-tip, components/status]
---

A `Banner` says something about the page that stays true while the person is on it: offline, an
account no longer connected, data from an earlier time. It is a quiet surface with a hairline, an
icon, the text and an optional action at the end. It stays until the state changes.

<!-- example: banner/tones -->

## When to use

- A state of the page or its data: offline, stale data, a broken connection, a missing setting.
- A hint that applies to the whole form or list below it, as long as it holds.
- A failure that blocks the page's main use: `tone="negative"`, with the action that fixes it.

## When not to use

- A report of an action that just happened: `toast()`.
- The state of one entry: `Status` in the row or the detail head.
- An empty list: `EmptyState`.
- An explanation of a term: `InfoTip`.
- An error of one field: the field's `error`.

<!-- example: banner/action -->

## Rules

- MUST `banner.lasting` A banner shows a state that lasts; it goes when the state ends, not after a time.
- MUST `banner.tone` `negative` only for a failure that needs action (it is announced at once as an alert); a plain notice is `neutral` or `accent`.
- SHOULD `banner.one` At most one banner per page or section; two states at once are one banner with the more urgent tone.
- SHOULD `banner.action` At most one action, a `TextAction` in `action`, that resolves the state ("Verbinden", "Erneut versuchen").
- SHOULD `banner.place` The banner stands above what it concerns: on top of the page, or above the list or form.
- NEVER `banner.toast` No banner for "Gespeichert" or "Gesendet": that is a `toast()`.

## Do and don't

::: do banner/do-state
The banner tells a state that holds for the list below it.
:::

::: dont banner/dont-report
Banners as reports pile up and stay after the moment has passed.
:::

## Accessibility

- `tone="negative"` renders `role="alert"` (announced at once); every other tone `role="status"` (polite).
- The icon is decoration; the text carries the meaning, never the colour alone.
- Mount the banner when the state starts, so the live region announces it; do not mount a negative banner with the page when nothing new happened.
- The app gives: the text and, with `action`, a control with words.

## Content

- First the state, then the consequence: "Offline. Änderungen werden gesendet, sobald die Verbindung zurück ist."
- One or two short sentences, no title.
- The action is a verb that fixes the state: "Verbinden", "Erneut versuchen", "Einrichten".
