---
title: Toast
group: Overlays
summary: A short report at the bottom of the screen after an action, with an optional undo.
blurb: A short report after an action.
components: [Toasts]
classes: [.ds-toasts, .ds-toast]
related: [components/banner, components/sheet, components/context-menu, patterns/loading]
---

A toast reports what just happened ("Gespeichert", "Gelöscht") and goes by itself. The app calls
`toast()` from `./foundation/toast.js` wherever the action ends, also outside React; `Toasts`
renders the toast module's region in the module's look, mounted once.

<!-- example: toast/open -->

<!-- example: toast/basic -->

## Setup and the call

```tsx
import { configureToasts, toast } from './foundation/toast.js';
import { Toasts } from './foundation/Design.js';

configureToasts({ undoLabel: 'Rückgängig' });   // once at startup: the undo label, also max, ms, actionMs, errorMs

// once, beside the AppShell
<Toasts label="Mitteilungen" />

// anywhere an action ends
toast('Gespeichert');
toast('Rechnung gesendet', { tone: 'success', detail: 'An Anna Muster' });
const dismiss = toast('Entwurf gelöscht', { undo: () => restore(draft) });   // a button labelled undoLabel
toast('Konnte nicht laden', { tone: 'error' });
dismiss();   // takes it away early
```

- `toast(text, options)` returns the function that dismisses it. Options: `undo` (shorthand for an action labelled `undoLabel`), `action: { label, run }`, `tone` (`info`, `success`, `warning`, `error`), `detail` (a second line), `ms` (`Infinity` until dismissed).
- Timing: 4 s plain, 7 s with an action or undo and for errors. At most three at once; a fourth drops the oldest.
- An action or undo dismisses the toast before it runs. Timers pause while the mouse is over the toasts, the focus is inside or the page is hidden.
- The region sits above the tab bar and the footer (`--shell-nav-height`, `--shell-footer-height`), moves to the top while the keyboard is open, and into the topmost open sheet while one is open, so its button stays pressable.

## When to use

- The result of an action the person just took: saved, sent, moved, deleted.
- A delete or another reversible change done at once: `toast()` with `undo`.
- A failure of a background request after the person moved on: `tone: 'error'`.

## When not to use

- A state that lasts (offline, a sync error, a missing setting): `Banner` in the page.
- A question before a step that cannot be undone: `confirmSheet()`, or a `Sheet` when it needs more than a sentence.
- Errors of a form field: the field's `error` text.
- Progress: `busy` on the button, `KiPlace busy` or `Skeleton`; a toast only when it is done.

<!-- example: toast/undo -->

## Rules

- NEVER `feedback.no-alert` No `alert()`, `confirm()` or `prompt()`: they block the page and cannot be styled. Report with `toast()`, ask back with `confirmSheet()` (lint `design/no-alert`).
- MUST `toast.module-only` Toasts come from `toast()` and render in the one `<Toasts>` region; never an own toast component or a fixed layer.
- MUST `toast.once` `<Toasts>` is mounted once per app, with `label` in the app's language ("Mitteilungen").
- SHOULD `toast.undo` A reversible delete runs at once and offers `undo` in its toast, instead of a confirmation before it.
- SHOULD `toast.undo-label` Set the undo label once with `configureToasts({ undoLabel: 'Rückgängig' })`, not per call.
- SHOULD `toast.error-tone` A failure carries `tone: 'error'` (announced at once, stays 7 s); everything else stays polite.
- NEVER `toast.essential` Nothing the person must read or do lives only in a toast: it goes after seconds. A lasting state is a `Banner`.

## Do and don't

::: do toast/do-undo
Delete at once and offer "Rückgängig" in the toast.
:::

::: dont toast/dont-confirm
A question before every reversible delete slows each one down, and the person learns to confirm without reading.
:::

## Accessibility

- A new toast's words go into one of two live regions that stay mounted: `role="status"` (polite) for every tone but `error`, `role="alert"` (announced at once) for `tone: 'error'`. The visible toasts carry no live role of their own (`data-role` names which), so nothing is read twice.
- The region is a labelled landmark (`label`) in the top layer; with a sheet open it moves into the sheet, so its button is not inert.
- Pressing a toast's button while a field outside holds the focus keeps the focus in the field.
- Timers pause on hover and focus, so a keyboard or screen-reader user can reach the undo button.
- Leaving toasts fade out (`data-leaving`); with reduced motion they go at once.

## Keyboard

| Key | Action |
|---|---|
| Tab | Reaches the toast's button (the timer pauses while the focus is inside) |
| Enter, Space | Presses the button (undo or the action) |

## Content

- Past participle or a short sentence, no full stop: "Gespeichert", "Rechnung gesendet", "«Offerte Acme» gelöscht".
- Name the object when it is not obvious from the screen.
- `detail` adds one fact ("An Anna Muster"), never an instruction.
- Errors say what failed, not a code: "Konnte nicht laden".
- The action's label is a verb: "Rückgängig", "Ansehen"; one action per toast.
